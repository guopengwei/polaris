import { createHash } from "node:crypto";

// Restoring an assignment must not depend on today's roster. A nurse can
// legitimately have lost access since accepting the item. Check the original
// invitation and approval, and report pre-upgrade gaps separately.
export async function verifyEscalations(all) {
  const [counts] = await all(`SELECT
    count(*) FILTER (WHERE origin='legacy') legacy,
    count(*) FILTER (WHERE origin='migrated') migrated,
    count(*) FILTER (WHERE origin='captured') captured
    FROM escalation_history`);
  const invalid = await all(`SELECT 1 FROM escalation_history h
    JOIN care_escalations e ON e.id=h.item
    JOIN care_cases c ON c.id=e.case_id
    LEFT JOIN safety_receipts r ON r.id=e.id AND r.case_id=e.case_id
    LEFT JOIN escalation_history p ON p.item=h.item AND p.revision=h.revision-1
    LEFT JOIN care_grants g ON g.id=h.owner AND g.case_id=e.case_id
    LEFT JOIN care_invitations i ON i.id=g.invitation AND i.case_id=g.case_id
    LEFT JOIN credential_reviews cr ON cr.id=h.credential AND cr.subject=g.member
    LEFT JOIN care_transfers t ON t.item=h.item AND t.case_id=e.case_id
    LEFT JOIN care_events ev ON ev.id=h.transfer_event AND ev.case_id=e.case_id
    LEFT JOIN backup_requests b ON b.item=h.item AND b.revision=h.revision-1 AND b.accepted IS NOT NULL
    WHERE h.origin NOT IN ('legacy','migrated','captured')
    OR (h.revision>1 AND p.item IS NULL)
    OR h.state NOT IN ('open','overdue','backup','acknowledged','resolved')
    OR (h.state='open')<>(h.revision=1)
    OR (p.state='resolved' OR (h.state='resolved' AND p.state IS NOT 'acknowledged'))
    OR (h.origin='legacy' AND (h.owner IS NOT NULL OR h.credential IS NOT NULL
      OR h.due IS NOT NULL OR h.rule_version IS NOT NULL OR h.coverage IS NOT NULL
      OR h.revision=e.revision OR (p.origin IS NOT NULL AND p.origin<>'legacy')))
    OR (h.origin='migrated' AND p.origin IS NOT NULL AND p.origin<>'legacy')
    OR (h.origin='captured' AND p.origin='legacy')
    OR (h.origin<>'captured' AND h.transfer_event IS NOT NULL)
    OR (h.origin<>'legacy' AND (
      i.scope IS NOT 'nurse' OR cr.approved IS NOT 1 OR cr.scope IS NOT 'nurse'
      OR h.rule_version IS NULL OR h.rule_version IS NOT r.version
      OR h.coverage IS NOT e.coverage OR h.due IS NOT e.due
      OR (h.revision=e.revision AND (e.owner<>h.owner OR e.credential<>h.credential))
      OR (h.state IN ('acknowledged','resolved') AND h.actor IS NOT g.member)
      OR (h.state IN ('overdue','backup') AND h.actor IS NOT NULL AND h.actor<>c.patient)
    ))
    OR (h.origin='captured' AND (
      CASE
        WHEN p.state='acknowledged' AND h.state='acknowledged' THEN
          h.transfer_event IS NULL OR ev.actor IS NOT h.actor OR
          CASE WHEN h.owner=p.owner THEN
            ev.kind IS NOT 'handoff' OR t.offer IS NOT ev.id OR h.credential<>p.credential
          ELSE ev.kind IS NOT 'takeover' OR t.accepted IS NOT ev.id OR t.recipient IS NOT h.owner
            OR t.credential IS NOT h.credential OR t.offer IS NULL
            OR (p.origin='captured' AND p.transfer_event IS NOT t.offer) END
        WHEN b.id IS NOT NULL THEN
          h.transfer_event IS NOT NULL OR h.state<>'acknowledged' OR b.grant_id<>h.owner
          OR b.credential<>h.credential OR b.previous_owner<>p.owner OR b.previous_credential<>p.credential
        ELSE h.transfer_event IS NOT NULL OR (p.item IS NOT NULL AND
          (h.owner<>p.owner OR h.credential<>p.credential OR (p.state='backup' AND h.state<>'backup')))
      END
    )) LIMIT 1`);
  if (invalid.length) throw new Error("Invalid escalation ownership history");
  await verifyReplies(all);
  await verifyTransfers(all);
  return counts;
}

