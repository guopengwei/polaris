import {
  type Access,
  type Actor,
  CareError,
  mutate,
  resolveCaseAccess,
  sameAccess,
} from "./care.server";
import { patientBrief } from "./commands";
import type { EvidenceManifest } from "./evidence";
import { verifiedBytes, verifyDelegations } from "./records.server";

const eligible = ` FROM current_assignments a JOIN session s ON s.userId=a.member JOIN user u ON u.id=s.userId
 WHERE s.id=? AND u.id=? AND u.emailVerified=1 AND s.expiresAt>unixepoch() AND a.case_id=?`;
export async function assignedSources(
  db: D1Database,
  actor: Actor,
  caseId: string,
) {
  return (
    await db
      .prepare(
        `SELECT a.id,a.mime,a.quote,a.report_date AS date,a.reply,a.inspected,a.brief,
          (SELECT d.details FROM record_decisions d WHERE d.id=a.decision AND d.case_id=a.case_id) details` +
          eligible +
          " ORDER BY a.report_date DESC,a.id",
      )
      .bind(actor.session, actor.id, caseId)
      .all<{
        id: string;
        quote: string;
        details: string | null;
        mime: string;
        date: string;
        reply: string | null;
        inspected: string | null;
        brief: string | null;
      }>()
  ).results.map(({ details, ...row }) => {
    const evidence = details
      ? (JSON.parse(details) as EvidenceManifest["accepted"][number]["details"])
      : null;
    return {
      ...row,
      quoteStart: evidence?.start ?? null,
      rows: evidence?.rows ?? [],
      brief: row.brief ? patientBrief.parse(JSON.parse(row.brief)) : null,
    };
  });
}
export async function inspectSource(
  db: D1Database,
  storage: R2Bucket,
  actor: Actor,
  caseId: string,
  assignment: string,
) {
  const source = await db
    .prepare("SELECT a.object_key,a.mime,a.digest" + eligible + " AND a.id=?")
    .bind(actor.session, actor.id, caseId, assignment)
    .first<{ object_key: string; digest: string; mime: string }>();
  if (!source) throw new CareError(404);
  const bytes = await verifiedBytes(storage, source);
  await mutate(db, actor, caseId, crypto.randomUUID(), {
    kind: "inspect",
    assignment,
    digest: source.digest,
  });
  return new Response(bytes, {
    headers: {
      "Content-Type": source.mime,
      "Content-Disposition": "attachment",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// Individual assignments can end while other parts of the page are loading,
// even when the same person still has case access.
export async function verifyCaseView(
  db: D1Database,
  actor: Actor,
  caseId: string,
  view: {
    access: Access;
    updates: readonly { id: string }[];
    memories: readonly { id: string }[];
    helperSupport: {
      requests: readonly { id: string }[];
      helpers: readonly { id: string }[];
      choice: { id: string } | null;
    } | null;
    plan: readonly { id: string }[];
    assigned: readonly { id: string }[] | null;
    records?: { documents: readonly { id: string; revision: number }[] } | null;
    recoveries?: readonly { id: string }[] | null;
  },
) {
  const { access, plan, assigned } = view;
  if (!sameAccess(await resolveCaseAccess(db, actor, caseId), access))
    throw new CareError(404);
  // A stop followed by a new share to the same member does not make
  // the previous share, request or opt-in valid again. Recheck the IDs
  // together, without putting the underlying text into a query parameter.
  const support = view.helperSupport;
  if (
    access.grant &&
    (view.updates.length || view.memories.length || support)
  ) {
    const ids = (rows: readonly { id: string }[] = []) =>
      JSON.stringify(rows.map((row) => row.id));
    const current = await db
      .prepare(`WITH reader AS (
        SELECT case_id,grant_id FROM verified_case_sessions
        WHERE case_id=? AND grant_id=? AND actor=? AND session_id=?)
      SELECT 1 FROM reader r
      WHERE NOT EXISTS(SELECT value FROM json_each(?) EXCEPT
        SELECT post FROM visible_circle_readers WHERE case_id=r.case_id AND grant_id=r.grant_id)
      AND NOT EXISTS(SELECT value FROM json_each(?) EXCEPT
        SELECT id FROM shared_keepsakes WHERE case_id=r.case_id AND grant_id=r.grant_id)
      AND NOT EXISTS(SELECT value FROM json_each(?) EXCEPT
        SELECT id FROM helper_readers WHERE case_id=r.case_id AND grant_id=r.grant_id)
      AND NOT EXISTS(SELECT value FROM json_each(?) EXCEPT
        SELECT id FROM available_helpers WHERE case_id=r.case_id AND grant_id<>r.grant_id)
      AND (?=0 OR ? IS (SELECT id FROM support_choices
        WHERE case_id=r.case_id AND grant_id=r.grant_id ORDER BY rowid DESC LIMIT 1))`)
      .bind(
        caseId,
        access.grant,
        actor.id,
        actor.session,
        ids(view.updates),
        ids(view.memories),
        ids(support?.requests),
        ids(support?.helpers),
        support ? 1 : 0,
        support?.choice?.id ?? null,
      )
      .first();
    if (!current) throw new CareError(404);
  }
  if (
    access.scope === "manage" &&
    access.grant &&
    (view.records?.documents.length || view.recoveries?.length)
  ) {
    await verifyDelegations(
      db,
      actor,
      caseId,
      access.grant,
      view.records?.documents,
      view.recoveries ?? [],
    );
  }
  if (access.scope !== "physician" || (!plan.length && !assigned?.length))
    return;
  const valid = await db
    .prepare(
      `WITH allowed AS (
 SELECT a.id,a.brief ` +
        eligible +
        ` AND a.grant_id=? AND a.credential=?)
 SELECT 1 WHERE NOT EXISTS(SELECT value FROM json_each(?) EXCEPT SELECT id FROM allowed)
 AND NOT EXISTS(SELECT value FROM json_each(?) EXCEPT SELECT h.value FROM allowed a JOIN json_each(a.brief,'$.history') h)`,
    )
    .bind(
      actor.session,
      actor.id,
      caseId,
      access.grant,
      access.credential ?? null,
      JSON.stringify(assigned?.map((a) => a.id) ?? []),
      JSON.stringify(plan.map((row) => row.id)),
    )
    .first();
  if (!valid) throw new CareError(404);
}
