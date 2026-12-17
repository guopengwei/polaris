import { getWorkerDb } from "@workers/shared/database";
import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import { emailNotifications } from "~/lib/database/schema";
import { processEmailNotifications } from "~/lib/jobs/process-email-notifications.server";
import type { NotificationWorkerEnv } from "./index";

export type UrgentTodoDeliveryMessage = {
  type: "urgent_todo_email";
  notificationId: string;
};

const urgentTemplate = eq(emailNotifications.template, "todo_due_urgent");
const dueAt = sql`CASE WHEN json_valid(${emailNotifications.data})
  THEN json_extract(${emailNotifications.data},'$.dueAt') END`;

export function isUrgentTodoDelivery(
  body: unknown,
): body is UrgentTodoDeliveryMessage {
  return (
    typeof body === "object" &&
    body !== null &&
    "type" in body &&
    body.type === "urgent_todo_email" &&
    "notificationId" in body &&
    typeof body.notificationId === "string" &&
    /^[0-9a-f]{32}$/.test(body.notificationId)
  );
}

/** Fan out only receipt IDs. If the send or acknowledgement is lost the
 * pending row remains visible, and the exact delivery uses the email CAS. */
export async function dispatchUrgentTodoEmails(env: NotificationWorkerEnv) {
  const queue = env.NOTIFICATION_QUEUE;
  if (!queue) return;
  const db = getWorkerDb(env);
  const now = new Date();
  const ready = await db
    .select({ id: emailNotifications.id })
    .from(emailNotifications)
    .where(
      and(
        urgentTemplate,
        or(
          eq(emailNotifications.status, "pending"),
          and(
            eq(emailNotifications.status, "processing"),
            lte(emailNotifications.leaseExpiresAt, now),
          ),
        ),
        or(
          isNull(emailNotifications.scheduledAt),
          lte(emailNotifications.scheduledAt, now),
        ),
        sql`${dueAt}>${Math.floor(now.getTime() / 1000)}`,
      ),
    )
    .orderBy(dueAt, emailNotifications.id)
    .limit(200);
  for (let offset = 0; offset < ready.length; offset += 100) {
    await queue.sendBatch(
      ready.slice(offset, offset + 100).map(({ id }) => ({
        body: {
          type: "urgent_todo_email",
          notificationId: id,
        } satisfies UrgentTodoDeliveryMessage,
      })),
    );
  }
}

export async function processUrgentTodoEmail(
  env: NotificationWorkerEnv,
  message: UrgentTodoDeliveryMessage,
) {
  const database = getWorkerDb(env);
  const where = and(
    eq(emailNotifications.id, message.notificationId),
    urgentTemplate,
  );
  const row = await database.query.emailNotifications.findFirst({
    columns: { status: true },
    where,
  });
  if (!row || ["sent", "failed", "cancelled"].includes(row.status)) return;
  // This same processor rechecks current recipient grants, exact due date,
  // task state and user opt-in before making a provider submission.
  await processEmailNotifications(env, {
    database,
    notificationId: message.notificationId,
  });
  const latest = await database.query.emailNotifications.findFirst({
    columns: { status: true },
    where,
  });
  if (latest?.status === "pending")
    throw new Error("urgent_todo_delivery_pending");
}
