import { dispatchUrgentTodoEmails } from "@workers/notifications/todo-delivery";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  emailNotifications,
  notificationPreferences,
  patientCaregivers,
  todo,
  user,
} from "~/lib/database/schema";
import { processEmailNotifications } from "~/lib/jobs/process-email-notifications.server";
import { processTodoReminders } from "~/lib/jobs/todo-reminders.server";

import { createTestContext } from "./utils/test-env";

describe("pending email retry processing", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => context.dispose());

  beforeEach(async () => {
    await context.db.delete(emailNotifications).run();
  });

  async function seedEmail(id: string, at: Date) {
    await context.db.insert(emailNotifications).values({
      id,
      to: "patient@example.test",
      subject: "Reminder",
      template: "appointment_reminder",
      data: JSON.stringify({
        title: "Call care team",
        firstName: "Patient",
        language: "en",
      }),
      createdAt: at,
      updatedAt: at,
      status: "pending",
    });
  }

  it("reconciles an accepted template receipt after the sent-state write fails", async () => {
    await seedEmail("receipt", new Date());
    const send = vi
      .fn()
      .mockResolvedValue({ success: true, messageId: "accepted-1" });
    await context.env.DB.exec(
      "CREATE TRIGGER fail_sent BEFORE UPDATE OF status ON email_notifications WHEN NEW.status='sent' BEGIN SELECT RAISE(ABORT,'injected'); END;",
    );
    try {
      await processEmailNotifications(undefined, {
        database: context.db,
        send,
      });
    } finally {
      await context.env.DB.exec("DROP TRIGGER fail_sent");
    }
    expect(await context.db.query.emailNotifications.findFirst()).toMatchObject(
      { status: "submitting", providerMessageId: "accepted-1" },
    );
    await processEmailNotifications(undefined, { database: context.db, send });
    expect(send).toHaveBeenCalledOnce();
    expect(await context.db.query.emailNotifications.findFirst()).toMatchObject(
      { status: "sent", providerMessageId: "accepted-1" },
    );
  });

  it("uses the current time for each claim and prevents competing sends during long batches", async () => {
    const start = Date.parse("2026-08-30T10:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(start);
      await seedEmail("first", new Date(start));
      await seedEmail("second", new Date(start));
      await context.env.DB.exec(
        "CREATE TABLE email_test_claims(id TEXT, started INTEGER, expires INTEGER); CREATE TRIGGER observe_claim AFTER UPDATE OF status ON email_notifications WHEN NEW.status='processing' BEGIN INSERT INTO email_test_claims VALUES(NEW.id, NEW.updated_at, NEW.lease_expires_at); END;",
      );
      const competitor = vi.fn();
      const send = vi.fn(async () => {
        vi.setSystemTime(start + 7 * 60_000);
        if (send.mock.calls.length === 2)
          await processEmailNotifications(undefined, {
            database: context.db,
            send: competitor,
            notificationId: "second",
          });
        return { success: true, messageId: "receipt" };
      });
      await processEmailNotifications(undefined, {
        database: context.db,
        send,
      });
      expect(send).toHaveBeenCalledTimes(2);
      expect(competitor).not.toHaveBeenCalled();
      const claim = await context.env.DB.prepare(
        "SELECT started,expires FROM email_test_claims ORDER BY rowid DESC LIMIT 1",
      ).first();
      expect(claim).toEqual({
        started: start / 1000 + 7 * 60,
        expires: start / 1000 + 12 * 60,
      });
    } finally {
      vi.useRealTimers();
      await context.env.DB.exec(
        "DROP TRIGGER IF EXISTS observe_claim; DROP TABLE IF EXISTS email_test_claims;",
      );
    }
  });
  it("retries a pending notification after its first transient failure", async () => {
    const now = new Date("2026-08-30T10:00:00.000Z");
    await context.db.insert(emailNotifications).values({
      id: "email-retry-1",
      to: "verified@example.com",
      subject: "Reminder",
      template: "appointment_reminder",
      data: JSON.stringify({
        title: "Call care team",
        firstName: "Patient",
        language: "en",
      }),
      priority: "normal",
      scheduledAt: new Date(now.getTime() - 60_000),
      status: "pending",
      retryCount: 1,
      leaseExpiresAt: null,
      lastError: "provider_rate_limited",
      createdAt: new Date(now.getTime() - 120_000),
      updatedAt: new Date(now.getTime() - 60_000),
      sentAt: null,
    });
    const send = vi
      .fn()
      .mockResolvedValue({ success: true, messageId: "sent-1" });

    const result = await processEmailNotifications(undefined, {
      database: context.db,
      send,
      now,
    });

    expect(send).toHaveBeenCalledOnce();
    expect(result).toEqual({ sent: 1, failed: 0, total: 1 });
  });

  it("marks an exhausted pending notification failed without sending", async () => {
    const now = new Date("2026-08-30T10:00:00.000Z");
    await context.db.insert(emailNotifications).values({
      id: "email-retry-exhausted",
      to: "verified@example.com",
      subject: "Reminder",
      template: "appointment_reminder",
      data: JSON.stringify({
        title: "Call care team",
        firstName: "Patient",
        language: "en",
      }),
      priority: "normal",
      scheduledAt: new Date(now.getTime() - 60_000),
      status: "pending",
      retryCount: 4,
      leaseExpiresAt: null,
      lastError: "provider_rate_limited",
      createdAt: new Date(now.getTime() - 120_000),
      updatedAt: new Date(now.getTime() - 60_000),
      sentAt: null,
    });
    const send = vi.fn();

    const result = await processEmailNotifications(undefined, {
      database: context.db,
      send,
      now,
    });
    const [notification] = await context.db
      .select({
        status: emailNotifications.status,
        retryCount: emailNotifications.retryCount,
        lastError: emailNotifications.lastError,
      })
      .from(emailNotifications)
      .where(eq(emailNotifications.id, "email-retry-exhausted"));

    expect(send).not.toHaveBeenCalled();
    expect(result).toEqual({ sent: 0, failed: 1, total: 1 });
    expect(notification).toEqual({
      status: "failed",
      retryCount: 4,
      lastError: "Max retries (3) exceeded",
    });
  });

  it("does not send a retry before its scheduled time", async () => {
    const now = new Date("2026-08-30T10:00:00.000Z");
    await context.db.insert(emailNotifications).values({
      id: "email-retry-scheduled",
      to: "verified@example.com",
      subject: "Reminder",
      template: "appointment_reminder",
      data: JSON.stringify({
        title: "Call care team",
        firstName: "Patient",
        language: "en",
      }),
      priority: "normal",
      scheduledAt: new Date(now.getTime() + 60_000),
      status: "pending",
      retryCount: 1,
      leaseExpiresAt: null,
      lastError: "provider_rate_limited",
      createdAt: new Date(now.getTime() - 120_000),
      updatedAt: new Date(now.getTime() - 60_000),
      sentAt: null,
    });
    const send = vi.fn();

    const result = await processEmailNotifications(undefined, {
      database: context.db,
      send,
      now,
    });

    expect(send).not.toHaveBeenCalled();
    expect(result).toEqual({ sent: 0, failed: 0, total: 0 });
  });
});

