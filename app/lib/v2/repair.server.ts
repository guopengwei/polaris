import type { WebEnv } from "@workers/web/env";
import { type Actor, CareError } from "./care.server";

type Jobs = Pick<
  WebEnv,
  "DB" | "ANALYSIS_WORKFLOW" | "DOCUMENT_WORKFLOW" | "RENDER_WORKFLOW"
>;
// D1 orders expiry against publication. The same transition records the
// timeout, settles the hold once and enqueues a private refresh hint.
export async function reconcileGuides(db: D1Database) {
  await db
    .prepare(`UPDATE ai_runs SET state='interrupted'
 WHERE state='reserved' AND id IN (
  SELECT g.id FROM pending_guides g WHERE g.deadline<=unixepoch()
  AND NOT EXISTS(SELECT 1 FROM ai_artifacts WHERE run=g.id)
  ORDER BY g.deadline,g.id LIMIT 25)`)
    .run();
}
// A deadline never changes the source, the original guide or its settlement.
// Run the bounded sweeps independently so one failed family cannot starve the others.
async function finishAll(work: Promise<unknown>[]) {
  const results = await Promise.allSettled(work);
  if (results.some((r) => r.status === "rejected"))
    throw new Error("Processing repair incomplete");
}
export async function reconcileProcessing(db: D1Database) {
  await finishAll([
    db
      .prepare(`UPDATE care_documents SET status='failed',revision=1,timed_out=unixepoch()
 WHERE id IN (SELECT id FROM document_work WHERE deadline<=unixepoch() ORDER BY deadline,id LIMIT 25)`)
      .run(),
    db
      .prepare(`UPDATE artifact_pdfs SET state='failed',timed_out=unixepoch()
 WHERE artifact IN (SELECT id FROM pdf_work WHERE deadline<=unixepoch() ORDER BY deadline,id LIMIT 25)`)
      .run(),
    db
      .prepare(`UPDATE guide_translations SET state='failed',timed_out=unixepoch()
 WHERE id IN (SELECT id FROM translation_jobs WHERE deadline<=unixepoch() ORDER BY deadline,id LIMIT 25)`)
      .run(),
  ]);
}

