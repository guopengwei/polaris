import { createHash } from "node:crypto";
import { checkInConsent, draftReply } from "../../app/lib/v2/drafts.ts";

function digest(input) {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

// Compare the separate Circle copy with the reviewed request. Old grants
// remain part of this audit even when the recipients can no longer read.
export async function verifyCompanion(all) {
  const counts = { consents: 0, saved: 0, cleared: 0, shared: 0 };
  const check = (ok) => {
    if (!ok) throw new Error("Invalid companion history");
  };
  const rows =
    await all(`SELECT e.id,e.case_id,e.kind,e.digest,e.actor=c.patient authorized,
  t.revision,t.language,t.text,t.reply,p.body,p.parent,
  (SELECT json_group_array(a.grant_id) FROM circle_audience a WHERE a.post=e.id AND a.case_id=e.case_id) audience,
  EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified') erased
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN companion_turns t ON t.id=e.id AND t.case_id=e.case_id
 LEFT JOIN circle_updates p ON p.id=e.id AND p.case_id=e.case_id
 WHERE e.kind IN ('dictation','saveTurn','clearThread','shareDraft') OR t.id IS NOT NULL
 ORDER BY e.rowid`);
  for (const history of Map.groupBy(rows, (row) => row.case_id).values()) {
    let after = null;
    let revision = 0;
    const cleared = history.findLastIndex((row) => row.kind === "clearThread");
    for (const [index, row] of history.entries()) {
      check(row.authorized);
      const matches = (input) =>
        check(
          createHash("sha256").update(JSON.stringify(input)).digest("hex") ===
            row.digest,
        );
      const recipients = JSON.parse(row.audience).sort();
      if (row.kind !== "shareDraft" || row.erased)
        check(row.body === null && !recipients.length);
      if (row.erased) {
        check(row.revision === null);
        continue;
      }
      if (row.kind === "dictation") {
        check(row.revision === null);
        if (row.digest !== digest(checkInConsent))
          matches({
            kind: "dictation",
            consent: true,
            policy: "device-only-v1",
          });
        counts.consents++;
        continue;
      }
      if (row.kind === "shareDraft") {
        check(
          row.revision === null &&
            row.parent === null &&
            row.body &&
            recipients.length > 0 &&
            recipients.length <= 12,
        );
        matches({
          kind: "shareDraft",
          reviewed: true,
          confirmed: true,
          text: row.body,
          recipients,
        });
        counts.shared++;
        continue;
      }
      check(row.kind === "clearThread" || row.kind === "saveTurn");
      revision++;
      // A clear removes earlier bodies. Check their absence and never try
      // to reconstruct the discarded text from its request digest.
      if (index < cleared) check(row.revision === null);
      else check(row.revision === revision);
      if (row.kind === "clearThread") {
        check(
          after &&
            row.text === null &&
            row.reply === null &&
            row.language === null,
        );
        matches({ kind: "clearThread", after, confirmed: true });
        counts.cleared++;
      } else if (index > cleared) {
        check(row.text && row.language);
        matches({
          kind: "saveTurn",
          after,
          language: row.language,
          reviewed: true,
          text: row.text,
        });
        const reply = draftReply(row.text, row.language);
        check(!reply.urgent && row.reply === reply.text);
        counts.saved++;
      }
      after = row.id;
    }
  }
  await verifyCheckInReviews(all, check);
  return counts;
}

// Rebuild the reviewed command using only the final saved words. The
// original nurse pair must survive a later transfer or loss of coverage.
async function verifyCheckInReviews(all, check) {
  const rows =
    await all(`SELECT e.kind,e.digest,e.request_key,n.body,n.critical,
   h.origin,h.owner,h.credential,t.recipient,t.credential backupCredential,v.digest permission
   FROM symptom_checkins n JOIN care_events e ON e.id=n.id AND e.case_id=n.case_id
   LEFT JOIN escalation_history h ON h.item=n.id AND h.revision=1
   LEFT JOIN care_transfers t ON t.item=n.id AND t.case_id=n.case_id
   LEFT JOIN care_events v ON v.id=e.request_key AND v.actor=e.actor AND v.case_id=e.case_id
   AND v.kind='dictation' AND v.rowid<e.rowid AND NOT EXISTS(
     SELECT 1 FROM care_events a WHERE a.case_id=n.case_id AND a.kind='archive' AND a.rowid BETWEEN v.rowid AND e.rowid)`);
  for (const row of rows) {
    // Legacy team assignments may have lost their original owner's identity.
    if (row.kind === "team_report" && row.origin !== "captured") {
      check(!row.permission);
      continue;
    }
    const entry = {
      kind: "checkin",
      text: row.body,
      critical: !!row.critical,
      ...(row.owner && { team: row.owner, teamCredential: row.credential }),
      ...(row.recipient && {
        backup: row.recipient,
        backupCredential: row.backupCredential,
      }),
    };
    if (digest(entry) === row.digest) continue;
    // Earlier typed check-ins predate the credential fields.
    if (
      row.owner &&
      digest({
        kind: entry.kind,
        text: entry.text,
        critical: entry.critical,
        team: row.owner,
        ...(row.recipient && { backup: row.recipient }),
      }) === row.digest
    )
      continue;
    check(
      row.permission === digest(checkInConsent) &&
        digest({
          ...entry,
          voice: { consent: row.request_key, reviewed: true },
        }) === row.digest,
    );
  }
}
