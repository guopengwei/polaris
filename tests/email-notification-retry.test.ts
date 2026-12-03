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
import { emailNotifications } from "~/lib/database/schema";
import { processEmailNotifications } from "~/lib/jobs/process-email-notifications.server";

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
      template: "todo_due_soon",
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
      template: "todo_due_soon",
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
      template: "todo_due_soon",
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
      template: "todo_due_soon",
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