describe("task outbox authority", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const now = new Date();
  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });
  afterAll(() => context.dispose());
  beforeEach(async () => {
    const db = context.db;
    await db.delete(emailNotifications);
    await db.delete(user);
    await db.insert(user).values([
      {
        id: "patient",
        role: "patient",
        name: "Patient",
        email: "p@example.test",
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "helper",
        role: "caregiver_support",
        name: "Caregiver",
        email: "c@example.test",
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await db.insert(patientCaregivers).values({
      id: "eligible",
      patientId: "patient",
      caregiverId: "helper",
      status: "accepted",
      invitedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(todo).values({
      id: "task-id",
      title: "Synthetic private title",
      notes: "Private clinical notes",
      userId: "patient",
      patientId: "patient",
      createdBy: "patient",
      dueDate: new Date(now.getTime() + 7200000),
      createdAt: now,
      updatedAt: now,
    });
  });
  it.each([
    "revoked",
    "completed",
    "deleted",
    "verified address changed",
    "disabled",
    "rescheduled",
    "allowed",
  ])("checks current task scope before submission (%s)", async (kind) => {
    const db = context.db;
    await processTodoReminders(context.env);
    const queued = await db.query.emailNotifications.findFirst({
      where: eq(emailNotifications.recipientUserId, "helper"),
    });
    expect(queued?.data).not.toContain("Private clinical notes");
    expect(queued?.data).not.toContain("Synthetic private title");
    if (kind === "revoked")
      await db.update(patientCaregivers).set({ revokedAt: now });
    if (kind === "completed") await db.update(todo).set({ completed: true });
    if (kind === "deleted") await db.update(todo).set({ deletedAt: now });
    if (kind === "verified address changed")
      await db
        .update(user)
        .set({ email: "new@example.test" })
        .where(eq(user.id, "helper"));
    if (kind === "disabled")
      await db.insert(notificationPreferences).values({
        userId: "helper",
        email: "c@example.test",
        enabled: false,
        createdAt: now,
        updatedAt: now,
      });
    if (kind === "rescheduled")
      await db.update(todo).set({ dueDate: new Date(now.getTime() + 8400000) });
    const send = vi
      .fn()
      .mockResolvedValue({ success: true, messageId: "delivery" });
    await processEmailNotifications(context.env, {
      notificationId: queued?.id,
      send,
    });
    expect(send).toHaveBeenCalledTimes(kind === "allowed" ? 1 : 0);
    expect(JSON.stringify(send.mock.calls)).not.toMatch(
      /Synthetic private title|Private clinical notes|task-id/,
    );
    expect(
      (
        await db.query.emailNotifications.findFirst({
          where: eq(emailNotifications.recipientUserId, "helper"),
        })
      )?.status,
    ).toBe(kind === "allowed" ? "sent" : "cancelled");
  });
  it("bounds generation separately and advances past prior receipts on a missed tick", async () => {
    const db = context.db;
    for (let i = 0; i < 16; i++)
      await db.insert(todo).values({
        id: `extra-${i}`,
        title: "Synthetic",
        userId: "patient",
        patientId: "patient",
        createdBy: "patient",
        dueDate: new Date(now.getTime() + 10800000),
        createdAt: now,
        updatedAt: now,
      });
    await db.insert(todo).values({
      id: "urgent",
      title: "Synthetic",
      userId: "patient",
      patientId: "patient",
      createdBy: "patient",
      dueDate: new Date(now.getTime() + 900000),
      createdAt: now,
      updatedAt: now,
    });
    await processTodoReminders(context.env);
    const first = await db.select().from(emailNotifications);
    expect(first).toHaveLength(27);
    expect(first.filter((r) => r.priority === "high")).toHaveLength(2);
    await processTodoReminders(context.env);
    await processTodoReminders(context.env);
    expect(await db.select().from(emailNotifications)).toHaveLength(36);
  });
  it("fans out every urgent receipt for a 102-occurrence backlog in one tick", async () => {
    const db = context.db;
    for (let offset = 0; offset < 51; offset += 7) {
      await db.insert(todo).values(
        Array.from({ length: Math.min(7, 51 - offset) }, (_, index) => ({
          id: `urgent-${index + offset}`,
          title: "Synthetic",
          userId: "patient",
          patientId: "patient",
          createdBy: "patient",
          dueDate: new Date(now.getTime() + 5 * 60_000),
          createdAt: now,
          updatedAt: now,
        })),
      );
    }
    await processTodoReminders(context.env);
    await processTodoReminders(context.env);
    const receipts = (await db.query.emailNotifications.findMany()).filter(
      (row) => row.template === "todo_due_urgent",
    );
    expect(receipts).toHaveLength(102);
    expect(new Set(receipts.map((row) => row.idempotencyKey)).size).toBe(102);
    await dispatchUrgentTodoEmails(context.env);
    expect(context.queues.notification.drain()).toEqual(
      expect.arrayContaining(
        receipts.map((row) => ({
          type: "urgent_todo_email",
          notificationId: row.id,
        })),
      ),
    );
  });
});