export async function repairStarts(env: Jobs) {
  // Advance the rotation before dispatch, even when the Workflow API loses
  // the response. A repeat uses the same instance ID and immutable input.
  const queries = [
    [
      env.ANALYSIS_WORKFLOW,
      `UPDATE ai_runs SET repair_count=repair_count+1 WHERE id IN (
      SELECT g.id FROM pending_guides g JOIN ai_runs r ON r.id=g.id
      WHERE g.deadline>unixepoch() ORDER BY r.repair_count,g.deadline,g.id LIMIT 10) RETURNING id`,
    ],
    [
      env.DOCUMENT_WORKFLOW,
      `UPDATE care_documents SET repair_count=repair_count+1 WHERE id IN (
      SELECT id FROM document_work WHERE deadline>unixepoch() ORDER BY repair_count,deadline,id LIMIT 10) RETURNING id`,
    ],
    [
      env.RENDER_WORKFLOW,
      `UPDATE guide_translations SET repair_count=repair_count+1 WHERE id IN (
      SELECT id FROM translation_jobs WHERE deadline>unixepoch() ORDER BY repair_count,deadline,id LIMIT 10)
      RETURNING 'translation-'||id AS id`,
    ],
    [
      env.RENDER_WORKFLOW,
      `UPDATE artifact_pdfs SET repair_count=repair_count+1 WHERE artifact IN (
      SELECT id FROM pdf_work WHERE deadline>unixepoch() ORDER BY repair_count,deadline,id LIMIT 10) RETURNING artifact AS id`,
    ],
  ] as const;
  await finishAll(
    queries.map(async ([workflow, sql]) => {
      const rows = await env.DB.prepare(sql).all<{ id: string }>();
      if (rows.results.length)
        await workflow.createBatch(
          rows.results.map((params) => ({ id: params.id, params })),
        );
    }),
  );
}
const metrics = `
 (SELECT count(*) FROM current_translations WHERE state='pending') pendingTranslations,
 (SELECT count(*) FROM visit_reminders WHERE state='pending' AND due<=unixepoch()) dueReminders,
 (SELECT count(*) FROM room_intents)+(SELECT count(*) FROM task_refreshes)+(SELECT count(*) FROM circle_refreshes) pendingRoomHints,
 (SELECT count(*) FROM care_documents WHERE status='failed') failedDocuments,
 (SELECT count(*) FROM case_object_writes WHERE started<unixepoch()-600) unresolvedUploads,
 (SELECT count(*) FROM case_erasure WHERE state<>'verified') pendingErasures,
 (SELECT count(*) FROM ai_runs WHERE state='reserved') reserved,
 (SELECT count(*) FROM guide_deadlines d JOIN ai_runs r ON r.id=d.run
 WHERE r.state='reserved' AND d.deadline<=unixepoch()) expiredGuides,
 (SELECT count(*) FROM ai_runs r LEFT JOIN credit_ledger b ON b.id='reserve:'||r.id
 LEFT JOIN credit_ledger s ON s.id='settle:'||r.id
 WHERE (r.price=0 AND (s.id IS NOT NULL OR b.id IS NOT NULL))
 OR (r.price>0 AND (b.payer IS NOT r.payer OR b.amount IS NOT -r.price OR b.effect IS NOT b.id
 OR (r.state<>'reserved' AND (s.payer IS NOT r.payer OR s.effect IS NOT (r.state||':'||r.id)
 OR s.amount IS NOT iif(r.state='published',0,r.price)))))
 OR (r.state='reserved' AND NOT EXISTS(SELECT 1 FROM pending_guides WHERE id=r.id))
 OR (r.state='published')<>EXISTS(SELECT 1 FROM ai_artifacts WHERE run=r.id)) unsettled,
 (SELECT count(*) FROM care_escalations WHERE state='backup') backup,
 (SELECT count(*) FROM care_escalations WHERE state IN ('overdue','open') AND due<=unixepoch()) overdue,
 (SELECT count(*) FROM record_decisions d WHERE NOT EXISTS(SELECT 1 FROM patient_snapshots s WHERE s.id=d.id AND s.case_id=d.case_id)) missingSnapshots,
 (SELECT count(*) FROM (SELECT receipt FROM notification_intents WHERE receipt IS NOT NULL GROUP BY receipt HAVING count(*)>1)) duplicateReceipts,
 (SELECT count(*) FROM care_escalations WHERE state IN ('open','overdue','backup')) unacknowledged,
 (SELECT count(*) FROM notification_intents WHERE state='sending') unknownSends,
 (SELECT count(*) FROM notification_intents WHERE state='exhausted') exhaustedSends,
 (SELECT count(*) FROM care_documents WHERE status='pending') pendingDocuments,
 (SELECT count(*) FROM artifact_pdfs p JOIN current_guides g ON g.id=p.artifact WHERE p.state='pending') pendingPdfs,
 (SELECT max(0,unixepoch()-min(due)) FROM notification_intents WHERE state='pending') oldestDueSeconds`;

type Counts = Record<string, number | null>;

// Scheduled Ops has no interactive principal. Web inspections use the
// guarded write below and never call this unaudited path.
export function health(db: D1Database) {
  return db.prepare("SELECT " + metrics).first<Counts>();
}

const inspectorAccess = ` FROM system_inspectors i JOIN user u ON i.actor=u.id
 JOIN session s ON s.userId=u.id
 WHERE i.actor=? AND i.revoked IS NULL AND u.emailVerified=1 AND s.id=? AND s.expiresAt>unixepoch()`;

export async function canInspect(db: D1Database, actor: Actor) {
  return !!(await db
    .prepare("SELECT 1" + inspectorAccess)
    .bind(actor.id, actor.session)
    .first());
}

// The counters are returned only by a successful audit insert. Revocation,
// expiry and a failed audit all prevent the result from leaving D1.
export async function inspectHealth(db: D1Database, actor: Actor) {
  const row = await db
    .prepare(`INSERT INTO system_inspections(id,actor,recorded)
 SELECT ?,i.actor,unixepoch() ${inspectorAccess} RETURNING ${metrics}`)
    .bind(crypto.randomUUID(), actor.id, actor.session)
    .first<Counts>();
  if (!row) throw new CareError(403);
  return row;
}
