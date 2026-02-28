import { Buffer } from "node:buffer";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { jsonResponse } from "@workers/shared/http";
import type { WorkerLogger } from "@workers/shared/logger";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  assertReminderQueueMessage,
  assertReportEmailQueueMessage,
  createReminderQueueMessage,
  enqueueReminderMessage,
  type ReminderQueueMessage,
  type ReportEmailQueueMessage,
} from "@workers/shared/queues";
import { and, eq, isNotNull, lte } from "drizzle-orm";
import { Resend } from "resend";
import { reminderDeliveries, reminderSchedules } from "~/lib/database/schema";
import { processEmailNotifications } from "~/lib/jobs/process-email-notifications.server";
import { processTodoReminders } from "~/lib/jobs/todo-reminders.server";
import {
  calculateNextRun,
  parseChannels,
  type ReminderCadence,
} from "~/lib/services/patient-reminders";
import {
  buildReportEmailHtml,
  buildReportEmailSubject,
  buildReportEmailText,
} from "~/lib/services/report-email.server";

export type NotificationWorkerEnv = Env & {
  NOTIFICATION_QUEUE?: Queue;
  RESEND_API_KEY?: string;
  EMAIL_SENDER_NAME?: string;
  EMAIL_SENDER_ADDRESS?: string;
};

type NotificationQueueMessage = ReminderQueueMessage | ReportEmailQueueMessage;

const MAX_SCHEDULE_BATCH = 25;
const NOTIFICATION_QUEUE_NAME = "NOTIFICATION_QUEUE";

