import { randomUUID } from "node:crypto";
import type { NotificationWorkerEnv } from "@workers/notifications";
import {
  assertReminderQueueMessage,
  createReminderQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import {
  reminderDeliveries,
  reminderSchedules,
  user,
} from "~/lib/database/schema";
import {
  calculateNextRun,
  parseChannels,
  serialiseChannels,
} from "~/lib/services/patient-reminders";
import { createTestContext } from "./utils/test-env";

type TestContext = Awaited<ReturnType<typeof createTestContext>>;
type ReminderServicesModule =
  typeof import("~/lib/services/patient-reminders.server");
type NotificationWorkerModule = typeof import("@workers/notifications");
type PatientDashboardModule =
  typeof import("~/lib/services/patient-dashboard.server");

const PATIENT_ID = "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ";

let context: TestContext;
let reminderServices: ReminderServicesModule;
let notificationWorkerModule: NotificationWorkerModule;
let patientDashboardModule: PatientDashboardModule;
let env: NotificationWorkerEnv;

beforeAll(async () => {
  context = await createTestContext();
  (
    globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
  ).__CLOUDFLARE_ENV__ = context.env;
  reminderServices = await import("~/lib/services/patient-reminders.server");
  notificationWorkerModule = (await import(
    "@workers/notifications"
  )) as NotificationWorkerModule;
  patientDashboardModule = await import(
    "~/lib/services/patient-dashboard.server"
  );
  env = context.env as NotificationWorkerEnv;
});

afterAll(() => {
  delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
    .__CLOUDFLARE_ENV__;
  context?.dispose();
});

beforeEach(async () => {
  const { db, queues } = context;
  await db.delete(reminderDeliveries).run();
  await db.delete(reminderSchedules).run();
  queues.notification.drain();
});

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const execution: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {
      // noop in tests
    },
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return execution;
}

function createMessageBatch<T>(items: T[]): MessageBatch<T> {
  return {
    queue: "test-queue",
    messages: items.map((body) => ({
      id: randomUUID(),
      timestamp: new Date(),
      attempts: 0,
      body,
      ack() {},
      retry() {},
    })),
    metadata: {
      metrics: {
        backlogCount: items.length,
        backlogBytes: 0,
      },
    },
    ackAll() {},
    retryAll() {},
  } as MessageBatch<T>;
}

