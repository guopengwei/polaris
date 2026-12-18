import { type Actor, CareError } from "./care.server";

export type Discipline = "nurse" | "physician" | "navigator";
type Application = { key: string; previous: string | null };
type Decision = Application & { application: string | null };

export function fixtureDiscipline(id: string): Discipline | null {
  return id === "nora" || id === "kai"
    ? "nurse"
    : id === "uma"
      ? "physician"
      : id === "sam"
        ? "navigator"
        : null;
}

const signedIn = `SELECT u.id FROM session s JOIN user u ON u.id=s.userId
 WHERE s.id=? AND u.id=? AND s.expiresAt>unixepoch() AND u.emailVerified=1`;
const reviewer = `SELECT actor FROM credential_reviewers WHERE actor=(${signedIn})`;
const latest =
  "SELECT id FROM credential_reviews WHERE subject=? AND scope=? ORDER BY rowid DESC LIMIT 1";
const pending =
  "SELECT id FROM credential_applications WHERE subject=? AND scope=? AND review IS NULL";

export async function credentialQueue(db: D1Database, actor: Actor) {
  const rows = await db
    .prepare(`WITH candidates AS (
    SELECT subject,scope FROM credential_applications WHERE review IS NULL
    UNION SELECT subject,scope FROM credential_reviews WHERE approved=1 AND expires>unixepoch()
  )
  SELECT c.subject,c.scope,u.name,a.id application,a.recorded applied,r.id previous,
    CASE WHEN r.approved=1 AND r.expires>unixepoch() THEN r.expires END activeUntil
  FROM candidates c JOIN user u ON u.id=c.subject AND u.emailVerified=1
  LEFT JOIN credential_applications a ON a.subject=c.subject AND a.scope=c.scope AND a.review IS NULL
  LEFT JOIN credential_reviews r ON r.id=(SELECT id FROM credential_reviews WHERE subject=c.subject AND scope=c.scope ORDER BY rowid DESC LIMIT 1)
  WHERE c.subject<>(${reviewer}) AND (a.id IS NOT NULL OR (r.approved=1 AND r.expires>unixepoch()))
  ORDER BY u.name,c.scope,c.subject`)
    .bind(actor.session, actor.id)
    .all<{
      subject: string;
      scope: Discipline;
      name: string;
      application: string | null;
      applied: number | null;
      previous: string | null;
      activeUntil: number | null;
    }>();
  if (!(await db.prepare(reviewer).bind(actor.session, actor.id).first()))
    return null;
  return rows.results;
}

export async function ownCredential(
  db: D1Database,
  actor: Actor,
  scope: Discipline,
) {
  return db
    .prepare(`SELECT ? scope,r.id previous,(${pending}) application,
    CASE WHEN r.approved=1 AND r.expires>unixepoch() THEN r.expires END activeUntil,
    CASE WHEN r.id IS NULL THEN NULL
     WHEN r.approved=1 THEN iif(r.expires>unixepoch(),'active','expired')
     WHEN prior.approved=1 AND prior.expires>r.recorded THEN 'withdrawn'
     ELSE 'declined' END status
    FROM user u LEFT JOIN credential_reviews r ON r.id=(${latest})
    LEFT JOIN credential_reviews prior ON prior.rowid=(SELECT max(q.rowid) FROM credential_reviews q
      WHERE q.subject=r.subject AND q.scope=r.scope AND q.rowid<r.rowid)
    WHERE u.id=(${signedIn})`)
    .bind(scope, actor.id, scope, actor.id, scope, actor.session, actor.id)
    .first<{
      scope: Discipline;
      previous: string | null;
      application: string | null;
      status: "active" | "expired" | "withdrawn" | "declined" | null;
      activeUntil: number | null;
    }>();
}

