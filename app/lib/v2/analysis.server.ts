import { type Actor, CareError, requireCaseCapability } from "./care.server";
import { guideCitations } from "./guide-evidence";
import { suggestedGuideline } from "./guideline-catalog";
import { hash, storeOutput } from "./records.server";

// Only for the fixture wallet. The event and business payment are separate keys.
export async function creditFixture(
  db: D1Database,
  actor: Actor,
  event: string,
  payment: string,
) {
  await db
    .prepare(`INSERT INTO credit_ledger(id,payer,amount,effect,recorded)
 SELECT ?,userId,1,?,unixepoch() FROM session WHERE id=? AND userId=? AND expiresAt>unixepoch()
 ON CONFLICT DO NOTHING`)
    .bind("event:" + event, "payment:" + payment, actor.session, actor.id)
    .run();
}

export async function failGuide(db: D1Database, id: string) {
  await db
    .prepare(
      "UPDATE ai_runs SET state='interrupted' WHERE id IN (SELECT id FROM pending_guides WHERE id=?) AND NOT EXISTS(SELECT 1 FROM ai_artifacts WHERE run=ai_runs.id)",
    )
    .bind(id)
    .run();
}
export async function assignedRecoveries(
  db: D1Database,
  actor: Actor,
  caseId: string,
) {
  const { grant } = await requireCaseCapability(
    db,
    actor,
    caseId,
    "analysis.recover",
  );
  return (
    await db
      .prepare(
        `SELECT d.target id FROM current_delegations d JOIN verified_case_sessions a
 ON a.case_id=d.case_id AND a.actor=d.actor AND a.grant_id=d.grant_id
 WHERE d.case_id=? AND d.grant_id=? AND d.kind='assignRecovery' AND a.actor=? AND a.session_id=?
 AND NOT EXISTS(SELECT 1 FROM active_stewards WHERE grant_id=d.grant_id)`,
      )
      .bind(caseId, grant, actor.id, actor.session)
      .all<{ id: string }>()
  ).results;
}
// Exact source excerpts only. No generated medical conclusions.
export async function runGuide(db: D1Database, id: string, storage: R2Bucket) {
  const candidate = await db
    .prepare(`SELECT r.case_id,r.generation,r.language,r.snapshot,g.citations
 FROM ai_runs r JOIN pending_guides job ON job.id=r.id AND job.deadline>unixepoch()
 JOIN guide_inputs g ON g.snapshot=r.snapshot AND g.case_id=r.case_id
 JOIN care_cases c ON c.id=r.case_id AND c.patient=r.payer
 WHERE r.id=? AND (r.generation=1 OR (r.generation=2 AND EXISTS(SELECT 1 FROM guide_recoveries WHERE id=r.id)))
 AND r.state='reserved' AND r.policy='simulation-v1' AND g.is_current AND json_array_length(g.citations)=g.expected`)
    .bind(id)
    .first<{
      case_id: string;
      generation: number;
      language: string;
      snapshot: string;
      citations: string;
    }>();
  if (candidate) {
    const { case_id, generation, snapshot, language, citations } = candidate;
    // Identity follows this execution, independent of the content hash.
    // Retries converge on one private key, even if D1 never replied.
    const identity = await hash(
      new TextEncoder().encode(JSON.stringify(["guide", id, generation]))
        .buffer,
    );
    const artifact = "a-" + identity.slice(0, 32);
    const payload = await storeOutput(
      db,
      storage,
      case_id,
      `artifacts/${artifact}`,
      "payload.json",
      {
        contract: "fixture-guide-v1",
        run: id,
        generation,
        snapshot,
        language,
        citations: JSON.parse(citations),
      },
    );
    // The publication trigger revalidates every citation against the head
    // and settles the reservation in this same guarded statement.
    await db
      .prepare(`INSERT INTO ai_artifacts(id,run,citations,published,payload_key,payload_digest)
    SELECT ?,r.id,?,unixepoch(),?,? FROM ai_runs r JOIN care_cases c ON c.id=r.case_id AND c.patient=r.payer
    JOIN pending_guides job ON job.id=r.id AND job.deadline>unixepoch()
    WHERE r.id=? AND r.case_id=? AND r.generation=? AND r.snapshot=? AND r.state='reserved'
    AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=r.case_id AND archived=1)
    ON CONFLICT(run) DO NOTHING`)
      .bind(
        artifact,
        citations,
        payload.key,
        payload.digest,
        id,
        case_id,
        generation,
        snapshot,
      )
      .run();
  }
  // A deadline reached before or during storage is a service interruption.
  // A thrown write above is unknown and must be retried instead.
  await db
    .prepare(
      `UPDATE ai_runs SET state=iif((SELECT deadline FROM guide_deadlines WHERE run=ai_runs.id)<=unixepoch(),'interrupted','failed')
       WHERE id IN (SELECT id FROM pending_guides WHERE id=?)
       AND NOT EXISTS(SELECT 1 FROM ai_artifacts WHERE run=ai_runs.id)`,
    )
    .bind(id)
    .run();
}
export async function insights(db: D1Database, actor: Actor, caseId: string) {
  await requireCaseCapability(db, actor, caseId, "analysis.start");
  if (
    await db
      .prepare("SELECT 1 FROM case_lifecycle WHERE case_id=? AND archived=1")
      .bind(caseId)
      .first()
  )
    throw new CareError(409);
  const available = await db
    .prepare(
      "SELECT coalesce(sum(amount),0) AS available FROM credit_ledger WHERE payer=?",
    )
    .bind(actor.id)
    .first<number>("available");
  const head = await db
    .prepare(
      `SELECT g.snapshot id,p.manifest->>'$.condition.label' condition
      FROM guide_inputs g JOIN patient_snapshots p ON p.id=g.snapshot AND p.case_id=g.case_id
      WHERE g.case_id=? AND g.is_current AND g.expected=json_array_length(g.citations)`,
    )
    .bind(caseId)
    .first<{ id: string; condition: string | null }>();
  // Older text is readable only if every exact decision is still in the
  // current snapshot. A matching quote in a replacement is insufficient.
  const rows = await db
    .prepare(`WITH head AS (SELECT id FROM patient_snapshots WHERE case_id=? ORDER BY revision DESC LIMIT 1)
 SELECT r.id,r.state,r.language,r.price,r.snapshot, r.snapshot<>head.id historical,
 q.id operatorTicket,q.expires operatorExpires,
 EXISTS(SELECT 1 FROM guide_deadlines d WHERE d.run=r.id AND d.timed_out IS NOT NULL) timedOut,
 EXISTS(SELECT 1 FROM current_operators WHERE actor='operator') canAskOperator,
 EXISTS(SELECT 1 FROM recovery_actions WHERE id=r.id) operatorRetry,
 (SELECT json_group_array(json_object('id',t.id,'source',t.source,'requested',t.requested,'effective',t.effective,'reason',t.reason,
 'generated',t.generated,'model',t.model,'version',t.version,'state',t.state,'review',t.review,'revision',t.revision,'lines',json(coalesce(t.lines,'[]'))))
 FROM current_translations t WHERE t.artifact=a.id AND t.payer=r.payer AND t.case_id=r.case_id) translations,
 EXISTS(SELECT 1 FROM care_events e WHERE e.id=r.id AND e.kind='refresh') refresh,EXISTS(SELECT 1 FROM recoverable_guides WHERE id=r.id) recoverable,a.id artifact,a.published,p.state pdf,
 g.citations,g.accepted,g.omitted
 FROM ai_runs r CROSS JOIN head JOIN verified_case_sessions s ON s.case_id=r.case_id AND s.actor=r.payer
 LEFT JOIN pending_operator_recoveries q ON q.original=r.id
 LEFT JOIN ai_artifacts a ON a.run=r.id LEFT JOIN readable_guides g ON g.id=a.id
 LEFT JOIN artifact_pdfs p ON p.artifact=g.id AND g.is_current
 WHERE r.case_id=? AND r.payer=? AND s.scope='patient' AND s.session_id=?
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=r.case_id AND archived=1)
 ORDER BY r.rowid DESC`)
    .bind(caseId, caseId, actor.id, actor.session)
    .all<{
      id: string;
      state: string;
      historical: number;
      recoverable: number;
      timedOut: number;
      canAskOperator: number;
      operatorRetry: number;
      operatorTicket: string | null;
      operatorExpires: number | null;
      refresh: number;
      price: number;
      snapshot: string;
      language: string;
      artifact: string | null;
      published: number | null;
      pdf: string | null;
      translations: string;
      citations: string | null;
      accepted: string | null;
      omitted: number | null;
    }>();
  return {
    available: available ?? 0,
    snapshot: head?.id ?? null,
    suggestedGuideline: suggestedGuideline(head?.condition),
    runs: rows.results.map(({ accepted, ...row }) => ({
      ...row,
      historical: row.historical === 1,
      translations: JSON.parse(row.translations) as {
        id: string;
        source: string | null;
        requested: string;
        effective: string | null;
        reason: string | null;
        model: string;
        version: string;
        generated: number | null;
        state: string;
        review: string | null;
        revision: number;
        lines: string[];
      }[],
      citations: guideCitations(row.citations, accepted),
    })),
  };
}