describe("patient reminder services", () => {
  it.each([2024, 2026])(
    "clamps monthly anchors across February in %i",
    (year) => {
      const februaryEnd = new Date(Date.UTC(year, 2, 0)).getUTCDate();
      for (const day of [29, 30, 31]) {
        const next = (referenceDate: Date) =>
          calculateNextRun({
            cadence: "monthly",
            sendMinutes: 480,
            monthlyAnchorDay: day,
            referenceDate,
          });
        const february = next(new Date(Date.UTC(year, 0, day, 8)));
        expect(february).toEqual(
          new Date(Date.UTC(year, 1, Math.min(day, februaryEnd), 8)),
        );
        expect(next(february)).toEqual(new Date(Date.UTC(year, 2, day, 8)));
      }
    },
  );

  it("retains a monthly anchor when saving settings in a shorter month", async ({
    onTestFinished,
  }) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    vi.setSystemTime(new Date("2026-01-31T09:00:00Z"));
    const settings = {
      enabled: true,
      cadence: "monthly",
      sendMinutes: 480,
      timezone: "UTC",
      channels: ["email"],
    } as const;
    const save = (enabled: boolean) =>
      reminderServices.updateReminderSettings(PATIENT_ID, {
        ...settings,
        enabled,
        channels: ["email"],
      });
    expect((await save(true)).nextRunAt).toBe("2026-02-28T08:00:00.000Z");
    vi.setSystemTime(new Date("2026-02-28T09:00:00Z"));
    await save(false);
    expect((await save(true)).nextRunAt).toBe("2026-03-31T08:00:00.000Z");
  });

  it("creates or updates reminder schedules with next run calculation", async () => {
    const { updateReminderSettings } = reminderServices;
    const { db } = context;

    const settings = await updateReminderSettings(PATIENT_ID, {
      enabled: true,
      cadence: "daily",
      sendMinutes: 480,
      timezone: "UTC",
      channels: ["email"],
    });

    expect(settings.enabled).toBe(true);
    expect(settings.channels).toEqual(["email"]);
    expect(settings.nextRunAt).toBeTruthy();

    const [schedule] = await db
      .select()
      .from(reminderSchedules)
      .where(eq(reminderSchedules.patientId, PATIENT_ID))
      .limit(1);

    expect(schedule).toBeDefined();
    expect(schedule?.active).toBe(true);
    expect(parseChannels(schedule?.channels)).toEqual(["email"]);
    expect(schedule?.nextRunAt).not.toBeNull();
    expect(schedule?.sendMinutes).toBe(480);
  });

  it("preserves previous channels when disabling reminders with empty selection", async () => {
    const { updateReminderSettings } = reminderServices;
    const { db } = context;

    const initial = await updateReminderSettings(PATIENT_ID, {
      enabled: true,
      cadence: "weekly",
      sendMinutes: 600,
      timezone: "UTC",
      channels: ["email"],
    });

    expect(initial.channels).toEqual(["email"]);

    const updated = await updateReminderSettings(PATIENT_ID, {
      enabled: false,
      cadence: "weekly",
      sendMinutes: 600,
      timezone: "UTC",
      channels: [],
    });

    expect(updated.enabled).toBe(false);
    expect(updated.channels).toEqual(["email"]);
    expect(updated.nextRunAt).toBeNull();

    const [schedule] = await db
      .select()
      .from(reminderSchedules)
      .where(eq(reminderSchedules.patientId, PATIENT_ID))
      .limit(1);

    expect(schedule?.active).toBe(false);
    expect(parseChannels(schedule?.channels)).toEqual(["email"]);
    expect(schedule?.nextRunAt).toBeNull();
  });

  it("returns reminder state with deliveries and defaults", async () => {
    const { getReminderState } = reminderServices;
    const { db } = context;
    const scheduleId = "rem_sched_test";
    const now = new Date();

    await db.insert(reminderSchedules).values({
      id: scheduleId,
      patientId: PATIENT_ID,
      scheduleType: "daily_digest",
      cadence: "daily",
      sendMinutes: 480,
      timezone: "UTC",
      channels: serialiseChannels(["email"]),
      active: true,
      nextRunAt: now,
      lastRunAt: null,
      metadata: JSON.stringify({ template: "daily_digest_v1" }),
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(reminderDeliveries).values({
      id: "delivery_001",
      scheduleId,
      patientId: PATIENT_ID,
      channel: "email",
      status: "sent",
      scheduledFor: now,
      sentAt: now,
      payload: JSON.stringify({ digest: 1 }),
      error: null,
      createdAt: now,
      updatedAt: now,
    });

    const state = await getReminderState(PATIENT_ID);
    expect(state.settings.enabled).toBe(true);
    expect(state.settings.scheduleId).toBe(scheduleId);
    expect(state.deliveries).toHaveLength(1);
    const [delivery] = state.deliveries;
    expect(delivery).toBeDefined();
    expect(delivery?.status).toBe("sent");
  });
});

describe("patient dashboard services", () => {
  it("returns overview data with seeded metrics", async () => {
    const { getPatientDashboardOverview } = patientDashboardModule;

    const overview = await getPatientDashboardOverview(PATIENT_ID);

    expect(overview.patient.id).toBe(PATIENT_ID);
    expect(overview.metrics.totalDocuments).toBeGreaterThanOrEqual(1);
    expect(overview.recentDocuments.length).toBeGreaterThanOrEqual(1);
    expect(overview.recentTimeline.length).toBeGreaterThanOrEqual(1);
    expect(overview.biomarkerHighlights.length).toBeGreaterThanOrEqual(1);
    expect(overview.assistantSummary).toHaveProperty("activeSession");
  });
});

describe("notification worker integration", () => {
  const tick = () =>
    notificationWorkerModule.default.scheduled(
      {
        scheduledTime: Date.now(),
        cron: "*/15 * * * *",
        noRetry() {},
      } as ScheduledController,
      env,
      createExecutionContext(),
    );

  it.each(["disable", "reschedule", "channels"] as const)(
    "cannot enqueue stale work when a patient edits the schedule (%s)",
    async (change) => {
      const { db, sqlite } = context;
      const now = new Date();
      await db.insert(reminderSchedules).values({
        id: "edited",
        patientId: PATIENT_ID,
        scheduleType: "digest",
        cadence: "daily",
        sendMinutes: 480,
        channels: '["email"]',
        nextRunAt: new Date(now.getTime() - 60_000),
        createdAt: now,
        updatedAt: now,
      });
      const prepare = env.DB.prepare.bind(env.DB);
      let edited = false;
      const spy = vi.spyOn(env.DB, "prepare").mockImplementation((query) => {
        if (!edited && query.startsWith('update "reminder_schedules"')) {
          edited = true;
          if (change === "disable")
            sqlite.exec(
              "UPDATE reminder_schedules SET active=0 WHERE id='edited'",
            );
          if (change === "reschedule")
            sqlite.exec(
              "UPDATE reminder_schedules SET next_run_at=next_run_at+86400 WHERE id='edited'",
            );
          if (change === "channels")
            sqlite.exec(
              "UPDATE reminder_schedules SET channels='[]' WHERE id='edited'",
            );
        }
        return prepare(query);
      });
      onTestFinished(() => {
        spy.mockRestore();
      });
      await tick();
      expect(edited).toBe(true);
      expect(await db.select().from(reminderDeliveries)).toEqual([]);
      expect(context.queues.notification.drain()).toEqual([]);
      expect(
        (await db.select().from(reminderSchedules))[0]?.lastRunAt,
      ).toBeNull();
    },
  );

  it("initializes the anchor from a legacy monthly cursor and advances through February", async ({
    onTestFinished,
  }) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    vi.setSystemTime(new Date("2026-01-31T08:01:00Z"));
    const cursor = new Date("2026-01-31T08:00:00Z");
    await context.db.insert(reminderSchedules).values({
      id: "legacy-month",
      patientId: PATIENT_ID,
      scheduleType: "digest",
      cadence: "monthly",
      sendMinutes: 480,
      channels: '["email"]',
      nextRunAt: cursor,
      createdAt: cursor,
      updatedAt: cursor,
    });
    await tick();
    const [february] = await context.db.select().from(reminderSchedules);
    expect(february?.monthlyAnchorDay).toBe(31);
    expect(february?.nextRunAt).toEqual(new Date("2026-02-28T08:00:00Z"));
    vi.setSystemTime(new Date("2026-02-28T08:01:00Z"));
    await tick();
    const [march] = await context.db.select().from(reminderSchedules);
    expect(march?.nextRunAt).toEqual(new Date("2026-03-31T08:00:00Z"));
    expect(await context.db.select().from(reminderDeliveries)).toHaveLength(2);
  });

  it("finishes the independent cron tasks when care scheduling fails", async ({
    onTestFinished,
  }) => {
    context.metrics.drain();
    const prepare = env.DB.prepare.bind(env.DB);
    const spy = vi.spyOn(env.DB, "prepare").mockImplementation((sql) => {
      if (sql.includes('from "reminder_schedules"'))
        throw new Error("schedule read failed");
      return prepare(sql);
    });
    onTestFinished(() => {
      spy.mockRestore();
    });
    await tick();
    const states = Object.fromEntries(
      context.metrics
        .drain()
        .map((point) => [point.indexes?.[0], point.blobs?.[5]]),
    );
    expect(states).toMatchObject({
      "notifications:notifications.care_reminders": "failed",
      "notifications:notifications.todo_reminders": "succeeded",
      "notifications:notifications.report_email_recovery": "succeeded",
      "notifications:notifications.email_notifications": "succeeded",
      "notifications:notifications.reminder_receipts": "succeeded",
      "notifications:notifications.scheduled_run": "failed",
    });
  });

  it("enqueues due schedules and advances the next run", async () => {
    const { db } = context;
    const worker = notificationWorkerModule.default;

    const runNow = new Date(Date.now() - 60_000);
    const scheduleId = "rem_sched_queue";
    await db.insert(reminderSchedules).values({
      id: scheduleId,
      patientId: PATIENT_ID,
      scheduleType: "daily_digest",
      cadence: "daily",
      sendMinutes: 480,
      timezone: "UTC",
      channels: serialiseChannels(["email"]),
      active: true,
      nextRunAt: runNow,
      lastRunAt: null,
      metadata: JSON.stringify({ template: "daily_digest_v1" }),
      createdAt: new Date(Date.now() - 120_000),
      updatedAt: new Date(Date.now() - 120_000),
    });

    const controller = {
      scheduledTime: Date.now(),
      cron: "*/15 * * * *",
      noRetry() {},
    } as ScheduledController;

    const execution = createExecutionContext();
    await worker.scheduled(controller, env, execution);
    await execution.flush();

    const messages = context.queues.notification
      .drain()
      .map((message) => assertReminderQueueMessage(message));

    expect(messages).toHaveLength(1);
    for (const message of messages) {
      expect(message.scheduleId).toBe(scheduleId);
      expect(message.patientId).toBe(PATIENT_ID);
      expect(message.channels).toHaveLength(1);
    }

    const deliveries = await db
      .select()
      .from(reminderDeliveries)
      .where(eq(reminderDeliveries.scheduleId, scheduleId));

    expect(deliveries).toHaveLength(1);
    deliveries.forEach((delivery) => {
      expect(delivery.status).toBe("queued");
      expect(delivery.sentAt).toBeNull();
    });

    const [schedule] = await db
      .select()
      .from(reminderSchedules)
      .where(eq(reminderSchedules.id, scheduleId));

    if (!schedule) {
      throw new Error("Reminder schedule missing after cron run");
    }

    expect(schedule.lastRunAt).not.toBeNull();
    expect(schedule.nextRunAt).not.toBeNull();
    const lastRunAt =
      schedule.lastRunAt != null ? new Date(schedule.lastRunAt) : null;
    const nextRunAt =
      schedule.nextRunAt != null ? new Date(schedule.nextRunAt) : null;
    if (lastRunAt && nextRunAt) {
      const expectedNext = calculateNextRun({
        cadence: "daily",
        sendMinutes: schedule.sendMinutes,
        referenceDate: lastRunAt,
      });
      expect(
        Math.abs(expectedNext.getTime() - nextRunAt.getTime()),
      ).toBeLessThan(1_000);
    }
  });

  it("does not duplicate reminder deliveries across consecutive scheduled runs", async () => {
    const { db } = context;
    const worker = notificationWorkerModule.default;

    const runNow = new Date(Date.now() - 60_000);
    const scheduleId = "rem_sched_dedupe";
    await db.insert(reminderSchedules).values({
      id: scheduleId,
      patientId: PATIENT_ID,
      scheduleType: "daily_digest",
      cadence: "daily",
      sendMinutes: 480,
      timezone: "UTC",
      channels: serialiseChannels(["email"]),
      active: true,
      nextRunAt: runNow,
      lastRunAt: null,
      metadata: JSON.stringify({ template: "daily_digest_v1" }),
      createdAt: new Date(Date.now() - 120_000),
      updatedAt: new Date(Date.now() - 120_000),
    });

    const controller = {
      scheduledTime: Date.now(),
      cron: "*/15 * * * *",
      noRetry() {},
    } as ScheduledController;

    await worker.scheduled(controller, env, createExecutionContext());
    await worker.scheduled(controller, env, createExecutionContext());

    const messages = context.queues.notification
      .drain()
      .map((message) => assertReminderQueueMessage(message));
    expect(messages).toHaveLength(1);

    const deliveries = await db
      .select()
      .from(reminderDeliveries)
      .where(eq(reminderDeliveries.scheduleId, scheduleId));
    expect(deliveries).toHaveLength(1);
  });

  it("re-enqueues pending reminder deliveries after a prior scheduling failure", async ({
    onTestFinished,
  }) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // Recover the 08:00 UTC delivery while the next daily run is still in the future.
    vi.setSystemTime(new Date("2026-11-30T08:05:00Z"));
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const { db } = context;
    const worker = notificationWorkerModule.default;
    const scheduleId = "rem_sched_recovery";
    const scheduledFor = new Date(Date.now() - 5 * 60_000);
    const futureNextRun = calculateNextRun({
      cadence: "daily",
      sendMinutes: 480,
      referenceDate: scheduledFor,
    });

    await db.insert(reminderSchedules).values({
      id: scheduleId,
      patientId: PATIENT_ID,
      scheduleType: "daily_digest",
      cadence: "daily",
      sendMinutes: 480,
      timezone: "UTC",
      channels: serialiseChannels(["email"]),
      active: true,
      nextRunAt: futureNextRun,
      lastRunAt: scheduledFor,
      metadata: JSON.stringify({ template: "daily_digest_v1" }),
      createdAt: scheduledFor,
      updatedAt: scheduledFor,
    });

    await db.insert(reminderDeliveries).values({
      id: `reminder:${scheduleId}:email:${scheduledFor.getTime()}`,
      deliveryKey: `reminder:${scheduleId}:email:${scheduledFor.getTime()}`,
      scheduleId,
      patientId: PATIENT_ID,
      channel: "email",
      status: "pending",
      scheduledFor,
      sentAt: null,
      dispatchLeaseExpiresAt: null,
      queueEnqueuedAt: null,
      payload: JSON.stringify({ template: "daily_digest_v1" }),
      error: "queue send failed",
      createdAt: scheduledFor,
      updatedAt: scheduledFor,
    });

    const controller = {
      scheduledTime: Date.now(),
      cron: "*/15 * * * *",
      noRetry() {},
    } as ScheduledController;

    const execution = createExecutionContext();
    await worker.scheduled(controller, env, execution);
    await execution.flush();

    const messages = context.queues.notification
      .drain()
      .map((message) => assertReminderQueueMessage(message));
    expect(messages).toHaveLength(1);
    expect(messages[0]?.deliveryId).toBe(
      `reminder:${scheduleId}:email:${scheduledFor.getTime()}`,
    );

    const [delivery] = await db
      .select()
      .from(reminderDeliveries)
      .where(eq(reminderDeliveries.id, messages[0]?.deliveryId ?? ""));
    expect(delivery?.status).toBe("queued");
    expect(delivery?.queueEnqueuedAt).not.toBeNull();
  });

  it("marks deliveries as sent when queue messages are processed", async () => {
    env.EMAIL = {
      send: vi.fn().mockResolvedValue({ messageId: "reminder-delivery" }),
    };
    const { db } = context;
    const worker = notificationWorkerModule.default;

    // The bootstrap seed uses a retired role. Only a current patient account may receive a digest.
    await db
      .update(user)
      .set({ role: "patient" })
      .where(eq(user.id, PATIENT_ID));
    const scheduleId = "rem_sched_queue_process";
    const deliveryId = "delivery_to_process";
    const scheduledFor = new Date(Date.now() - 30_000);

    await db.insert(reminderSchedules).values({
      id: scheduleId,
      patientId: PATIENT_ID,
      scheduleType: "daily_digest",
      cadence: "daily",
      sendMinutes: 480,
      timezone: "UTC",
      channels: serialiseChannels(["email"]),
      active: true,
      nextRunAt: scheduledFor,
      lastRunAt: scheduledFor,
      metadata: JSON.stringify({ template: "daily_digest_v1" }),
      createdAt: scheduledFor,
      updatedAt: scheduledFor,
    });

    await db.insert(reminderDeliveries).values({
      id: deliveryId,
      scheduleId,
      patientId: PATIENT_ID,
      channel: "email",
      status: "queued",
      scheduledFor,
      sentAt: null,
      payload: JSON.stringify({ digest: 1 }),
      error: null,
      createdAt: scheduledFor,
      updatedAt: scheduledFor,
    });

    const message = createReminderQueueMessage({
      deliveryId,
      scheduleId,
      patientId: PATIENT_ID,
      cadence: "daily",
      channels: ["email"],
      scheduledFor: Math.floor(scheduledFor.getTime() / 1000),
      metadata: { template: "daily_digest_v1" },
    });

    const batch = createMessageBatch([message]);
    const execution = createExecutionContext();
    await worker.queue(batch, env, execution);
    await execution.flush();

    const [delivery] = await db
      .select()
      .from(reminderDeliveries)
      .where(eq(reminderDeliveries.id, deliveryId));

    expect(delivery?.status).toBe("sent");
    expect(delivery?.sentAt).not.toBeNull();
  });

  it("disables schedules that have no valid channels", async () => {
    const { db } = context;
    const worker = notificationWorkerModule.default;
    const scheduleId = "rem_sched_disable";

    await db.insert(reminderSchedules).values({
      id: scheduleId,
      patientId: PATIENT_ID,
      scheduleType: "daily_digest",
      cadence: "daily",
      sendMinutes: 480,
      timezone: "UTC",
      channels: "[]",
      active: true,
      nextRunAt: new Date(Date.now() - 60_000),
      lastRunAt: null,
      metadata: JSON.stringify({ template: "daily_digest_v1" }),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const controller = {
      scheduledTime: Date.now(),
      cron: "*/15 * * * *",
      noRetry() {},
    } as ScheduledController;

    const execution = createExecutionContext();
    await worker.scheduled(controller, env, execution);
    await execution.flush();

    const [schedule] = await db
      .select()
      .from(reminderSchedules)
      .where(eq(reminderSchedules.id, scheduleId));

    if (!schedule) {
      throw new Error("Reminder schedule missing after disable");
    }

    expect(schedule.active).toBe(false);
    expect(schedule.updatedAt).not.toBeNull();

    const deliveries = await db
      .select()
      .from(reminderDeliveries)
      .where(eq(reminderDeliveries.scheduleId, scheduleId));

    expect(deliveries).toHaveLength(0);
  });
});