export async function applyCredential(
  db: D1Database,
  actor: Actor,
  scope: Discipline,
  expected?: Application,
) {
  const current = await ownCredential(db, actor, scope);
  if (!current) throw new CareError(403);
  const { key, previous } = expected ?? {
    key: current.application ?? crypto.randomUUID(),
    previous: current.previous,
  };
  const applied = await db
    .prepare(`INSERT INTO credential_applications(id,subject,scope,recorded)
    SELECT ?,id,?,unixepoch() FROM user WHERE id=(${signedIn}) AND ? IS (${latest})
    ON CONFLICT DO NOTHING RETURNING id`)
    .bind(key, scope, actor.session, actor.id, previous, actor.id, scope)
    .first<{ id: string }>();
  if (applied) return applied;
  // While pending, the latest decision is the one seen on submission.
  // Once reviewed, use the decision immediately preceding that review.
  const receipt = await db
    .prepare(`SELECT a.id FROM credential_applications a
    LEFT JOIN credential_reviews closed ON closed.id=a.review
    WHERE a.id=? AND a.scope=? AND a.subject=(${signedIn})
    AND ? IS (SELECT r.id FROM credential_reviews r WHERE r.subject=a.subject AND r.scope=a.scope
      AND (closed.id IS NULL OR r.rowid<closed.rowid) ORDER BY r.rowid DESC LIMIT 1)`)
    .bind(key, scope, actor.session, actor.id, previous)
    .first<{ id: string }>();
  if (!receipt) throw new CareError(409);
  return receipt;
}

export async function reviewCredential(
  db: D1Database,
  actor: Actor,
  subject: string,
  approve: boolean,
  scope: Discipline = "nurse",
  expected?: Decision,
) {
  // Direct synthetic setup calls may take a fresh snapshot. Browser requests
  // always supply the version that was rendered, including an empty prior.
  const state =
    expected ??
    (await credentialQueue(db, actor))?.find(
      (r) => r.subject === subject && r.scope === scope,
    );
  if (!state || (approve && !state.application)) throw new CareError(403);
  const key = expected?.key ?? crypto.randomUUID();
  const { previous, application } = state;
  const written = await db
    .prepare(`INSERT INTO credential_reviews(id,subject,reviewer,scope,approved,expires,recorded)
    SELECT ?,u.id,(${reviewer}),?,?,unixepoch()+3600,unixepoch() FROM user u
    WHERE u.id=? AND u.emailVerified=1 AND u.id<>(${reviewer})
    AND ? IS (${latest}) AND ? IS (${pending})
    AND (? IS NOT NULL OR EXISTS(SELECT 1 FROM credential_reviews WHERE id=? AND approved=1 AND expires>unixepoch()))
    ON CONFLICT(id) DO NOTHING RETURNING id`)
    .bind(
      key,
      actor.session,
      actor.id,
      scope,
      Number(approve),
      subject,
      actor.session,
      actor.id,
      previous,
      subject,
      scope,
      application,
      subject,
      scope,
      application,
      previous,
    )
    .first<{ id: string }>();
  if (written) return written;
  if (
    !(await db
      .prepare(
        `SELECT 1 FROM user WHERE id=? AND emailVerified=1 AND id<>(${reviewer})`,
      )
      .bind(subject, actor.session, actor.id)
      .first())
  )
    throw new CareError(403);
  const receipt = await db
    .prepare(`SELECT r.id FROM credential_reviews r LEFT JOIN credential_applications a ON a.review=r.id
    JOIN user u ON u.id=r.subject AND u.emailVerified=1
    WHERE r.id=? AND r.subject=? AND r.scope=? AND r.approved=? AND r.reviewer=(${reviewer}) AND r.reviewer<>r.subject
    AND a.id IS ? AND ? IS (SELECT prior.id FROM credential_reviews prior
      WHERE prior.subject=r.subject AND prior.scope=r.scope AND prior.rowid<r.rowid ORDER BY prior.rowid DESC LIMIT 1)`)
    .bind(
      key,
      subject,
      scope,
      Number(approve),
      actor.session,
      actor.id,
      application,
      previous,
    )
    .first<{ id: string }>();
  if (!receipt) throw new CareError(409);
  return receipt;
}
