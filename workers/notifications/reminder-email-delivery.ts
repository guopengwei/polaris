import { getWorkerDb } from "@workers/shared/database";
import { sendEmailMessage } from "@workers/shared/email";
import type { ReminderQueueMessage } from "@workers/shared/queues";
import { and, count, eq, gte, isNull } from "drizzle-orm";
import {
  biomarkerResults,
  documents,
  emailNotifications,
  reminderDeliveries,
  todo,
} from "~/lib/database/schema";
import { processEmailNotifications } from "~/lib/jobs/process-email-notifications.server";
import { managedPatientRoutes, patientRoutes } from "~/lib/routes";
import { resolveNotificationRecipientUser } from "~/lib/services/email-notifications.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import type { NotificationWorkerEnv } from "./index";

/** The outbox owns delivery; reminder history is a projection of its receipt. */
export async function processReminderEmail(
  env: NotificationWorkerEnv,
  message: ReminderQueueMessage,
) {
  const db = getWorkerDb(env);
  const delivery = await db.query.reminderDeliveries.findFirst({
    where: and(
      eq(reminderDeliveries.id, message.deliveryId),
      eq(reminderDeliveries.patientId, message.patientId),
    ),
  });
  if (!delivery || delivery.status === "sent" || delivery.status === "canceled")
    return;
  if (delivery.channel !== "email") {
    await db
      .update(reminderDeliveries)
      .set({
        status: "failed",
        error: "unsupported_channel",
        updatedAt: new Date(),
      })
      .where(eq(reminderDeliveries.id, delivery.id));
    return;
  }
  const recipient = await resolveNotificationRecipientUser(message.patientId);
  if (!recipient) throw new Error("Reminder recipient unavailable");
  const id = `reminder-email:${delivery.id}`;
  const existing = await db.query.emailNotifications.findFirst({
    where: eq(emailNotifications.id, id),
  });
  if (!existing) {
    const days =
      message.cadence === "monthly" ? 31 : message.cadence === "weekly" ? 7 : 1;
    const since = new Date((message.scheduledFor - days * 86400) * 1000);
    const [documentCounts, labCounts, taskCounts] = await Promise.all([
      db
        .select({ value: count() })
        .from(documents)
        .where(
          and(
            eq(documents.patientId, message.patientId),
            gte(documents.uploadedAt, since),
          ),
        ),
      db
        .select({ value: count() })
        .from(biomarkerResults)
        .where(
          and(
            eq(biomarkerResults.patientId, message.patientId),
            gte(biomarkerResults.createdAt, since),
          ),
        ),
      db
        .select({ value: count() })
        .from(todo)
        .where(
          and(
            eq(todo.patientId, message.patientId),
            eq(todo.completed, false),
            isNull(todo.deletedAt),
          ),
        ),
    ]);
    await db
      .insert(emailNotifications)
      .values({
        id,
        idempotencyKey: id,
        recipientUserId: recipient.userId,
        to: recipient.email,
        subject: "",
        template: "care_reminder",
        status: "pending",
        createdAt: new Date(),
        data: JSON.stringify({
          patientId: message.patientId,
          deliveryId: delivery.id,
          language: await getUserLanguage(recipient.userId),
          cadence: message.cadence,
          documents: documentCounts[0]?.value ?? 0,
          labs: labCounts[0]?.value ?? 0,
          tasks: taskCounts[0]?.value ?? 0,
          dashboardUrl: `${env.APP_BASE_URL ?? "https://polaris.dpath.ai"}${recipient.isProxyTarget ? managedPatientRoutes.workspace(message.patientId) : patientRoutes.home()}`,
        }),
      })
      .onConflictDoNothing();
  }
  await processEmailNotifications(env, {
    database: db,
    notificationId: id,
    send: async (message) => {
      const messageId = await sendEmailMessage(env, message);
      return { success: true, messageId };
    },
  });
  await reconcileReminderEmailReceipts(env);
  const outbox = await db.query.emailNotifications.findFirst({
    where: eq(emailNotifications.id, id),
  });
  if (
    outbox?.status !== "sent" &&
    outbox?.status !== "failed" &&
    outbox?.status !== "cancelled"
  )
    throw new Error("Reminder email pending delivery");
}

export async function reconcileReminderEmailReceipts(
  env: NotificationWorkerEnv,
) {
  // Match a durable occurrence ID, never a recipient address or queue attempt.
  await env.DB.prepare(`UPDATE reminder_deliveries SET
    status = (SELECT CASE WHEN e.status='cancelled' THEN 'canceled' ELSE e.status END FROM email_notifications e WHERE e.id = 'reminder-email:' || reminder_deliveries.id),
    sent_at = (SELECT e.sent_at FROM email_notifications e WHERE e.id = 'reminder-email:' || reminder_deliveries.id),
    error = (SELECT e.last_error FROM email_notifications e WHERE e.id = 'reminder-email:' || reminder_deliveries.id),
    dispatch_lease_expires_at = NULL, updated_at = unixepoch()
    WHERE status IN ('pending', 'queued') AND EXISTS (SELECT 1 FROM email_notifications e
      WHERE e.id = 'reminder-email:' || reminder_deliveries.id
        AND (e.status IN ('failed','cancelled') OR (e.status = 'sent' AND e.provider_message_id IS NOT NULL)))`).run();
}