export async function publishPdf(
  db: D1Database,
  artifact: string,
  result: { key: string; digest: string } | null,
) {
  await db
    .prepare(`UPDATE artifact_pdfs SET state=?,object_key=?,digest=? WHERE artifact=? AND state='pending'
 AND EXISTS(SELECT 1 FROM pdf_work WHERE id=artifact_pdfs.artifact AND deadline>unixepoch())`)
    .bind(
      result ? "ready" : "failed",
      result?.key ?? null,
      result?.digest ?? null,
      artifact,
    )
    .run();
}
export async function downloadPdf(
  db: D1Database,
  storage: R2Bucket,
  actor: Actor,
  caseId: string,
  artifact: string,
) {
  const read = async () => {
    const row = await db
      .prepare(`SELECT p.object_key,p.digest FROM artifact_pdfs p JOIN current_guides a ON a.id=p.artifact
 JOIN session s ON s.userId=a.payer JOIN user u ON u.id=s.userId WHERE a.id=? AND a.case_id=? AND p.state='ready'
 AND s.id=? AND u.id=? AND s.expiresAt>unixepoch() AND u.emailVerified=1`)
      .bind(artifact, caseId, actor.session, actor.id)
      .first<{ object_key: string; digest: string }>();
    if (!row) throw new CareError(404);
    return row;
  };
  const row = await read();
  const object = await storage.get(row.object_key);
  if (!object) throw new CareError(503);
  const bytes = await object.arrayBuffer();
  if ((await hash(bytes)) !== row.digest) throw new CareError(503);
  await read();
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
