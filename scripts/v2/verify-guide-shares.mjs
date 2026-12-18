import { createHash } from "node:crypto";

const digest = (input) =>
  createHash("sha256").update(JSON.stringify(input)).digest("hex");

// Verify historical grants with the original citations, even after withdrawal.
// The source and guide ledger checks independently verify both endpoints.
export async function verifyGuideShares(all) {
  const events =
    await all(`SELECT e.id,e.kind,e.actor=c.patient authorized,e.case_id,e.digest,e.rowid seq,
 h.artifact,h.grant_id,h.credential,h.assignments,h.previous,h.stopped,
 a.citations,r.case_id origin,x.state='verified' erased
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN case_erasure x ON x.case_id=e.case_id
 LEFT JOIN guide_shares h ON h.id=e.id AND h.case_id=e.case_id
 LEFT JOIN ai_artifacts a ON a.id=h.artifact LEFT JOIN ai_runs r ON r.id=a.run
 WHERE e.kind IN ('shareGuide','stopGuide') OR h.id IS NOT NULL ORDER BY e.rowid`);
  const invalid = await all(`SELECT h.id FROM guide_shares h
 JOIN care_events e ON e.id=h.id JOIN json_each(h.assignments) j
 JOIN ai_artifacts a ON a.id=h.artifact
 LEFT JOIN source_assignments s ON s.id=j.value AND s.case_id=h.case_id
 AND s.grant_id=h.grant_id AND s.credential=h.credential
 LEFT JOIN care_events start ON start.id=s.id LEFT JOIN care_events end ON end.id=s.stopped
 WHERE s.id IS NULL OR s.decision IS NOT json_extract(a.citations,'$['||j.key||'].decision')
 OR start.rowid>=e.rowid OR end.rowid<=e.rowid LIMIT 1`);
  if (invalid.length) throw new Error("Invalid guide source assignment");
  const prior = new Map();
  const pending = new Map();
  let copies = 0;
  let stops = 0;
  for (const row of events) {
    if (row.erased) {
      if (row.artifact !== null)
        throw new Error("Guide share survived erasure");
      continue;
    }
    if (!row.authorized) throw new Error("Invalid guide share owner");
    if (row.kind === "stopGuide") {
      const share = pending.get(row.id);
      if (
        row.artifact !== null ||
        !share ||
        share.case_id !== row.case_id ||
        row.digest !==
          digest({ kind: "stopGuide", share: share.id, confirmed: true })
      )
        throw new Error("Invalid guide stop receipt");
      pending.delete(row.id);
      stops++;
      continue;
    }
    const assignments = JSON.parse(row.assignments);
    const key = JSON.stringify([row.artifact, row.grant_id, row.credential]);
    const previous = prior.get(key);
    if (
      row.kind !== "shareGuide" ||
      row.case_id !== row.origin ||
      (previous?.id ?? null) !== row.previous ||
      (previous &&
        previous.assignments === row.assignments &&
        (!previous.stopped || pending.has(previous.stopped))) ||
      !Array.isArray(assignments) ||
      !assignments.length ||
      assignments.length !== JSON.parse(row.citations).length ||
      row.digest !==
        digest({
          kind: "shareGuide",
          artifact: row.artifact,
          grant: row.grant_id,
          credential: row.credential,
          assignments,
          previous: row.previous,
          reviewed: true,
        })
    )
      throw new Error("Invalid guide share receipt");
    if (row.stopped) pending.set(row.stopped, row);
    prior.set(key, row);
    copies++;
  }
  if (pending.size) throw new Error("Missing guide stop receipt");
  return { copies, stops };
}
