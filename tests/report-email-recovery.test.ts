import {
  persistReportEmailDelivery,
  recoverReportEmails,
} from "@workers/notifications/report-email-delivery";
import { createReportEmailQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { emailNotifications } from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
});
afterEach(() => context.dispose());
it.each(["pending", "expired"])(
  "recovers %s attachment delivery without its original queue message",
  async (phase) => {
    const send = vi.fn().mockResolvedValue({ messageId: "receipt" });
    Object.assign(context.env, { EMAIL: { send } });
    await context.env.R2.put("report.pdf", new Uint8Array([37, 80, 68, 70]));
    const message = createReportEmailQueueMessage({
      to: "doctor@example.test",
      patientId: "patient-fixture",
      requestedBy: "patient-fixture",
      reportType: "guideline",
      reportId: "report-fixture",
      pdfR2Key: "report.pdf",
      language: "es",
      queuedAt: Date.now() - 1000,
    });
    await persistReportEmailDelivery(context.env, message);
    if (phase === "expired")
      await context.db.update(emailNotifications).set({
        status: "processing",
        retryCount: 1,
        leaseExpiresAt: new Date(Date.now() - 1000),
        leaseToken: "abandoned",
      });
    await recoverReportEmails(context.env, createLogger("test"));
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      attachments: [
        expect.objectContaining({
          filename: "guideline-report-fixture.pdf",
          type: "application/pdf",
        }),
      ],
    });
    expect(await context.db.query.emailNotifications.findFirst()).toMatchObject(
      {
        status: "sent",
        providerMessageId: "receipt",
        retryCount: phase === "expired" ? 2 : 1,
      },
    );
    await recoverReportEmails(context.env, createLogger("test"));
    expect(send).toHaveBeenCalledOnce();
  },
);
it.each(["receipt write", "unknown acceptance"])(
  "preserves the attachment submission across %s",
  async (interruption) => {
    const send = vi.fn(async () => {
      if (interruption === "unknown acceptance")
        throw new Error("connection closed");
      return { messageId: "attachment-receipt" };
    });
    Object.assign(context.env, { EMAIL: { send } });
    await context.env.R2.put("report.pdf", "PDF");
    const message = createReportEmailQueueMessage({
      to: "doctor@example.test",
      patientId: "patient-fixture",
      requestedBy: "patient-fixture",
      reportType: "guideline",
      reportId: "report-fixture",
      pdfR2Key: "report.pdf",
      language: "en",
      queuedAt: Date.now() - 1000,
    });
    await persistReportEmailDelivery(context.env, message);
    await context.env.DB.exec(
      "CREATE TRIGGER prevent_sent BEFORE UPDATE OF status ON email_notifications WHEN NEW.status='sent' BEGIN SELECT RAISE(ABORT,'injected'); END;",
    );
    try {
      await recoverReportEmails(context.env, createLogger("test"));
    } finally {
      await context.env.DB.exec("DROP TRIGGER prevent_sent");
    }
    await recoverReportEmails(context.env, createLogger("test"));
    expect(send).toHaveBeenCalledOnce();
    expect(await context.db.query.emailNotifications.findFirst()).toMatchObject(
      interruption === "receipt write"
        ? { status: "sent", providerMessageId: "attachment-receipt" }
        : {
            status: "submitting",
            providerMessageId: null,
            lastError: "provider_submission_unconfirmed",
          },
    );
  },
);
it("keeps a provider failure pending for bounded recovery and preserves its language", async () => {
  Object.assign(context.env, {
    EMAIL: {
      send: vi.fn().mockRejectedValue(
        Object.assign(new Error("temporary"), {
          code: "E_DAILY_LIMIT_EXCEEDED",
        }),
      ),
    },
  });
  await context.env.R2.put("report.pdf", "PDF");
  const message = createReportEmailQueueMessage({
    to: "doctor@example.test",
    patientId: "patient-fixture",
    requestedBy: "patient-fixture",
    reportType: "guideline",
    reportId: "report-fixture",
    pdfR2Key: "report.pdf",
    language: "es",
    queuedAt: Date.now() - 1000,
  });
  await persistReportEmailDelivery(context.env, message);
  await recoverReportEmails(context.env, createLogger("test"));
  expect(await context.db.query.emailNotifications.findFirst()).toMatchObject({
    status: "pending",
    retryCount: 1,
  });
  await context.db
    .update(emailNotifications)
    .set({ retryCount: 4, scheduledAt: new Date(Date.now() - 1000) })
    .where(eq(emailNotifications.id, `report-email:${message.traceId}`));
  await recoverReportEmails(context.env, createLogger("test"));
  expect(await context.db.query.emailNotifications.findFirst()).toMatchObject({
    status: "failed",
    retryCount: 5,
  });
});

it("retires malformed durable payloads without repeatedly consuming recovery pages", async () => {
  const now = new Date();
  const send = vi.fn();
  Object.assign(context.env, { EMAIL: { send } });
  await context.db.insert(emailNotifications).values({
    id: "report-email:invalid",
    to: "doctor@example.test",
    subject: "Report",
    template: "report_email",
    data: "{}",
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
  await recoverReportEmails(context.env, createLogger("test"));
  const row = await context.db.query.emailNotifications.findFirst();
  expect(row).toMatchObject({
    status: "failed",
    lastError: "invalid_report_email_payload",
    retryCount: 0,
  });
  await recoverReportEmails(context.env, createLogger("test"));
  expect(await context.db.query.emailNotifications.findFirst()).toEqual(row);
  expect(send).not.toHaveBeenCalled();
});
