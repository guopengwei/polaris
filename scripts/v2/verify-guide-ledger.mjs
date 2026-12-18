// Reconstruct settlement from admission and publication, independently of
// the repair views. Keep the wallet and case identifiers out of the logs.
export async function verifyGuideLedger(all) {
  const check = (ok) => {
    if (!ok) throw new Error("Invalid guide ledger");
  };
  const counts = {
    paid: 0,
    free: 0,
    captured: 0,
    released: 0,
    pending: 0,
    timedOut: 0,
  };
  const rows =
    await all(`SELECT r.id,r.state,r.price,r.payer,c.patient,e.actor,e.kind,e.recorded,
 d.deadline,d.timed_out,a.published,b.amount debit,b.payer owner,b.effect held,
 s.amount settlement,s.payer recipient,s.effect outcome,s.recorded settled
 FROM ai_runs r JOIN care_cases c ON c.id=r.case_id JOIN care_events e ON e.id=r.id AND e.case_id=r.case_id
 LEFT JOIN guide_deadlines d ON d.run=r.id LEFT JOIN ai_artifacts a ON a.run=r.id
 LEFT JOIN credit_ledger b ON b.id='reserve:'||r.id LEFT JOIN credit_ledger s ON s.id='settle:'||r.id`);
  for (const r of rows) {
    const pending = r.state === "reserved";
    const published = r.state === "published";
    check(
      pending ||
        published ||
        ["failed", "superseded", "interrupted"].includes(r.state),
    );
    check((r.published !== null) === published && r.payer === r.patient);
    if (pending) counts.pending++;
    // Historical terminal runs are not assigned retroactive deadlines.
    if (r.deadline !== null) {
      check(r.deadline === r.recorded + 900);
      if (published) check(r.published < r.deadline);
      if (r.timed_out !== null) {
        check(r.state === "interrupted" && r.timed_out >= r.deadline);
        counts.timedOut++;
      }
    } else check(!pending);
    if (r.price === 0) {
      check(
        ["refresh", "recover"].includes(r.kind) &&
          r.debit === null &&
          r.settlement === null,
      );
      counts.free++;
      continue;
    }
    check(r.price === 1 && r.kind === "guide" && r.actor === r.patient);
    check(
      r.owner === r.payer &&
        r.debit === -r.price &&
        r.held === "reserve:" + r.id,
    );
    counts.paid++;
    if (pending) {
      check(r.settlement === null);
      continue;
    }
    check(
      r.recipient === r.payer &&
        r.outcome === r.state + ":" + r.id &&
        r.settlement === (published ? 0 : r.price),
    );
    if (r.timed_out !== null) check(r.timed_out === r.settled);
    if (published) counts.captured++;
    else counts.released++;
  }
  // Verified erasure removes case content but retains the financial pair.
  const orphan = await all(`SELECT 1 FROM credit_ledger l
 LEFT JOIN ai_runs r ON r.id=substr(l.id,instr(l.id,':')+1)
 WHERE (l.id GLOB 'reserve:*' OR l.id GLOB 'settle:*') AND r.id IS NULL
 AND NOT EXISTS(SELECT 1 FROM care_events e JOIN case_erasure x ON x.case_id=e.case_id
 JOIN credit_ledger b ON b.id='reserve:'||e.id JOIN credit_ledger s ON s.id='settle:'||e.id
 WHERE x.state='verified' AND e.kind='guide' AND e.actor=x.actor AND e.id=substr(l.id,instr(l.id,':')+1)
 AND b.payer=e.actor AND b.amount=-1 AND b.effect=b.id AND s.payer=e.actor AND (
 (s.amount=0 AND s.effect='published:'||e.id) OR
 (s.amount=1 AND s.effect IN ('superseded:'||e.id,'interrupted:'||e.id,'failed:'||e.id)))) LIMIT 1`);
  check(orphan.length === 0);
  return counts;
}