// Every patient-facing reply must have one matching submission. A grant
// withdrawal does not erase a historical response. Verified erasure does.
async function verifyReplies(all) {
  const submissions =
    await all(`SELECT e.case_id,e.actor,e.recorded,e.digest FROM care_events e
 WHERE e.kind='respond' AND NOT EXISTS(
 SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')`);
  const pending = new Map(submissions.map((row) => [row.digest, row]));
  if (pending.size !== submissions.length)
    throw new Error("Duplicate escalation reply");
  const rows =
    await all(`SELECT e.id,e.case_id,e.reply,e.state,e.revision,e.changed_by,h.actor,h.recorded
 FROM care_escalations e LEFT JOIN escalation_history h ON h.item=e.id AND h.revision=e.revision AND h.state='resolved'
 WHERE e.state='resolved' OR e.reply IS NOT NULL`);
  for (const row of rows) {
    const input = {
      kind: "respond",
      item: row.id,
      revision: row.revision - 1,
      text: row.reply,
    };
    const digest = createHash("sha256")
      .update(JSON.stringify(input))
      .digest("hex");
    const receipt = pending.get(digest);
    if (
      !row.reply ||
      row.state !== "resolved" ||
      !receipt ||
      receipt.case_id !== row.case_id ||
      receipt.actor !== row.actor ||
      receipt.recorded !== row.recorded ||
      row.changed_by !== row.actor
    )
      throw new Error("Invalid escalation reply");
    pending.delete(digest);
  }
  if (pending.size) throw new Error("Missing escalation reply");
}

// Compare the reviewed SBAR with its request digest, including on upgrades
// where the original sender grant can no longer be reconstructed.
async function verifyTransfers(all) {
  const orphan = await all(`SELECT 1 FROM care_events e
    WHERE e.kind IN ('handoff','takeover')
    AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')
    AND NOT EXISTS(SELECT 1 FROM care_transfers t WHERE t.case_id=e.case_id
      AND e.id=CASE e.kind WHEN 'handoff' THEN t.offer ELSE t.accepted END) LIMIT 1`);
  const transfers =
    await all(`SELECT t.item,t.recipient,t.offer,t.handoff,t.accepted,
    g.member receiver, cr.approved, cr.scope,
    o.recorded offeredAt,h.recorded sentAt,a.recorded acceptedAt,k.recorded receivedAt,
    o.digest offeredDigest, o.actor sender, a.digest acceptedDigest, a.actor recipientActor,
    h.state offeredState,h.actor offeredBy,h.revision offeredRevision,
    k.state acceptedState,k.actor acceptedBy
    FROM care_transfers t
    JOIN care_escalations e ON e.id=t.item
    LEFT JOIN care_grants g ON g.id=t.recipient AND g.case_id=t.case_id AND t.case_id=e.case_id
    LEFT JOIN credential_reviews cr ON cr.id=t.credential AND cr.subject=g.member
    LEFT JOIN care_events o ON o.id=t.offer AND o.kind='handoff' AND o.case_id=t.case_id
    LEFT JOIN care_events a ON a.id=t.accepted AND a.kind='takeover' AND a.case_id=t.case_id
    LEFT JOIN escalation_history h ON h.item=t.item AND h.revision=1+CASE WHEN json_valid(t.handoff) THEN t.handoff->>'revision' END
    LEFT JOIN escalation_history k ON k.item=t.item AND k.revision=h.revision+1`);
  const digest = (value) => createHash("sha256").update(value).digest("hex");
  function valid(row) {
    if (row.approved !== 1 || row.scope !== "nurse") return false;
    if (!row.offer) return row.handoff === null && row.accepted === null;
    if (!row.handoff || digest(row.handoff) !== row.offeredDigest) return false;
    const reviewed = JSON.parse(row.handoff);
    if (
      reviewed?.kind !== "handoff" ||
      !Number.isSafeInteger(reviewed.revision) ||
      reviewed.revision < 1 ||
      ![
        reviewed.situation,
        reviewed.background,
        reviewed.assessment,
        reviewed.recommendation,
      ].every(
        (text) =>
          typeof text === "string" &&
          text.length > 0 &&
          text.length <= 2000 &&
          text.trim() === text,
      ) ||
      row.offeredAt !== row.sentAt ||
      reviewed.item !== row.item ||
      reviewed.backup !== row.recipient ||
      reviewed.reviewed !== true ||
      row.offeredState !== "acknowledged" ||
      row.offeredBy !== row.sender
    )
      return false;
    if (!row.accepted) return true;
    return (
      row.acceptedState === "acknowledged" &&
      row.acceptedAt === row.receivedAt &&
      row.acceptedBy === row.receiver &&
      row.recipientActor === row.receiver &&
      row.acceptedDigest ===
        digest(
          JSON.stringify({
            kind: "takeover",
            item: row.item,
            revision: row.offeredRevision,
          }),
        )
    );
  }
  if (orphan.length || !transfers.every(valid))
    throw new Error("Invalid escalation transfer receipt");
}
