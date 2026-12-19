import { dispatchIntent } from "~/lib/v2/team.server";
import type { SendEmailBinding } from "../shared/bindings";
import { sendEmailMessage } from "../shared/email";

export type MailEnv = { DB: D1Database; EMAIL?: SendEmailBinding };
async function send(env: MailEnv, to: string) {
  if (!to || /\.(invalid|test|example|localhost)$/iu.test(to))
    throw Error("No delivery address");
  return sendEmailMessage(env, {
    to,
    // i18n-scan-ignore-next-line -- same generic subject for staff and patient notices
    subject: "Polaris · Reminder",
    // i18n-scan-ignore-next-line -- fixed inbox link, no recipient locale or case details
    text: "Open your private inbox to check for updates. https://neopolaris.dpath.ai/inbox",
  });
}
export function sendStaffNotice(env: MailEnv, id: string) {
  return dispatchIntent(env.DB, id, async (key) => {
    const address = await env.DB.prepare(
      "SELECT c.address FROM eligible_delivery e JOIN delivery_targets t ON e.id=t.id JOIN delivery_choices c ON c.id=t.choice WHERE e.id=?",
    )
      .bind(key)
      .first<string>("address");
    return address ? send(env, address) : null;
  });
}
const eligible = `SELECT d.address FROM visit_reminders r JOIN upcoming_visits v ON v.id=r.visit AND v.case_id=r.case_id JOIN active_delivery a ON a.actor=v.patient AND a.id=r.choice JOIN delivery_choices d ON d.id=a.id WHERE r.id=? AND r.state='pending' AND r.due<=unixepoch() AND v.instant-172800<=unixepoch()`;
export async function sendVisitMail(env: MailEnv, id: string) {
  const db = env.DB;
  const claim = await db
    .prepare(
      `INSERT INTO visit_mail_attempts(reminder,started) SELECT ?,unixepoch() WHERE EXISTS(${eligible}) ON CONFLICT DO NOTHING RETURNING reminder`,
    )
    .bind(id, id)
    .first();
  if (!claim) {
    await db
      .prepare(
        `UPDATE visit_reminders SET state='suppressed' WHERE id=? AND state='pending' AND due<=unixepoch() AND NOT EXISTS(${eligible})`,
      )
      .bind(id, id)
      .run();
    return;
  }
  const address = await db.prepare(eligible).bind(id).first<string>("address");
  if (!address) return;
  // Never resubmit an uncertain provider result on cron or queue redelivery.
  const receipt = await send(env, address);
  await db
    .prepare(
      "UPDATE visit_reminders SET state='sent',receipt=?,delivered=unixepoch() WHERE id=? AND state='pending'",
    )
    .bind(receipt, id)
    .run();
}
