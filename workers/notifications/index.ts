import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { jsonResponse } from "@workers/shared/http";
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
import { reminderDeliveries, reminderSchedules } from "~/lib/database/schema";
import { processEmailNotifications } from "~/lib/jobs/process-email-notifications.server";
import { processTodoReminders } from "~/lib/jobs/todo-reminders.server";
import { createLogger } from "~/lib/observability/logger";
import {
  calculateNextRun,
  parseChannels,
  type ReminderCadence,
} from "~/lib/services/patient-reminders";
import {
  processReminderEmail,
  reconcileReminderEmailReceipts,
} from "./reminder-email-delivery";
import {
  normalizeNotificationError,
  processReportEmailDelivery,
  recoverReportEmails,
} from "./report-email-delivery";

import {
  dispatchUrgentTodoEmails,
  isUrgentTodoDelivery,
  processUrgentTodoEmail,
  type UrgentTodoDeliveryMessage,
} from "./todo-delivery";

const diagnostics = createLogger("notifications-worker");

export type NotificationWorkerEnv = Env & {
  NOTIFICATION_QUEUE?: Queue;
  EMAIL_SENDER_NAME?: string;
  EMAIL_SENDER_ADDRESS?: string;
};

type OrdinaryNotificationMessage =
  | ReminderQueueMessage
  | ReportEmailQueueMessage;
type NotificationQueueMessage =
  | OrdinaryNotificationMessage
  | UrgentTodoDeliveryMessage;

const MAX_SCHEDULE_BATCH = 25;
const NOTIFICATION_QUEUE_NAME = "NOTIFICATION_QUEUE";
const _NOTIFICATION_DEAD_LETTER_QUEUE = "polaris-notifications";
const MAX_REMINDER_DISPATCH_BATCH = 50;
const REMINDER_DISPATCH_LEASE_MS = 5 * 60_000;
const _MAX_REPORT_EMAIL_ATTEMPTS = 5;
const _REPORT_EMAIL_LEASE_MS = 10 * 60_000;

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
      if (!schedule.nextRunAt) continue;
      const scheduledForDate = schedule.nextRunAt;
      const scheduleUnchanged = and(
        eq(reminderSchedules.id, schedule.id),
        eq(reminderSchedules.active, true),
        eq(reminderSchedules.nextRunAt, scheduledForDate),
        eq(reminderSchedules.channels, schedule.channels),
        eq(reminderSchedules.cadence, schedule.cadence),
        eq(reminderSchedules.sendMinutes, schedule.sendMinutes),
        schedule.monthlyAnchorDay === null
          ? isNull(reminderSchedules.monthlyAnchorDay)
          : eq(reminderSchedules.monthlyAnchorDay, schedule.monthlyAnchorDay),
      );
      if (parseChannels(schedule.channels).length === 0) {
        const disabled = await db
          .update(reminderSchedules)
          .set({ active: false, updatedAt: now })
          .where(scheduleUnchanged)
          .returning({ id: reminderSchedules.id });
        if (disabled.length) {
          disabledSchedules += 1;
          logger.warn("Disabled reminder schedule without channels", {
            scheduleId: schedule.id,
            patientId: schedule.patientId,
          });
        }
        continue;
      }

      const monthlyAnchorDay =
        schedule.cadence === "monthly"
          ? (schedule.monthlyAnchorDay ?? scheduledForDate.getUTCDate())
          : null;
      const nextRunDate = calculateNextRun({
        cadence: (schedule.cadence as ReminderCadence) ?? "daily",
        sendMinutes: schedule.sendMinutes,
        referenceDate: scheduledForDate,
        monthlyAnchorDay,
      });

      // The reminder_schedule_occurrence trigger creates the outbox row in
      // this write. A lost cursor claim cannot leave a dispatchable delivery.
      const claimedSchedule = await db
        .update(reminderSchedules)
        .set({
          lastRunAt: scheduledForDate,
          nextRunAt: nextRunDate,
          monthlyAnchorDay,
          updatedAt: now,
        })
        .where(scheduleUnchanged)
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

function queueJobTypeForPayload(payload: OrdinaryNotificationMessage) {
  return isReportEmailMessage(payload) ? "report_email" : "reminder_delivery";
}

function traceIdForPayload(payload: OrdinaryNotificationMessage) {
  return isReportEmailMessage(payload) ? payload.traceId : payload.deliveryId;
}

function parseMaybeJson(input: string): Record<string, unknown> | undefined {
  try {
    const parsed = JSON.parse(input) as unknown;
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, unknown>;
    }
  } catch {
    diagnostics.warn("Failed to parse reminder metadata");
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
    if (isUrgentTodoDelivery(msg.body)) {
      try {
        await processUrgentTodoEmail(env, msg.body);
        msg.ack();
      } catch {
        msg.retry({ delaySeconds: 30 });
      }
      continue;
    }
    const isReportEmail = isReportEmailPayload(msg.body);
    const parseJobType = isReportEmail ? "report_email" : "reminder_delivery";

    let payload: OrdinaryNotificationMessage;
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
        await processReminderEmail(env, payload);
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
        response = jsonResponse({ status: "ok" as const });
      } else {
        response = Response.json({ code: "not_found" }, { status: 404 });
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
    _controller: ScheduledController,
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

    const tasks = [
      [
        "notifications.care_reminders",
        () => enqueueDueReminders(context, metrics),
      ],
      ["notifications.todo_reminders", () => processTodoReminders(env)],
      [
        "notifications.urgent_todo_dispatch",
        () => dispatchUrgentTodoEmails(env),
      ],
      [
        "notifications.report_email_recovery",
        () => recoverReportEmails(env, context.logger),
      ],
      [
        "notifications.email_notifications",
        () => processEmailNotifications(env),
      ],
      [
        "notifications.reminder_receipts",
        () => reconcileReminderEmailReceipts(env),
      ],
    ] as const;

    let failures = 0;
    for (const [name, run] of tasks) {
      const taskStartedAt = Date.now();
      let errorMessage: string | undefined;
      try {
        await run();
      } catch (error) {
        failures++;
        errorMessage = normalizeNotificationError(error).message;
        context.logger.error("Scheduled notification task failed", {
          task: name,
          error: errorMessage,
        });
      }
      metrics.record(name, {
        dims: { status: errorMessage === undefined ? "succeeded" : "failed" },
        values: { durationMs: Date.now() - taskStartedAt },
        traceId: context.traceId,
        requestId: context.requestId,
        error: errorMessage,
      });
    }

    metrics.record("notifications.scheduled_run", {
      dims: { status: failures ? "failed" : "succeeded" },
      values: { durationMs: Date.now() - startedAt, failedTasks: failures },
      traceId: context.traceId,
      requestId: context.requestId,
    });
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
