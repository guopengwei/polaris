import { type Actor, CareError, requireCaseCapability } from "./care.server";
import { guideCitations } from "./guide-evidence";

export async function guideReaders(
  db: D1Database,
  actor: Actor,
  caseId: string,
  artifact?: string,
) {
  await requireCaseCapability(db, actor, caseId, "guide.share");
  // Identity loss closes the staff grant. Keep a stop control if any
  // outstanding copy still exists while verification is unavailable.
  const rows = await db
    .prepare(`SELECT r.artifact,r.grant_id recipient,r.credential,r.assignments,r.previous,u.name,
  CASE WHEN h.stopped IS NULL AND h.assignments=r.assignments THEN h.id END active
  FROM guide_recipients r JOIN user u ON u.id=r.member
  LEFT JOIN guide_shares h ON h.id=r.previous
  JOIN verified_case_sessions s ON s.case_id=r.case_id AND s.actor=r.payer AND s.scope='patient'
  WHERE r.case_id=? AND s.actor=? AND s.session_id=? AND (? IS NULL OR r.artifact=?)
  AND r.expected>0 AND r.expected=json_array_length(r.assignments)
  AND (u.emailVerified=1 OR (h.stopped IS NULL AND h.assignments=r.assignments))
  ORDER BY u.name,r.grant_id`)
    .bind(caseId, actor.id, actor.session, artifact ?? null, artifact ?? null)
    .all<{
      artifact: string;
      recipient: string;
      credential: string;
      assignments: string;
      previous: string | null;
      active: string | null;
      name: string;
    }>();
  return rows.results.map(({ assignments, ...r }) => ({
    ...r,
    assignments: JSON.parse(assignments) as string[],
  }));
}

const eligible = ` FROM current_guide_shares h JOIN verified_case_sessions s
  ON s.case_id=h.case_id AND s.grant_id=h.grant_id AND s.actor=h.member AND s.scope='physician'
  WHERE h.case_id=? AND s.actor=? AND s.session_id=?`;

export async function sharedGuides(
  db: D1Database,
  actor: Actor,
  caseId: string,
  artifact?: string,
) {
  await requireCaseCapability(db, actor, caseId, "guide.readShared");
  // A guide is still private. Only project the dated excerpts and their
  // assignment links. Never send totals, currency, later activity or files.
  const rows = await db
    .prepare(`WITH permitted AS (SELECT h.id,h.artifact,h.assignments${eligible}
  AND (? IS NULL OR h.artifact=?))
  SELECT p.id,p.artifact,p.assignments,a.published,a.citations,publishedGuide.manifest->'accepted' accepted
  FROM permitted p JOIN ai_artifacts a ON a.id=p.artifact JOIN ai_runs r ON r.id=a.run JOIN patient_snapshots publishedGuide ON publishedGuide.id=r.snapshot AND publishedGuide.case_id=r.case_id
  ORDER BY a.published DESC,r.rowid DESC`)
    .bind(caseId, actor.id, actor.session, artifact ?? null, artifact ?? null)
    .all<{
      id: string;
      artifact: string;
      assignments: string;
      published: number;
      citations: string;
      accepted: string | null;
    }>();
  if (artifact && !rows.results.length) throw new CareError(404);
  return rows.results.map(({ assignments, citations, accepted, ...row }) => {
    const ids = JSON.parse(assignments) as string[];
    return {
      ...row,
      citations: guideCitations(citations, accepted).map(
        ({ quote, date, helper, automatic, dateKind }, index) => {
          const assignment = ids[index];
          if (!assignment) throw new CareError(404);
          return {
            assignment,
            quote,
            date,
            helper: !!helper,
            ...(automatic && { automatic, dateKind }),
          };
        },
      ),
    };
  });
}

export async function verifyGuideAccess(
  db: D1Database,
  actor: Actor,
  caseId: string,
  copies: { id: string }[],
) {
  if (!copies.length) return;
  const safe = await db
    .prepare(`SELECT 1 WHERE NOT EXISTS(
    SELECT value FROM json_each(?) EXCEPT SELECT h.id${eligible})`)
    .bind(
      JSON.stringify(copies.map((c) => c.id)),
      caseId,
      actor.id,
      actor.session,
    )
    .first();
  if (!safe) throw new CareError(404);
}
