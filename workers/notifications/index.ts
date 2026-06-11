import { getR2Binding } from "@workers/shared/bindings";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { sendEmailMessage } from "@workers/shared/email";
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
import { and, eq, isNotNull, isNull, lte, or } from "drizzle-orm";
import {
  emailNotifications,
  integrationDeadLetters,
  reminderDeliveries,
  reminderSchedules,
} from "~/lib/database/schema";
import { isLanguageCode } from "~/lib/i18n/config";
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
  EMAIL_SENDER_NAME?: string;
  EMAIL_SENDER_ADDRESS?: string;
};

type NotificationQueueMessage = ReminderQueueMessage | ReportEmailQueueMessage;

const MAX_SCHEDULE_BATCH = 25;
const NOTIFICATION_QUEUE_NAME = "NOTIFICATION_QUEUE";
const NOTIFICATION_DEAD_LETTER_QUEUE = "polaris-notifications";
const MAX_REMINDER_DISPATCH_BATCH = 50;
const REMINDER_DISPATCH_LEASE_MS = 5 * 60_000;
const MAX_REPORT_EMAIL_ATTEMPTS = 5;
const REPORT_EMAIL_LEASE_MS = 10 * 60_000;

class NotificationQueueError extends Error {
  constructor(
    message: string,
    readonly retryable = true,
    readonly delaySeconds = 60,
  ) {
    super(message);
    this.name = "NotificationQueueError";
  }
}

function computeLeaseRetryDelay(
  leaseExpiresAt: Date,
  now = Date.now(),
): number {
  const remainingMs = leaseExpiresAt.getTime() - now;
  if (remainingMs <= 0) {
    return 5;
  }
  return Math.max(5, Math.min(300, Math.ceil(remainingMs / 1000)));
}

function buildReminderDeliveryKey(
  scheduleId: string,
  channel: string,
  scheduledFor: Date,
): string {
  return `reminder:${scheduleId}:${channel}:${scheduledFor.getTime()}`;
}

function buildReportEmailDeliveryKey(message: ReportEmailQueueMessage): string {
  return `report-email:${message.traceId}`;
}

function normalizeEmailAddress(value: string): string {
  return value.trim().toLowerCase();
}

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
      const scheduleCursor = schedule.nextRunAt ?? scheduledForDate;
      for (const channel of channels) {
        const deliveryKey = buildReminderDeliveryKey(
          schedule.id,
          channel,
          scheduledForDate,
        );

        await db
          .insert(reminderDeliveries)
          .values({
            id: deliveryKey,
            deliveryKey,
            scheduleId: schedule.id,
            patientId: schedule.patientId,
            channel,
            status: "pending",
            scheduledFor: scheduledForDate,
            sentAt: null,
            dispatchLeaseExpiresAt: null,
            queueEnqueuedAt: null,
            payload: schedule.metadata,
            error: null,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing();
      }

      const nextRunDate = calculateNextRun({
        cadence: (schedule.cadence as ReminderCadence) ?? "daily",
        sendMinutes: schedule.sendMinutes,
        referenceDate: scheduledForDate,
      });

      const claimedSchedule = await db
        .update(reminderSchedules)
        .set({
          lastRunAt: scheduledForDate,
          nextRunAt: nextRunDate,
          updatedAt: now,
        })
        .where(
          and(
            eq(reminderSchedules.id, schedule.id),
            eq(reminderSchedules.active, true),
            eq(reminderSchedules.nextRunAt, scheduleCursor),
          ),
        )
        .returning({ id: reminderSchedules.id });

      if (claimedSchedule.length === 0) {
        logger.info("Skipping reminder schedule after claim race", {
          scheduleId: schedule.id,
          patientId: schedule.patientId,
          scheduledFor: scheduledForDate.toISOString(),
        });
        continue;
      }

      processed += 1;
    }

    if (dueSchedules.length < MAX_SCHEDULE_BATCH) {
      break;
    }
  }

  queuedDeliveries += await dispatchPendingReminderDeliveries(context, metrics);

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

