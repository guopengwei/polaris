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
});
