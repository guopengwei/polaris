// Reconstruct the historical target, claims and acceptance independently of
// current membership. Never print an address, case, claim or receipt.
export async function verifyDelivery(all) {
  const rows =
    await all(`SELECT n.id,n.due,n.state,n.receipt,t.choice,t.revision,d.enabled,d.actor=g.member member,
   g.case_id=e.case_id same_case,h.origin,t.grant_id=h.owner assigned,
   a.id claim,a.transport,a.started,a.expires,a.ordinal,
   f.recorded accepted,f.receipt proof,f.attempt
 FROM notification_intents n JOIN care_escalations e ON e.id=n.id
 LEFT JOIN delivery_targets t ON t.id=n.id LEFT JOIN delivery_choices d ON d.id=t.choice
 LEFT JOIN care_grants g ON g.id=t.grant_id
 LEFT JOIN escalation_history h ON h.item=n.id AND h.revision=1
 LEFT JOIN delivery_attempts a ON a.intent=n.id LEFT JOIN fixture_receipts f ON f.id=n.id
 ORDER BY n.id,a.ordinal`);
  const counts = {
    intents: 0,
    attempts: 0,
    accepted: 0,
    legacy: 0,
    exhausted: 0,
  };
  const check = (ok) => {
    if (!ok) throw Error("Invalid notice delivery history");
  };
  for (const history of Map.groupBy(rows, (r) => r.id).values()) {
    counts.intents++;
    const last = history.at(-1);
    check(
      ["pending", "sending", "sent", "suppressed", "exhausted"].includes(
        last.state,
      ),
    );
    check((last.state === "sent") === (last.receipt !== null));
    if (!last.choice) {
      check(last.state === "suppressed" && !last.claim && !last.proof);
      continue;
    }
    check(
      last.revision === 1 &&
        last.member &&
        last.same_case &&
        last.enabled === 1 &&
        (last.origin === "legacy" || last.assigned),
    );
    if (last.claim) {
      counts.attempts += history.length;
      check(history.length <= 4);
      for (const [i, row] of history.entries()) {
        check(
          row.ordinal === i + 1 &&
            row.started >= row.due &&
            row.expires === row.started + 60,
        );
        check(["fixture", "opaque"].includes(row.transport));
        if (i)
          check(
            history[i - 1].transport === "fixture" &&
              history[i - 1].expires <= row.started,
          );
      }
      if (last.state === "pending")
        check(last.ordinal < 4 && last.transport === "fixture");
    } else if (last.state === "sending" || last.state === "sent")
      counts.legacy++;
    if (last.state === "exhausted") {
      check(last.ordinal === 4 && last.transport === "fixture");
      counts.exhausted++;
    }
    if (last.proof !== null) {
      check(
        ["sending", "sent"].includes(last.state) && last.accepted >= last.due,
      );
      check(last.attempt === last.claim);
      if (last.claim)
        check(
          last.transport === "fixture" &&
            last.started <= last.accepted &&
            last.accepted < last.expires,
        );
      if (last.state === "sent") check(last.receipt === last.proof);
      counts.accepted++;
    } else if (last.state === "sent") check(last.transport === "opaque");
  }
  return counts;
}