async function dispatchPendingReminderDeliveries(
  context: ReturnType<typeof createWorkerContext<NotificationWorkerEnv>>,
  metrics: ReturnType<typeof createMetricsDispatcher>,
): Promise<number> {
  const queue = context.env.NOTIFICATION_QUEUE;
  const logger = context.logger;
  const db = getWorkerDb(context.env);

  if (!queue) {
    return 0;
  }

  const now = new Date();
  const pendingDeliveries = await db
    .select({
      id: reminderDeliveries.id,
      scheduleId: reminderDeliveries.scheduleId,
      patientId: reminderDeliveries.patientId,
      channel: reminderDeliveries.channel,
      scheduledFor: reminderDeliveries.scheduledFor,
      payload: reminderDeliveries.payload,
      cadence: reminderSchedules.cadence,
    })
    .from(reminderDeliveries)
    .innerJoin(
      reminderSchedules,
      eq(reminderDeliveries.scheduleId, reminderSchedules.id),
    )
    .where(
      and(
        eq(reminderDeliveries.status, "pending"),
        lte(reminderDeliveries.scheduledFor, now),
        or(
          isNull(reminderDeliveries.dispatchLeaseExpiresAt),
          lte(reminderDeliveries.dispatchLeaseExpiresAt, now),
        ),
      ),
    )
    .orderBy(reminderDeliveries.scheduledFor)
    .limit(MAX_REMINDER_DISPATCH_BATCH);

  let queuedDeliveries = 0;

  for (const delivery of pendingDeliveries) {
    const claimTime = new Date();
    const leaseExpiresAt = new Date(
      claimTime.getTime() + REMINDER_DISPATCH_LEASE_MS,
    );
    const claimedDelivery = await db
      .update(reminderDeliveries)
      .set({
        dispatchLeaseExpiresAt: leaseExpiresAt,
        updatedAt: claimTime,
      })
      .where(
        and(
          eq(reminderDeliveries.id, delivery.id),
          eq(reminderDeliveries.status, "pending"),
          or(
            isNull(reminderDeliveries.dispatchLeaseExpiresAt),
            lte(reminderDeliveries.dispatchLeaseExpiresAt, claimTime),
          ),
        ),
      )
      .returning({ id: reminderDeliveries.id });

    if (claimedDelivery.length === 0) {
      continue;
    }

    const scheduledForDate = toDate(delivery.scheduledFor) ?? claimTime;
    const metadata = delivery.payload
      ? parseMaybeJson(delivery.payload)
      : undefined;
    const message = createReminderQueueMessage({
      deliveryId: delivery.id,
      scheduleId: delivery.scheduleId,
      patientId: delivery.patientId,
      cadence: delivery.cadence,
      channels: [delivery.channel],
      scheduledFor: Math.floor(scheduledForDate.getTime() / 1000),
      metadata,
    });

    try {
      await enqueueReminderMessage(queue, message);
      const queuedAt = new Date();
      await db
        .update(reminderDeliveries)
        .set({
          status: "queued",
          queueEnqueuedAt: queuedAt,
          dispatchLeaseExpiresAt: null,
          error: null,
          updatedAt: queuedAt,
        })
        .where(eq(reminderDeliveries.id, delivery.id));

      queuedDeliveries += 1;
      metrics.queueJob({
        queue: NOTIFICATION_QUEUE_NAME,
        jobType: "reminder_delivery",
        status: "queued",
        durationMs: 0,
        attempts: 0,
        traceId: delivery.id,
        requestId: context.requestId,
      });

      logger.info("Queued reminder delivery", {
        deliveryId: delivery.id,
        scheduleId: delivery.scheduleId,
        patientId: delivery.patientId,
        channel: delivery.channel,
        scheduledFor: scheduledForDate.toISOString(),
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      const failedAt = new Date();
      await db
        .update(reminderDeliveries)
        .set({
          status: "pending",
          dispatchLeaseExpiresAt: null,
          error: failure.message,
          updatedAt: failedAt,
        })
        .where(eq(reminderDeliveries.id, delivery.id));

      logger.error("Failed to enqueue reminder delivery", {
        deliveryId: delivery.id,
        scheduleId: delivery.scheduleId,
        patientId: delivery.patientId,
        error: failure.message,
      });
    }
  }

  return queuedDeliveries;
}

async function processReminderDelivery(
  env: NotificationWorkerEnv,
  message: ReminderQueueMessage,
  logger: WorkerLogger,
) {
  const db = getWorkerDb(env);
  const now = new Date();

  const updatedDelivery = await db
    .update(reminderDeliveries)
    .set({
      status: "sent",
      sentAt: now,
      error: null,
      dispatchLeaseExpiresAt: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(reminderDeliveries.id, message.deliveryId),
        or(
          eq(reminderDeliveries.status, "pending"),
          eq(reminderDeliveries.status, "queued"),
        ),
      ),
    )
    .returning({ id: reminderDeliveries.id });

  if (updatedDelivery.length === 0) {
    const [existingDelivery] = await db
      .select({ status: reminderDeliveries.status })
      .from(reminderDeliveries)
      .where(eq(reminderDeliveries.id, message.deliveryId))
      .limit(1);

    logger.info("Skipping reminder delivery state update", {
      deliveryId: message.deliveryId,
      patientId: message.patientId,
      channels: message.channels,
      status: existingDelivery?.status ?? "missing",
    });
    return;
  }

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

function normalizeNotificationError(error: unknown): NotificationQueueError {
  if (error instanceof NotificationQueueError) {
    return error;
  }

  const failure = error instanceof Error ? error : new Error(String(error));
  if (failure.message === "EMAIL binding is not configured") {
    return new NotificationQueueError(failure.message, false, 0);
  }

  return new NotificationQueueError(failure.message, true, 60);
}

async function recordNotificationDeadLetter(
  env: NotificationWorkerEnv,
  payload: ReportEmailQueueMessage,
  error: Error,
  attempts: number,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db.insert(integrationDeadLetters).values({
    id: crypto.randomUUID(),
    queueName: NOTIFICATION_DEAD_LETTER_QUEUE,
    payload: JSON.stringify(payload),
    lastError: error.message,
    attempts,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
}

async function processReportEmailDelivery(
  env: NotificationWorkerEnv,
  message: ReportEmailQueueMessage,
  logger: WorkerLogger,
  attempts: number,
) {
  const db = getWorkerDb(env);
  const deliveryKey = buildReportEmailDeliveryKey(message);
  const language = isLanguageCode(message.language)
    ? message.language
    : undefined;
  const subject = buildReportEmailSubject(message.reportType, language);
  const now = new Date();

  await db
    .insert(emailNotifications)
    .values({
      id: deliveryKey,
      to: normalizeEmailAddress(message.to),
      subject,
      template: "report_email",
      data: JSON.stringify({
        reportType: message.reportType,
        reportId: message.reportId,
        patientId: message.patientId,
        pdfR2Key: message.pdfR2Key,
        requestedBy: message.requestedBy,
        fileName: message.fileName ?? null,
        traceId: message.traceId,
        queuedAt: message.queuedAt,
      }),
      priority: "normal",
      scheduledAt: toDate(message.queuedAt) ?? now,
      status: "pending",
      retryCount: 0,
      idempotencyKey: deliveryKey,
      leaseExpiresAt: null,
      lastError: null,
      providerMessageId: null,
      createdAt: now,
      updatedAt: now,
      sentAt: null,
    })
    .onConflictDoNothing();

  const leaseExpiresAt = new Date(now.getTime() + REPORT_EMAIL_LEASE_MS);
  const claimedNotification = await db
    .update(emailNotifications)
    .set({
      status: "processing",
      retryCount: attempts,
      leaseExpiresAt,
      lastError: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(emailNotifications.id, deliveryKey),
        or(
          eq(emailNotifications.status, "pending"),
          and(
            eq(emailNotifications.status, "processing"),
            or(
              isNull(emailNotifications.leaseExpiresAt),
              lte(emailNotifications.leaseExpiresAt, now),
            ),
          ),
        ),
      ),
    )
    .returning({ id: emailNotifications.id });

  if (claimedNotification.length === 0) {
    const [existingNotification] = await db
      .select({
        status: emailNotifications.status,
        leaseExpiresAt: emailNotifications.leaseExpiresAt,
      })
      .from(emailNotifications)
      .where(eq(emailNotifications.id, deliveryKey))
      .limit(1);

    if (existingNotification?.status === "sent") {
      logger.info("Skipping duplicate report email delivery", {
        deliveryKey,
        reportType: message.reportType,
        reportId: message.reportId,
        to: message.to,
      });
      return;
    }

    if (existingNotification?.status === "failed") {
      logger.warn("Skipping report email delivery after terminal failure", {
        deliveryKey,
        reportType: message.reportType,
        reportId: message.reportId,
        to: message.to,
      });
      return;
    }

    if (
      existingNotification?.status === "processing" &&
      existingNotification.leaseExpiresAt &&
      existingNotification.leaseExpiresAt.getTime() > now.getTime()
    ) {
      throw new NotificationQueueError(
        "Report email delivery is already in progress",
        true,
        computeLeaseRetryDelay(existingNotification.leaseExpiresAt),
      );
    }

    throw new NotificationQueueError(
      "Report email delivery could not be claimed",
      true,
      30,
    );
  }

  try {
    const pdfObject = await getR2Binding(env).get(message.pdfR2Key);
    if (!pdfObject) {
      throw new Error(`PDF object not found: ${message.pdfR2Key}`);
    }

    const pdfBytes = await pdfObject.arrayBuffer();
    const html = buildReportEmailHtml({
      reportType: message.reportType,
      reportId: message.reportId,
      language,
    });
    const text = buildReportEmailText({
      reportType: message.reportType,
      reportId: message.reportId,
      language,
    });
    const filename =
      message.fileName ?? `${message.reportType}-${message.reportId}.pdf`;

    const providerMessageId = await sendEmailMessage(env, {
      to: message.to,
      subject,
      html,
      text,
      attachments: [
        {
          filename,
          content: pdfBytes,
          type: "application/pdf",
          disposition: "attachment",
        },
      ],
    });

    const sentAt = new Date();
    await db
      .update(emailNotifications)
      .set({
        status: "sent",
        retryCount: attempts,
        leaseExpiresAt: null,
        lastError: null,
        providerMessageId,
        sentAt,
        updatedAt: sentAt,
      })
      .where(eq(emailNotifications.id, deliveryKey));

    logger.info("Sent report email with PDF attachment", {
      deliveryKey,
      reportType: message.reportType,
      reportId: message.reportId,
      patientId: message.patientId,
      to: message.to,
      providerMessageId,
    });
  } catch (error) {
    const failure = normalizeNotificationError(error);
    const failedAt = new Date();
    if (failure.retryable && attempts < MAX_REPORT_EMAIL_ATTEMPTS) {
      await db
        .update(emailNotifications)
        .set({
          status: "pending",
          retryCount: attempts,
          leaseExpiresAt: null,
          lastError: failure.message,
          updatedAt: failedAt,
        })
        .where(eq(emailNotifications.id, deliveryKey));

      throw failure;
    }

    await db
      .update(emailNotifications)
      .set({
        status: "failed",
        retryCount: attempts,
        leaseExpiresAt: null,
        lastError: failure.message,
        updatedAt: failedAt,
      })
      .where(eq(emailNotifications.id, deliveryKey));

    await recordNotificationDeadLetter(env, message, failure, attempts);
    throw new NotificationQueueError(failure.message, false, 0);
  }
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
        await processReportEmailDelivery(env, payload, logger, msg.attempts);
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
      const failure = normalizeNotificationError(error);
      logger.error("Notification queue processing failed", {
        jobType,
        traceId,
        error: failure.message,
        retryable: failure.retryable,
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

      if (failure.retryable) {
        msg.retry({ delaySeconds: failure.delaySeconds });
      } else {
        msg.ack();
      }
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
