import { createHash } from "node:crypto";

const hash = (text) => createHash("sha256").update(text).digest("hex");

// Compare historical selections with their original event receipts. A
// correction, withdrawal or expired credential can make a valid share inert.
export async function verifySourceShares(all) {
  const shares =
    await all(`SELECT e.id,e.kind,e.digest,e.rowid seq,e.case_id,a.credential approval,a.previous,a.stopped,e.actor=c.patient authorized,a.decision,a.grant_id AS recipient,a.brief,
 a.inspected,a.attested,a.reply,g.member,g.revoked,r.recorded approvedAt,r.expires,
 (SELECT later.recorded FROM credential_reviews later WHERE later.subject=r.subject
 AND later.scope=r.scope AND later.rowid>r.rowid ORDER BY later.rowid LIMIT 1) replaced,
 d.digest source,accepted.rowid acceptedAt,superseded.rowid supersededAt,
 g.scope,g.member=r.subject AND r.scope=g.scope AND r.approved=1 credential
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN source_assignments a ON a.id=e.id AND a.case_id=e.case_id
 LEFT JOIN care_grants g ON g.id=a.grant_id AND g.case_id=a.case_id
 LEFT JOIN credential_reviews r ON r.id=a.credential
 LEFT JOIN record_decisions decision ON decision.id=a.decision AND decision.case_id=a.case_id
 LEFT JOIN care_events accepted ON accepted.id=decision.id AND accepted.kind='review' AND accepted.case_id=a.case_id
 LEFT JOIN care_documents d ON d.id=decision.document AND d.case_id=a.case_id
 LEFT JOIN record_decisions successor ON successor.document=d.id AND successor.revision=decision.revision+1
 LEFT JOIN care_events superseded ON superseded.id=successor.id
 WHERE (e.kind='shareSource' OR a.id IS NOT NULL) AND NOT EXISTS(
 SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified') ORDER BY e.rowid`);
  const stops = new Map(
    (
      await all(`SELECT e.id,e.actor=c.patient authorized,e.digest,e.case_id,e.rowid seq
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 WHERE e.kind='stopSource' AND NOT EXISTS(
 SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')`)
    ).map((row) => [row.id, row]),
  );
  const prior = new Map();
  const linked =
    await all(`SELECT a.id,h.value,p.entry,e.digest,e.kind,e.actor=c.patient authorized
 FROM source_assignments a JOIN care_cases c ON c.id=a.case_id JOIN json_each(a.brief,'$.history') h
 LEFT JOIN plan_entries p ON p.id=h.value AND p.case_id=a.case_id
 LEFT JOIN care_events e ON e.id=p.id AND e.case_id=p.case_id`);
  const byAssignment = Map.groupBy(linked, (item) => item.id);
  for (const share of shares) {
    const brief = share.brief === null ? undefined : JSON.parse(share.brief);
    const command = {
      kind: "shareSource",
      decision: share.decision,
      grant: share.recipient,
    };
    const key = JSON.stringify([
      share.decision,
      share.recipient,
      share.approval,
    ]);
    const previous = prior.get(key);
    const receipt = {
      ...command,
      credential: share.approval,
      previous: share.previous,
      brief,
    };
    // Before migration 0052 a grant and approval could have just one assignment.
    const legacy =
      share.previous === null &&
      hash(JSON.stringify({ ...command, brief })) === share.digest;

    if (
      !share.authorized ||
      share.scope !== "physician" ||
      !share.credential ||
      !share.source ||
      !share.acceptedAt ||
      share.acceptedAt >= share.seq ||
      (share.supersededAt !== null && share.supersededAt <= share.seq) ||
      share.kind !== command.kind ||
      (!legacy && hash(JSON.stringify(receipt)) !== share.digest) ||
      (previous?.id ?? null) !== share.previous ||
      (previous && !(previous.end < share.seq)) ||
      (brief && brief.reviewed !== true)
    )
      throw new Error("Invalid source assignment");
    const stop = stops.get(share.stopped);
    if (share.stopped !== null) {
      const command = {
        kind: "stopSource",
        assignment: share.id,
        confirmed: true,
      };
      if (
        !stop?.authorized ||
        stop.case_id !== share.case_id ||
        stop.seq <= share.seq ||
        hash(JSON.stringify(command)) !== stop.digest
      )
        throw new Error("Invalid source stop receipt");
      share.stoppedAt = stop.seq;
      stops.delete(share.stopped);
    }
    prior.set(key, { id: share.id, end: stop?.seq });
    const selected = brief?.history ?? [];
    const rows = byAssignment.get(share.id) ?? [];
    if (
      !Array.isArray(selected) ||
      new Set(selected).size !== rows.length ||
      rows.some(
        (item) =>
          !item.authorized ||
          item.kind !== "context" ||
          !selected.includes(item.value) ||
          hash(item.entry) !== item.digest,
      )
    )
      throw new Error("Invalid shared treatment history");
  }
  if (stops.size) throw new Error("Unmatched source stop receipt");
  await verifyReviews(all, shares);
  return { assignments: shares.length, entries: linked.length };
}

// The assignment points to the first successful inspection. Each subsequent
// download has a separate receipt, including downloads after the reply.
async function verifyReviews(all, shares) {
  const inspections = new Map();
  const attestations = new Map();
  for (const share of shares) {
    const assignment = share.id;
    const digest = hash(
      JSON.stringify({ kind: "inspect", assignment, digest: share.source }),
    );
    inspections.set(digest, share);
    if (share.attested !== null) {
      if (!share.reply || attestations.has(share.attested))
        throw new Error("Invalid source attestation");
      attestations.set(share.attested, share);
    } else if (share.reply !== null)
      throw new Error("Missing source attestation");
  }
  const events =
    await all(`SELECT id,case_id,actor,kind,digest,rowid seq,recorded
 FROM care_events e WHERE kind IN ('inspect','attest') AND NOT EXISTS(
 SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified') ORDER BY rowid`);
  const seen = new Set();
  for (const event of events) {
    const inspect = event.kind === "inspect";
    const share = inspect
      ? inspections.get(event.digest)
      : attestations.get(event.id);
    // Event row order disambiguates decisions within a second. Credential
    // changes live in another table and permit only second-level comparisons.
    if (
      !share ||
      event.actor !== share.member ||
      event.case_id !== share.case_id ||
      event.seq <= share.seq ||
      event.seq >= (share.stoppedAt ?? Number.POSITIVE_INFINITY) ||
      event.seq >= (share.supersededAt ?? Number.POSITIVE_INFINITY) ||
      event.recorded < share.approvedAt ||
      event.recorded >= share.expires ||
      event.recorded > (share.revoked ?? Number.POSITIVE_INFINITY) ||
      event.recorded > (share.replaced ?? Number.POSITIVE_INFINITY)
    )
      throw new Error(
        inspect ? "Invalid source inspection" : "Invalid source attestation",
      );
    if (inspect) {
      if (!seen.has(share.id) && share.inspected !== event.id)
        throw new Error("Invalid first source inspection");
      seen.add(share.id);
    } else {
      const command = {
        kind: "attest",
        assignment: share.id,
        reviewed: true,
        reply: share.reply,
      };
      if (!seen.has(share.id) || hash(JSON.stringify(command)) !== event.digest)
        throw new Error("Invalid source attestation");
      attestations.delete(event.id);
    }
  }
  if (attestations.size) throw new Error("Missing source attestation receipt");
  if (shares.some((share) => share.inspected !== null && !seen.has(share.id)))
    throw new Error("Missing source inspection receipt");
}