async function enqueueDueReminders(
  context: ReturnType<typeof createWorkerContext<NotificationWorkerEnv>>,
  metrics: ReturnType<typeof createMetricsDispatcher>,
) {
  const queue = context.env.NOTIFICATION_QUEUE;
  const logger = context.logger;
  const db = getWorkerDb(context.env);

  if (!queue) {
    logger.warn(
      "NOTIFICATION_QUEUE binding is missing; reminders will not be enqueued.",
    );
    metrics.record("notifications.reminder_scheduling", {
      dims: { status: "queue_unbound" },
      values: {
        processedSchedules: 0,
        queuedDeliveries: 0,
        disabledSchedules: 0,
      },
      traceId: context.traceId,
      requestId: context.requestId,
    });
    return;
  }

  let processed = 0;
  let queuedDeliveries = 0;
  let disabledSchedules = 0;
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
        disabledSchedules += 1;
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
        queuedDeliveries += 1;
        metrics.queueJob({
          queue: NOTIFICATION_QUEUE_NAME,
          jobType: "reminder_delivery",
          status: "queued",
          durationMs: 0,
          attempts: 0,
          traceId: deliveryId,
          requestId: context.requestId,
        });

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

  metrics.record("notifications.reminder_scheduling", {
    dims: { status: "completed" },
    values: {
      processedSchedules: processed,
      queuedDeliveries,
      disabledSchedules,
    },
    traceId: context.traceId,
    requestId: context.requestId,
  });

  if (processed > 0) {
    logger.info("Reminder scheduling pass completed", {
      processedSchedules: processed,
      queuedDeliveries,
      disabledSchedules,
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

function isReportEmailPayload(body: unknown): body is ReportEmailQueueMessage {
  return (
    typeof body === "object" &&
    body !== null &&
    "type" in body &&
    (body as { type?: unknown }).type === "report_email"
  );
}

function isReportEmailMessage(
  message: NotificationQueueMessage,
): message is ReportEmailQueueMessage {
  return isReportEmailPayload(message);
}

function queueJobTypeForPayload(payload: NotificationQueueMessage) {
  return isReportEmailMessage(payload) ? "report_email" : "reminder_delivery";
}

function traceIdForPayload(payload: NotificationQueueMessage) {
  return isReportEmailMessage(payload) ? payload.traceId : payload.deliveryId;
}

async function processReportEmailDelivery(
  env: NotificationWorkerEnv,
  message: ReportEmailQueueMessage,
  logger: WorkerLogger,
) {
  if (!env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is missing");
  }

  const pdfObject = await env.R2.get(message.pdfR2Key);
  if (!pdfObject) {
    throw new Error(`PDF object not found: ${message.pdfR2Key}`);
  }

  const pdfBuffer = Buffer.from(await pdfObject.arrayBuffer());
  const resend = new Resend(env.RESEND_API_KEY);
  const senderName = env.EMAIL_SENDER_NAME ?? "Polaris Health";
  const senderAddress = env.EMAIL_SENDER_ADDRESS ?? "support@dpath.ai";
  const subject = buildReportEmailSubject(message.reportType);
  const html = buildReportEmailHtml({
    reportType: message.reportType,
    reportId: message.reportId,
  });
  const text = buildReportEmailText({
    reportType: message.reportType,
    reportId: message.reportId,
  });
  const filename =
    message.fileName ?? `${message.reportType}-${message.reportId}.pdf`;

  const { error } = await resend.emails.send({
    from: `${senderName} <${senderAddress}>`,
    to: message.to,
    subject,
    html,
    text,
    attachments: [
      {
        filename,
        content: pdfBuffer.toString("base64"),
        contentType: "application/pdf",
      },
    ],
  });

  if (error) {
    throw new Error(error.message);
  }

  logger.info("Sent report email with PDF attachment", {
    reportType: message.reportType,
    reportId: message.reportId,
    patientId: message.patientId,
    to: message.to,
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
  batch: MessageBatch<NotificationQueueMessage>,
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
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "notifications",
    logger: logger.child({ channel: "queue" }),
  });

  for (const msg of batch.messages) {
    const isReportEmail = isReportEmailPayload(msg.body);
    const parseJobType = isReportEmail ? "report_email" : "reminder_delivery";

    let payload: NotificationQueueMessage;
    try {
      payload = isReportEmail
        ? assertReportEmailQueueMessage(msg.body)
        : assertReminderQueueMessage(msg.body);
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      logger.error("Invalid notification payload", {
        messageId: msg.id,
        error: failure.message,
        jobType: parseJobType,
      });
      metrics.queueJob({
        queue: NOTIFICATION_QUEUE_NAME,
        jobType: parseJobType,
        status: "failed",
        durationMs: 0,
        attempts: msg.attempts,
        requestId: context.requestId,
        error: failure.message,
      });
      msg.ack();
      continue;
    }

    const startedAt = Date.now();
    const jobType = queueJobTypeForPayload(payload);
    const traceId = traceIdForPayload(payload);

    try {
      if (isReportEmailMessage(payload)) {
        await processReportEmailDelivery(env, payload, logger);
      } else {
        await processReminderDelivery(env, payload, logger);
      }

      msg.ack();
      metrics.queueJob({
        queue: NOTIFICATION_QUEUE_NAME,
        jobType,
        status: "succeeded",
        durationMs: Date.now() - startedAt,
        attempts: msg.attempts,
        traceId,
        requestId: context.requestId,
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      logger.error("Notification queue processing failed", {
        jobType,
        traceId,
        error: failure.message,
      });
      metrics.queueJob({
        queue: NOTIFICATION_QUEUE_NAME,
        jobType,
        status: "failed",
        durationMs: Date.now() - startedAt,
        attempts: msg.attempts,
        traceId,
        requestId: context.requestId,
        error: failure.message,
      });
      msg.retry({ delaySeconds: 60 });
    }
  }
}

export default {
  async fetch(
    request: Request,
    env: NotificationWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "notification-worker",
      request,
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "notifications",
      logger: context.logger,
    });

    const start = context.now();
    const path = new URL(request.url).pathname;
    try {
      let response: Response;
      if (path === "/health") {
        const db = getWorkerDb(env);
        const [nextSchedule] = await db
          .select({ nextRunAt: reminderSchedules.nextRunAt })
          .from(reminderSchedules)
          .where(eq(reminderSchedules.active, true))
          .orderBy(reminderSchedules.nextRunAt)
          .limit(1);

        response = jsonResponse({
          status: "ok" as const,
          queueBound: Boolean(env.NOTIFICATION_QUEUE),
          nextRunAt: toIsoSafe(nextSchedule?.nextRunAt),
        });
      } else {
        response = new Response("Not found", { status: 404 });
      }

      metrics.httpRequest({
        method: request.method,
        path,
        status: response.status,
        durationMs: context.now() - start,
        requestId: context.requestId,
        traceId: context.traceId,
      });

      return response;
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      context.logger.error("Notification fetch request failed", {
        path,
        error: failure.message,
      });
      metrics.httpRequest({
        method: request.method,
        path,
        status: 500,
        durationMs: context.now() - start,
        requestId: context.requestId,
        traceId: context.traceId,
        error: failure.message,
      });
      return jsonResponse(
        { status: "error", message: "Internal Error" },
        {
          status: 500,
        },
      );
    }
  },

  async queue(
    batch: MessageBatch<NotificationQueueMessage>,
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
    const context = createWorkerContext(
      "notification-worker",
      new Request("https://scheduled.internal"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "notifications",
      logger: context.logger.child({ channel: "scheduled" }),
    });

    const startedAt = Date.now();

    // Process patient care reminders
    await enqueueDueReminders(context, metrics);

    // Process todo reminders (check for upcoming due dates)
    const todoStartedAt = Date.now();
    try {
      await processTodoReminders(env);
      metrics.record("notifications.todo_reminders", {
        dims: { status: "succeeded" },
        values: { durationMs: Date.now() - todoStartedAt },
        traceId: context.traceId,
        requestId: context.requestId,
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      context.logger.error("[Todo Reminders] Failed to process", {
        error: failure.message,
      });
      metrics.record("notifications.todo_reminders", {
        dims: { status: "failed" },
        values: { durationMs: Date.now() - todoStartedAt },
        traceId: context.traceId,
        requestId: context.requestId,
        error: failure.message,
      });
    }

    // Process pending email notifications from database
    const emailStartedAt = Date.now();
    try {
      await processEmailNotifications(env);
      metrics.record("notifications.email_notifications", {
        dims: { status: "succeeded" },
        values: { durationMs: Date.now() - emailStartedAt },
        traceId: context.traceId,
        requestId: context.requestId,
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      context.logger.error("[Email Processor] Failed to process", {
        error: failure.message,
      });
      metrics.record("notifications.email_notifications", {
        dims: { status: "failed" },
        values: { durationMs: Date.now() - emailStartedAt },
        traceId: context.traceId,
        requestId: context.requestId,
        error: failure.message,
      });
    }

    metrics.record("notifications.scheduled_run", {
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
    });

    // Explicitly touch scheduledTime to avoid lint warnings and keep context.
    controller;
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
