import { type Actor, CareError } from "./care.server";

export async function deliveryEnabled(db: D1Database, actor: Actor) {
  return !!(await db
    .prepare(`SELECT 1 FROM active_delivery a JOIN session s ON s.userId=a.actor
 WHERE s.id=? AND s.userId=? AND s.expiresAt>unixepoch()`)
    .bind(actor.session, actor.id)
    .first());
}

export async function chooseDelivery(
  db: D1Database,
  actor: Actor,
  enabled: boolean,
) {
  const row = await db
    .prepare(`INSERT INTO delivery_choices(id,actor,address,enabled,recorded)
 SELECT ?,u.id,u.email,?,unixepoch() FROM user u JOIN session s ON u.id=s.userId
 WHERE s.id=? AND u.id=? AND u.emailVerified=1 AND s.expiresAt>unixepoch() RETURNING id`)
    .bind(crypto.randomUUID(), Number(enabled), actor.session, actor.id)
    .first();
  if (!row) throw new CareError(403);
}

// A claim and the pending-to-sending transition are one D1 statement.
// Only the local fixture can prove non-acceptance after a lease expires.
export async function claimNotice(
  db: D1Database,
  id: string,
  transport: "fixture" | "opaque",
) {
  const attempt = await db
    .prepare(`INSERT INTO delivery_attempts(id,intent,ordinal,transport,started,expires)
 SELECT ?,i.id,coalesce(a.ordinal,0)+1,?,unixepoch(),unixepoch()+60
 FROM notification_intents i JOIN eligible_delivery d ON d.id=i.id
 LEFT JOIN latest_delivery_attempt a ON a.intent=i.id
 WHERE i.id=? AND i.state='pending' RETURNING id`)
    .bind(crypto.randomUUID(), transport, id)
    .first<string>("id");
  if (!attempt)
    await db
      .prepare(`UPDATE notification_intents SET state='suppressed'
 WHERE id=? AND state='pending' AND due<=unixepoch()
 AND NOT EXISTS(SELECT 1 FROM eligible_delivery WHERE id=notification_intents.id)`)
      .bind(id)
      .run();
  return attempt;
}

// The occurrence is stable across attempts. A late caller cannot accept,
// suppress or read a receipt for a replacement attempt.
export async function acceptFixtureNotice(
  db: D1Database,
  id: string,
  attempt: string,
) {
  const receipt = await db
    .prepare(`INSERT INTO fixture_receipts(id,attempt,receipt,recorded)
 SELECT intent,attempt,?,unixepoch() FROM open_fixture_delivery WHERE intent=? AND attempt=?
 RETURNING receipt`)
    .bind(crypto.randomUUID(), id, attempt)
    .first<string>("receipt");
  if (receipt) return receipt;
  const previous = await db
    .prepare("SELECT receipt FROM fixture_receipts WHERE id=? AND attempt=?")
    .bind(id, attempt)
    .first<string>("receipt");
  if (previous) return previous;
  await db
    .prepare(`UPDATE notification_intents SET state='suppressed'
 WHERE id=? AND state='sending'
 AND EXISTS(SELECT 1 FROM latest_delivery_attempt WHERE intent=notification_intents.id AND id=? AND transport='fixture')
 AND NOT EXISTS(SELECT 1 FROM fixture_receipts WHERE id=notification_intents.id)
 AND NOT EXISTS(SELECT 1 FROM eligible_delivery WHERE id=notification_intents.id)`)
    .bind(id, attempt)
    .run();
  return null;
}

export async function reconcileReceipts(db: D1Database) {
  await db
    .prepare(`UPDATE notification_intents SET state='sent',receipt=(SELECT receipt FROM fixture_receipts WHERE id=notification_intents.id)
 WHERE id IN (SELECT i.id FROM notification_intents i JOIN fixture_receipts r ON r.id=i.id WHERE i.state='sending' ORDER BY i.due,i.id LIMIT 25)`)
    .run();
  // A missing receipt alone is never evidence of failure. The same D1
  // clock and current attempt also fence acceptance at the sink.
  await db
    .prepare(`UPDATE notification_intents AS i SET state=
 CASE WHEN NOT EXISTS(SELECT 1 FROM eligible_delivery WHERE id=i.id) THEN 'suppressed'
 WHEN (SELECT ordinal FROM latest_delivery_attempt WHERE intent=i.id)=4 THEN 'exhausted'
 ELSE 'pending' END
 WHERE i.state='sending' AND i.id IN (
 SELECT a.intent FROM latest_delivery_attempt a JOIN notification_intents n ON n.id=a.intent
 WHERE a.transport='fixture' AND a.expires<=unixepoch() AND n.state='sending'
 AND NOT EXISTS(SELECT 1 FROM fixture_receipts f WHERE f.id=a.intent)
 ORDER BY a.expires,a.intent LIMIT 25)`)
    .run();
}

// The local sink and the claim are one guarded write. There is no
// external transport or "accepted by provider" assumption in this path.
export async function deliverVisitReminder(db: D1Database, id: string) {
  await db
    .prepare(`UPDATE visit_reminders SET state='sent',receipt=?,delivered=unixepoch()
 WHERE state='pending' AND id=? AND due<=unixepoch() AND EXISTS(
 SELECT 1 FROM upcoming_visits v JOIN active_delivery d ON d.actor=v.patient
 WHERE v.id=visit_reminders.visit AND v.case_id=visit_reminders.case_id AND d.id=visit_reminders.choice
 AND v.instant-172800<=unixepoch())`)
    .bind(crypto.randomUUID(), id)
    .run();
  // Stale or late work cannot be retried after a schedule change.
  await db
    .prepare(`UPDATE visit_reminders SET state='suppressed' WHERE state='pending' AND id=? AND due<=unixepoch()
 AND NOT EXISTS(SELECT 1 FROM upcoming_visits v JOIN active_delivery d ON d.actor=v.patient
 WHERE v.id=visit_reminders.visit AND v.case_id=visit_reminders.case_id AND d.id=visit_reminders.choice)`)
    .bind(id)
    .run();
}

export async function hasMailbox(db: D1Database, id: string) {
  const address = await db
    .prepare("SELECT email FROM user WHERE id=? AND emailVerified=1")
    .bind(id)
    .first<string>("email");
  return !!address && !/\.(invalid|test|example|localhost)$/iu.test(address);
}
