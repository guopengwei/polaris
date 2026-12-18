import { createHash } from "node:crypto";

const fingerprint = (input) =>
  createHash("sha256").update(JSON.stringify(input)).digest("hex");

// Check the historical grant and exact item. The live view intentionally
// excludes spent assignments and would discard the evidence of a retry.
export async function verifyDelegations(all) {
  const confirmations = await all(`SELECT e.case_id,e.rowid AS sequence,e.digest
 FROM care_events e JOIN care_cases c ON c.id=e.case_id AND e.actor=c.patient
 WHERE e.kind='confirm'`);
  const confirmed = new Map(confirmations.map((row) => [row.digest, row]));
  const rows =
    await all(`SELECT e.case_id,e.rowid AS sequence,e.kind,e.digest,e.actor,c.patient,d.grant_id AS grantId,
 accepted.rowid AS accepted,
 d.target,d.revision,i.scope,source.kind AS sourceKind,
 EXISTS(SELECT 1 FROM case_erasure WHERE case_id=e.case_id AND state='verified') erased,
 EXISTS(SELECT 1 FROM care_documents doc WHERE doc.id=d.target AND doc.case_id=e.case_id
 AND d.revision BETWEEN 1 AND doc.revision
 AND (d.revision=1 OR EXISTS(SELECT 1 FROM record_decisions r JOIN care_events prior ON prior.id=r.id
 WHERE r.document=doc.id AND r.revision=d.revision AND prior.kind='review' AND prior.rowid<e.rowid))
 AND NOT EXISTS(SELECT 1 FROM record_decisions r JOIN care_events earlier ON earlier.id=r.id
 WHERE r.document=doc.id AND r.revision>d.revision AND earlier.rowid<e.rowid)) validReview,
 EXISTS(SELECT 1 FROM ai_runs r WHERE r.id=d.target AND r.case_id=e.case_id AND r.price=1
 AND r.state='interrupted' AND r.payer=c.patient AND d.revision=0
 AND NOT EXISTS(SELECT 1 FROM guide_recoveries gr JOIN care_events retry ON retry.id=gr.id
 WHERE gr.original=r.id AND retry.rowid<e.rowid)) validRetry
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN care_delegations d ON d.id=e.id AND d.case_id=e.case_id
 LEFT JOIN care_grants g ON g.id=d.grant_id AND g.case_id=e.case_id
 LEFT JOIN care_events accepted ON accepted.id=g.id AND accepted.kind='accept' AND accepted.actor=g.member
 LEFT JOIN care_invitations i ON i.id=g.invitation AND i.case_id=g.case_id
 LEFT JOIN care_events source ON source.id=d.target AND source.case_id=e.case_id AND source.rowid<e.rowid
 WHERE e.kind IN ('assignReview','assignRecovery') OR d.id IS NOT NULL`);
  const counts = { reviews: 0, retries: 0, erased: 0 };
  for (const row of rows) {
    const review = row.kind === "assignReview";
    if (row.actor !== row.patient || (!review && row.kind !== "assignRecovery"))
      throw new Error("Invalid delegation author");
    if (row.erased) {
      if (row.grantId !== null)
        throw new Error("Retained delegation after erasure");
      counts.erased++;
      continue;
    }
    const confirmation = confirmed.get(
      fingerprint({ kind: "confirm", grant: row.grantId }),
    );
    if (
      !confirmation ||
      confirmation.case_id !== row.case_id ||
      row.accepted === null ||
      row.accepted >= confirmation.sequence ||
      confirmation.sequence >= row.sequence
    )
      throw new Error("Invalid delegation confirmation");
    const input = review
      ? {
          kind: row.kind,
          grant: row.grantId,
          document: row.target,
          revision: row.revision,
        }
      : { kind: row.kind, grant: row.grantId, run: row.target };
    if (
      row.scope !== "manage" ||
      row.digest !== fingerprint(input) ||
      (review
        ? row.sourceKind !== "upload" || !row.validReview
        : row.sourceKind !== "guide" || !row.validRetry)
    )
      throw new Error("Invalid delegation target or grant");
    if (review) counts.reviews++;
    else counts.retries++;
  }
  // Operator actions have their own authorization history. A helper's
  // action must match a prior assignment to the same grant, even when
  // another person now has permission to review the same original.
  const invalid = await all(`WITH receipts AS (
 SELECT e.actor,c.patient,h.id AS helper,g.member,
 EXISTS(SELECT 1 FROM recovery_actions WHERE id=e.id AND e.kind='recover') operator,
 EXISTS(SELECT 1 FROM case_erasure WHERE case_id=e.case_id AND state='verified') erased,
 EXISTS(SELECT 1 FROM care_delegations d JOIN care_events a ON a.id=d.id
   WHERE d.case_id=e.case_id AND d.grant_id=h.grant_id AND a.rowid<e.rowid AND (
   (e.kind='review' AND a.kind='assignReview' AND d.target=r.document AND d.revision=r.revision-1)
   OR (e.kind='recover' AND a.kind='assignRecovery' AND d.target=gr.original))) assigned
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN helper_events h ON h.id=e.id AND h.case_id=e.case_id
 LEFT JOIN care_grants g ON g.id=h.grant_id AND g.case_id=e.case_id
 LEFT JOIN record_decisions r ON r.id=e.id LEFT JOIN guide_recoveries gr ON gr.id=e.id
 WHERE e.kind IN ('review','recover'))
 SELECT 1 FROM receipts WHERE
 (helper IS NULL AND actor<>patient AND NOT operator)
 OR (helper IS NOT NULL AND (member IS NOT actor OR actor=patient OR operator OR (NOT erased AND NOT assigned)))
 LIMIT 1`);
  if (invalid.length) throw new Error("Invalid delegation receipt");
  return counts;
}
