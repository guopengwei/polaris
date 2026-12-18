import { createHash } from "node:crypto";

// A reply may have committed before a stop, including in the same second.
// It must be invisible to that grant, and later replies must omit the grant.
export async function verifyCircleStops(all) {
  const rows = await all(`SELECT e.kind,e.digest,e.actor=c.patient authorized,
 s.post,s.grant_id,p.parent,p.id IS NOT NULL original,owner.actor=c.patient patientPost,
 owner.rowid<e.rowid ordered,
 EXISTS(SELECT 1 FROM circle_audience a WHERE a.post=s.post AND a.grant_id=s.grant_id) selected,
 EXISTS(SELECT 1 FROM visible_circle_readers r WHERE coalesce(r.parent,r.post)=s.post AND r.grant_id=s.grant_id) exposed,
 EXISTS(SELECT 1 FROM circle_updates child JOIN care_events receipt ON receipt.id=child.id
 JOIN circle_audience a ON a.post=child.id WHERE child.parent=s.post AND a.grant_id=s.grant_id AND receipt.rowid>e.rowid) later
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN circle_stops s ON s.id=e.id AND s.case_id=e.case_id
 LEFT JOIN circle_updates p ON p.id=s.post AND p.case_id=s.case_id
 LEFT JOIN care_events owner ON owner.id=p.id
 WHERE (e.kind='stopCircle' OR s.id IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')`);
  for (const row of rows) {
    const digest = createHash("sha256")
      .update(
        JSON.stringify({
          kind: "stopCircle",
          post: row.post,
          grant: row.grant_id,
          confirmed: true,
        }),
      )
      .digest("hex");
    if (
      row.kind !== "stopCircle" ||
      !row.authorized ||
      !row.patientPost ||
      !row.original ||
      row.parent !== null ||
      !row.selected ||
      !row.ordered ||
      row.exposed ||
      row.later ||
      row.digest !== digest
    )
      throw new Error("Invalid Circle withdrawal history");
  }
  return rows.length;
}

// Archive removes current readers. Reconstruct the patient's decisions
// from immutable event order, including a stop and re-share in one second.
export async function verifyKeepsakes(all) {
  const rows =
    await all(`SELECT e.id,e.case_id,e.kind,e.digest,e.actor=c.patient authorized,
    p.entry AS payload,a.entry,a.grant_id,a.stopped,g.scope,
    accepted.rowid<e.rowid AND (g.revoked IS NULL OR g.revoked>=e.recorded) AS granted,
    x.state='verified' erased
    FROM care_events e JOIN care_cases c ON c.id=e.case_id
    LEFT JOIN plan_entries p ON p.id=e.id AND p.case_id=e.case_id
    LEFT JOIN keepsake_audience a ON a.id=e.id AND a.case_id=e.case_id
    LEFT JOIN care_grants g ON g.id=a.grant_id AND g.case_id=a.case_id
    LEFT JOIN care_events accepted ON accepted.id=g.id AND accepted.kind='accept'
    LEFT JOIN case_erasure x ON x.case_id=e.case_id
    WHERE e.kind IN ('keepsake','shareMemory','stopMemory') OR a.id IS NOT NULL
      OR p.entry->>'kind'='keepsake'
    ORDER BY e.rowid`);
  const entries = new Map();
  const pending = new Map();
  const open = new Set();
  const counts = { entries: 0, shares: 0, stops: 0 };
  function check(valid) {
    if (!valid) throw new Error("Invalid keepsake history");
  }
  for (const row of rows) {
    const { kind, entry, grant_id: grant } = row;
    check(row.authorized);
    if (row.erased) {
      check(row.payload === null && entry === null);
      continue;
    }
    let input;
    if (kind === "keepsake") {
      check(entry === null && row.payload);
      const saved = JSON.parse(row.payload);
      check(
        saved &&
          Object.keys(saved).length === 3 &&
          saved.kind === kind &&
          saved.designated === true &&
          typeof saved.text === "string",
      );
      input = { kind, text: saved.text, designated: true };
      entries.set(row.id, row.case_id);
      counts.entries++;
    } else if (kind === "shareMemory") {
      const key = JSON.stringify([entry, grant]);
      check(
        !row.payload &&
          entries.get(entry) === row.case_id &&
          row.granted &&
          ["view", "coordinate", "manage"].includes(row.scope) &&
          !open.has(key),
      );
      open.add(key);
      if (row.stopped !== null) {
        check(!pending.has(row.stopped));
        pending.set(row.stopped, {
          share: row.id,
          grant,
          key,
          caseId: row.case_id,
        });
      }
      input = { kind, entry, grant, confirmed: true };
      counts.shares++;
    } else {
      const prior = pending.get(row.id);
      check(
        kind === "stopMemory" &&
          !row.payload &&
          entry === null &&
          prior?.caseId === row.case_id,
      );
      input = { kind, share: prior.share, grant: prior.grant, confirmed: true };
      pending.delete(row.id);
      open.delete(prior.key);
      counts.stops++;
    }
    check(
      createHash("sha256").update(JSON.stringify(input)).digest("hex") ===
        row.digest,
    );
  }
  check(pending.size === 0);
  return counts;
}
