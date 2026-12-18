import { createHash } from "node:crypto";

const digest = (input) => createHash("sha256").update(input).digest("hex");

// Audit links survive clearance, while the referenced documents and runs
// do not. Never treat a closed, expired or erased request as live permission.
export async function verifyOperatorHistory(all) {
  const unlinked = await all(`SELECT 1 FROM care_events e
 WHERE (e.kind='requestOperator' AND NOT EXISTS(SELECT 1 FROM recovery_requests q WHERE q.id=e.id))
 OR ((e.kind='cancelOperator' OR e.request_key LIKE 'operator:%')
 AND NOT EXISTS(SELECT 1 FROM recovery_actions a WHERE a.id=e.id)) LIMIT 1`);
  if (unlinked.length) throw new Error("Missing operator history");
  const rows = await all(`SELECT q.id,q.operator,q.original,q.revision,
 ask.digest,ask.kind,ask.actor,c.patient,ask.recorded,original.kind source,original.actor payer,
 outcome.id actionId,outcome.kind action,outcome.actor byActor,outcome.digest resultDigest,
 outcome.recorded acted,outcome.request_key requestKey,
 EXISTS(SELECT 1 FROM case_erasure WHERE case_id=q.case_id AND state='verified') erased,
 EXISTS(SELECT 1 FROM guide_recoveries g JOIN ai_runs r ON r.id=g.id JOIN ai_runs prior ON g.original=prior.id
 WHERE g.id=outcome.id AND g.original=q.original AND prior.case_id=c.id AND r.case_id=c.id
 AND r.price=0 AND prior.price=1 AND r.generation=2 AND prior.generation=1 AND prior.state='interrupted'
 AND prior.payer=c.patient AND r.payer=c.patient AND r.policy=prior.policy AND r.snapshot=prior.snapshot
 AND r.language=prior.language AND r.contract=prior.contract) validRun,
 EXISTS(SELECT 1 FROM credit_ledger WHERE id IN ('reserve:'||outcome.id,'settle:'||outcome.id)) charged
 FROM recovery_requests q JOIN care_cases c ON c.id=q.case_id
 JOIN care_events ask ON ask.id=q.id JOIN care_events original ON original.id=q.original
 LEFT JOIN recovery_actions a ON a.ticket=q.id LEFT JOIN care_events outcome ON outcome.id=a.id`);
  let started = 0;
  let cancelled = 0;
  for (const row of rows) {
    const request = {
      kind: "requestOperator",
      run: row.original,
      operator: row.operator,
    };
    if (
      row.kind !== request.kind ||
      row.actor !== row.patient ||
      row.source !== "guide" ||
      row.payer !== row.patient ||
      row.digest !== digest(JSON.stringify(request))
    )
      throw new Error("Invalid operator request");
    if (!row.actionId) continue;
    if (
      row.acted < row.recorded ||
      row.acted >= row.recorded + 900 ||
      row.charged
    )
      throw new Error("Invalid operator timing or price");
    if (row.action === "cancelOperator") {
      if (
        row.byActor !== row.patient ||
        row.resultDigest !==
          digest(JSON.stringify({ kind: "cancelOperator", ticket: row.id }))
      )
        throw new Error("Invalid operator cancellation");
      cancelled++;
    } else {
      if (
        row.action !== "recover" ||
        row.byActor !== row.operator ||
        row.requestKey !== "operator:" + row.id ||
        row.resultDigest !== digest(row.id) ||
        (!row.erased && !row.validRun)
      )
        throw new Error("Invalid operator retry");
      started++;
    }
  }
  return { requested: rows.length, started, cancelled };
}
