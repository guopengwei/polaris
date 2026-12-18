import { createLogger } from "~/lib/observability/logger";
import {
  deliverVisitReminder,
  reconcileReceipts,
} from "~/lib/v2/delivery.server";
import {
  relayCircleRefreshes,
  relayRefreshes,
  relayTaskRefreshes,
  roomDelivery,
} from "~/lib/v2/live.server";
import {
  health,
  reconcileGuides,
  reconcileProcessing,
  repairStarts,
} from "~/lib/v2/repair.server";
import { dispatchIntent, repairCoverage } from "~/lib/v2/team.server";
import {
  type CareEnv,
  privateLaunch,
  validInstallation,
  type WebEnv,
} from "../web/env";
import { type MailEnv, sendStaffNotice, sendVisitMail } from "./mail";

const log = createLogger("care-space-ops");
// One initial delivery plus the three retries pinned by the v2 inventory.
const finalAttempt = 4;

type Relay = MailEnv & CareEnv & Pick<WebEnv, "CARE_CASE_ROOM">;
function relay(env: Relay, id?: string) {
  return relayRefreshes(env.DB, roomDelivery(env.CARE_CASE_ROOM), id);
}
async function receipt(env: Relay, id: string) {
  if (/^visit-[0-9a-f-]{36}$/.test(id)) {
    const reminder = id.slice(6);
    if (privateLaunch(env)) await sendVisitMail(env, reminder);
    else await deliverVisitReminder(env.DB, reminder);
    // Replayed messages can repair a lost receipt hint without sending
    // another reminder. Only the patient can receive the refresh.
    const intent = await env.DB.prepare(
      "SELECT i.id FROM room_intents i JOIN visit_reminders v ON i.case_id=v.case_id WHERE v.id=? AND v.state='sent'",
    )
      .bind(reminder)
      .first<string>("id");
    if (intent) await relay(env, intent);
    return;
  }
  if (/^room-[0-9a-f]{32}$/.test(id)) return relay(env, id);
  if (!/^[0-9a-f]{32}$/.test(id))
    return privateLaunch(env)
      ? sendStaffNotice(env, id)
      : dispatchIntent(env.DB, id);
  if (!(await env.R2.head(`probes/${id}.pdf`)))
    throw new Error("Missing fixture");
  await env.DB.prepare(
    "UPDATE runtime_probes SET delivered=unixepoch() WHERE id=? AND rendered IS NOT NULL AND delivered IS NULL",
  )
    .bind(id)
    .run();
}
export default {
  async queue(messages, env) {
    if (!(await validInstallation(env)))
      throw new Error("Care Space unavailable");
    for (const message of messages.messages) {
      try {
        await receipt(env, message.body.outboxId);
        message.ack();
      } catch {
        message.retry();
        if (message.attempts >= finalAttempt)
          log.critical(
            "Queue retry limit reached. Check the dead-letter queue.",
            { attempt: message.attempts },
          );
      }
    }
  },
  async scheduled(_, env) {
    if (!(await validInstallation(env))) return;
    // A failed relay or Workflow start must not strand unrelated due work.
    let failures = 0;
    async function attempt(task: string, work: () => Promise<unknown>) {
      try {
        await work();
      } catch {
        failures++;
        log.error("Scheduled repair failed", { task });
      }
    }
    await attempt("coverage", () => repairCoverage(env.DB));
    await attempt("receipts", () => reconcileReceipts(env.DB));
    await attempt("reminders", async () => {
      const due = await env.DB.prepare(
        "SELECT id FROM visit_reminders WHERE state='pending' AND due<=unixepoch() AND NOT EXISTS(SELECT 1 FROM visit_mail_attempts WHERE reminder=visit_reminders.id) ORDER BY due,id LIMIT 10",
      ).all<{ id: string }>();
      for (const row of due.results)
        await attempt("reminder", () =>
          privateLaunch(env)
            ? sendVisitMail(env, row.id)
            : deliverVisitReminder(env.DB, row.id),
        );
    });
    await attempt("guide reservations", () => reconcileGuides(env.DB));
    await attempt("processing deadlines", () => reconcileProcessing(env.DB));
    await attempt("rooms", async () => {
      if (await relay(env)) throw new Error("Delayed room hints");
    });
    await attempt("task rooms", async () => {
      if (await relayTaskRefreshes(env.DB, roomDelivery(env.CARE_CASE_ROOM)))
        throw new Error("Delayed task hints");
    });
    await attempt("circle rooms", async () => {
      if (await relayCircleRefreshes(env.DB, roomDelivery(env.CARE_CASE_ROOM)))
        throw new Error("Delayed discussion hints");
    });
    await attempt("starts", () => repairStarts(env));
    await attempt("notifications", async () => {
      const due = await env.DB.prepare(
        "SELECT id FROM notification_intents WHERE state='pending' AND due<=unixepoch() ORDER BY due,id LIMIT 10",
      ).all<{ id: string }>();
      for (const item of due.results)
        await attempt("delivery", () => receipt(env, item.id));
    });
    await attempt("probes", async () => {
      const pending = await env.DB.prepare(
        "SELECT id FROM runtime_probes WHERE rendered IS NOT NULL AND delivered IS NULL ORDER BY rendered,id LIMIT 10",
      ).all<{ id: string }>();
      for (const row of pending.results)
        await attempt("probe", () => receipt(env, row.id));
    });
    await attempt("health", async () => {
      const counts = await health(env.DB);
      log.info("Care Space health", { counts });
      if (Number(counts?.unknownSends) > 0)
        log.error("Unconfirmed deliveries need reconciliation");
      if (Number(counts?.exhaustedSends) > 0)
        log.critical(
          "Nurse alert retry limit reached. Review delivery failures.",
        );
      if (Number(counts?.unsettled) > 0)
        log.critical("Guide ledger requires reconciliation");
    });
    if (failures) throw new Error("Scheduled repair incomplete");
  },
} satisfies ExportedHandler<
  Relay &
    Pick<WebEnv, "ANALYSIS_WORKFLOW" | "DOCUMENT_WORKFLOW" | "RENDER_WORKFLOW">,
  { outboxId: string }
>;
