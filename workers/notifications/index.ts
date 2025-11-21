import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { jsonResponse } from "@workers/shared/http";
import type { WorkerLogger } from "@workers/shared/logger";
import {
  assertReminderQueueMessage,
  createReminderQueueMessage,
  enqueueReminderMessage,
  type ReminderQueueMessage,
} from "@workers/shared/queues";
import { and, eq, isNotNull, lte } from "drizzle-orm";
import { reminderDeliveries, reminderSchedules } from "~/lib/database/schema";
import { processEmailNotifications } from "~/lib/jobs/process-email-notifications.server";
import { processTodoReminders } from "~/lib/jobs/todo-reminders.server";
import {
  calculateNextRun,
  parseChannels,
  type ReminderCadence,
} from "~/lib/services/patient-reminders";

export type NotificationWorkerEnv = Env & {
  NOTIFICATION_QUEUE?: Queue;
};

const MAX_SCHEDULE_BATCH = 25;

async function enqueueDueReminders(
  env: NotificationWorkerEnv,
  execution: ExecutionContext,
) {
  const queue = env.NOTIFICATION_QUEUE;
  if (!queue) {
    console.warn(
      "NOTIFICATION_QUEUE binding is missing; reminders will not be enqueued.",
    );
    return;
  }

  const context = createWorkerContext(
    "notification-worker",
    new Request("https://scheduled.internal"),
    env,
    execution,
  );
  const logger = context.logger;
  const db = getWorkerDb(env);
  let processed = 0;
  const maxIterations = 20;

  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    const now = new Date();
    const dueSchedules = await db
      .select()
      .from(reminderSchedules)
      .where(
        and(
          eq(reminderSchedules.active, true),
          isNotNull(reminderSchedules.nextRunAt),
          lte(reminderSchedules.nextRunAt, now),
        ),
      )
      .orderBy(reminderSchedules.nextRunAt)
      .limit(MAX_SCHEDULE_BATCH);

    if (dueSchedules.length === 0) {
      if (iteration === 0) {
        logger.debug("No reminder schedules due at this run.");
      }
      break;
    }

    for (const schedule of dueSchedules) {
      const channels = parseChannels(schedule.channels);
      if (channels.length === 0) {
        await db
          .update(reminderSchedules)
          .set({ active: false, updatedAt: now })
          .where(eq(reminderSchedules.id, schedule.id));
        logger.warn("Disabled reminder schedule without channels", {
          scheduleId: schedule.id,
          patientId: schedule.patientId,
        });
        continue;
      }

      const scheduledForDate = toDate(schedule.nextRunAt) ?? now;
      const metadata = schedule.metadata
        ? parseMaybeJson(schedule.metadata)
        : undefined;

      for (const channel of channels) {
        const deliveryId = crypto.randomUUID();

        await db
          .insert(reminderDeliveries)
          .values({
            id: deliveryId,
            scheduleId: schedule.id,
            patientId: schedule.patientId,
            channel,
            status: "queued",
            scheduledFor: scheduledForDate,
            sentAt: null,
            payload: schedule.metadata,
            error: null,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [reminderDeliveries.id],
            set: {
              status: "queued",
              updatedAt: now,
              error: null,
            },
          });

        const message = createReminderQueueMessage({
          deliveryId,
          scheduleId: schedule.id,
          patientId: schedule.patientId,
          cadence: schedule.cadence,
          channels: [channel],
          scheduledFor: Math.floor(scheduledForDate.getTime() / 1000),
          metadata,
        });

        await enqueueReminderMessage(queue, message);

        logger.info("Queued reminder delivery", {
          deliveryId,
          scheduleId: schedule.id,
          patientId: schedule.patientId,
          channel,
          scheduledFor: scheduledForDate.toISOString(),
        });
      }

      const nextRunDate = calculateNextRun({
        cadence: (schedule.cadence as ReminderCadence) ?? "daily",
        sendMinutes: schedule.sendMinutes,
        referenceDate: scheduledForDate,
      });

      await db
        .update(reminderSchedules)
        .set({
          lastRunAt: scheduledForDate,
          nextRunAt: nextRunDate,
          updatedAt: now,
        })
        .where(eq(reminderSchedules.id, schedule.id));
    }

    processed += dueSchedules.length;
    if (dueSchedules.length < MAX_SCHEDULE_BATCH) {
      break;
    }
  }

  if (processed > 0) {
    logger.info("Reminder scheduling pass completed", {
      processedSchedules: processed,
    });
  }
}

async function processReminderDelivery(
  env: NotificationWorkerEnv,
  message: ReminderQueueMessage,
  logger: WorkerLogger,
) {
  const db = getWorkerDb(env);
  const now = new Date();

  await db
    .update(reminderDeliveries)
    .set({
      status: "sent",
      sentAt: now,
      error: null,
      updatedAt: now,
    })
    .where(eq(reminderDeliveries.id, message.deliveryId));

  logger.info("Marked reminder as sent", {
    deliveryId: message.deliveryId,
    patientId: message.patientId,
    channels: message.channels,
  });
}

function parseMaybeJson(input: string): Record<string, unknown> | undefined {
  try {
    const parsed = JSON.parse(input) as unknown;
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, unknown>;
    }
  } catch (error) {
    console.warn("Failed to parse reminder metadata", { error });
  }
  return undefined;
}

async function handleQueue(
  batch: MessageBatch<ReminderQueueMessage>,
  env: NotificationWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "notification-worker",
    new Request("https://queue.internal"),
    env,
    execution,
  );
  const logger = context.logger;

  for (const msg of batch.messages) {
    const payload = assertReminderQueueMessage(msg.body);
    try {
      await processReminderDelivery(env, payload, logger);
      msg.ack();
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      logger.error("Reminder processing failed", {
        deliveryId: payload.deliveryId,
        error: failure.message,
      });
      msg.retry({ delaySeconds: 60 });
    }
  }
}

export default {
  async fetch(request: Request, env: NotificationWorkerEnv) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      const db = getWorkerDb(env);
      const [nextSchedule] = await db
        .select({ nextRunAt: reminderSchedules.nextRunAt })
        .from(reminderSchedules)
        .where(eq(reminderSchedules.active, true))
        .orderBy(reminderSchedules.nextRunAt)
        .limit(1);

      return jsonResponse({
        status: "ok" as const,
        queueBound: Boolean(env.NOTIFICATION_QUEUE),
        nextRunAt: toIsoSafe(nextSchedule?.nextRunAt),
      });
    }
    return new Response("Not found", { status: 404 });
  },

  async queue(
    batch: MessageBatch<ReminderQueueMessage>,
    env: NotificationWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },

  async scheduled(
    controller: ScheduledController,
    env: NotificationWorkerEnv,
    execution: ExecutionContext,
  ) {
    controller;
    // Process patient care reminders
    await enqueueDueReminders(env, execution);

    // Process todo reminders (check for upcoming due dates)
    try {
      await processTodoReminders(env);
    } catch (error) {
      console.error("[Todo Reminders] Failed to process:", error);
    }

    // Process pending email notifications from database
    try {
      await processEmailNotifications(env);
    } catch (error) {
      console.error("[Email Processor] Failed to process:", error);
    }
  },
};

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === "number") {
    const millis = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(millis);
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed);
    }
  }
  return null;
}

function toIsoSafe(value: unknown): string | null {
  const date = toDate(value);
  return date ? date.toISOString() : null;
}
