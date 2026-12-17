import { randomUUID } from "node:crypto";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { queueReportFixture } from "./utils/report-mail-fixture";

vi.mock("~/lib/jobs/todo-reminders.server", () => ({
  processTodoReminders: vi.fn(),
}));

vi.mock("~/lib/jobs/process-email-notifications.server", () => ({
  processEmailNotifications: vi.fn(),
}));

import notificationWorker from "@workers/notifications";
import type { Env, SendEmailBinding } from "@workers/shared/bindings";
import {
  createReportEmailQueueMessage,
  type ReportEmailQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import {
  emailNotifications,
  guidelineAnalysisRuns,
  integrationDeadLetters,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import { es } from "~/lib/i18n/locales/es";
import { createTestContext } from "./utils/test-env";

const sendMock = vi.fn();

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const execution: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {
      // no-op in tests
    },
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };

  return execution;
}

function createMessageBatch(
  body: ReportEmailQueueMessage,
  options: { attempts: number; ack: () => void; retry: () => void },
): MessageBatch<ReportEmailQueueMessage> {
  return {
    queue: "polaris-notifications",
    messages: [
      {
        id: randomUUID(),
        timestamp: new Date(),
        attempts: options.attempts,
        body,
        ack: options.ack,
        retry: options.retry,
      },
    ],
    metadata: {
      metrics: {
        backlogCount: 1,
        backlogBytes: 0,
      },
    },
    ackAll() {},
    retryAll() {},
  } as MessageBatch<ReportEmailQueueMessage>;
}

describe("notifications worker report_email queue path", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      context.env as typeof context.env & {
        EMAIL?: SendEmailBinding;
        EMAIL_SENDER_NAME?: string;
        EMAIL_SENDER_ADDRESS?: string;
      }
    ).EMAIL = { send: sendMock };
    (
      context.env as Env & {
        EMAIL_SENDER_NAME?: string;
        EMAIL_SENDER_ADDRESS?: string;
      }
    ).EMAIL_SENDER_NAME = "Polaris Health";
    (
      context.env as Env & {
        EMAIL_SENDER_ADDRESS?: string;
      }
    ).EMAIL_SENDER_ADDRESS = "support@example.com";
  });

  afterAll(() => {
    context?.dispose();
  });

  beforeEach(async () => {
    sendMock.mockReset();
    await context.db.delete(integrationDeadLetters).run();
    await context.db.delete(emailNotifications).run();
  });

  it("fetches the PDF from R2 and sends a report email attachment", async () => {
    const pdfKey = "reports/patient-1/guideline/report-1.pdf";
    const pdfBytes = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]);
    await context.env.R2.put(pdfKey, pdfBytes);

    sendMock.mockResolvedValue({ messageId: "email-4" });

    const payload = createReportEmailQueueMessage({
      to: "doctor@example.com",
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfR2Key: pdfKey,
      requestedBy: "patient-1",
      fileName: "guideline-analysis-report-1.pdf",
    });
    await queueReportFixture(context, payload);

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(payload, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await notificationWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    expect(sendMock).toHaveBeenCalledOnce();

    const emailArgs = sendMock.mock.calls[0]?.[0] as {
      subject?: string;
      html?: string;
      text?: string;
      attachments?: Array<{
        filename: string;
        content: ArrayBuffer;
        type: string;
      }>;
    };

    expect(emailArgs.subject).toBe("Polaris Guideline Analysis Report");
    expect(emailArgs.html).toContain("<strong>Reference:</strong> report-1");
    expect(emailArgs.text).toContain("Reference: report-1");
    expect(emailArgs.attachments?.[0]).toMatchObject({
      filename: "guideline-analysis-report-1.pdf",
      type: "application/pdf",
    });
    expect(emailArgs.attachments?.[0]?.content).toBeInstanceOf(ArrayBuffer);
    expect(
      new Uint8Array(emailArgs.attachments?.[0]?.content ?? new ArrayBuffer(0)),
    ).toEqual(pdfBytes);

    const [emailNotification] = await context.db
      .select()
      .from(emailNotifications)
      .where(eq(emailNotifications.id, `report-email:${payload.traceId}`))
      .limit(1);

    expect(emailNotification?.status).toBe("sent");
    expect(emailNotification?.providerMessageId).toBe("email-4");
    expect(emailNotification?.retryCount).toBe(1);
  });

  it("uses a released queued locale", async () => {
    const pdfKey = "reports/patient-1/guideline/report-es.pdf";
    await context.env.R2.put(pdfKey, new Uint8Array([37, 80, 68, 70]));

    sendMock.mockResolvedValue({ messageId: "email-es" });

    const payload = createReportEmailQueueMessage({
      to: "doctor@example.com",
      language: "es",
      reportType: "guideline",
      reportId: "report-es",
      patientId: "patient-1",
      pdfR2Key: pdfKey,
      requestedBy: "patient-1",
    });
    await queueReportFixture(context, payload);

    const execution = createExecutionContext();
    await notificationWorker.queue(
      createMessageBatch(payload, {
        attempts: 1,
        ack: vi.fn(),
        retry: vi.fn(),
      }),
      context.env,
      execution,
    );
    await execution.flush();

    const emailArgs = sendMock.mock.calls.at(-1)?.[0] as {
      subject?: string;
      html?: string;
      text?: string;
    };

    expect(emailArgs.subject).toBe(es.dashboard.guidelines.printHeader.title);
    expect(emailArgs.html).toContain(
      `<strong>${es.common.reports.fields.reference}:</strong> report-es`,
    );
    expect(emailArgs.html).not.toContain("This message is in English");
    expect(emailArgs.text).toContain(
      `${es.common.reports.fields.reference}: report-es`,
    );
  });

  it("retries the message when the PDF object is missing", async () => {
    const payload = createReportEmailQueueMessage({
      to: "doctor@example.com",
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfR2Key: "reports/patient-1/guideline/missing.pdf",
      requestedBy: "patient-1",
    });
    await queueReportFixture(context, payload);

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(payload, { attempts: 2, ack, retry });
    const execution = createExecutionContext();

    await notificationWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledOnce();
    expect(sendMock).not.toHaveBeenCalled();

    const [emailNotification] = await context.db
      .select()
      .from(emailNotifications)
      .where(eq(emailNotifications.id, `report-email:${payload.traceId}`))
      .limit(1);

    expect(emailNotification?.status).toBe("pending");
    expect(emailNotification?.lastError).toContain("PDF object not found");
    expect(emailNotification?.retryCount).toBe(1);
  });

  it("does not resend a report email when the same queue message is redelivered", async () => {
    const pdfKey = "reports/patient-1/guideline/report-duplicate.pdf";
    await context.env.R2.put(pdfKey, new Uint8Array([1, 2, 3, 4]));
    sendMock.mockResolvedValue({ messageId: "email-dedupe" });

    const payload = createReportEmailQueueMessage({
      to: "doctor@example.com",
      reportType: "guideline",
      reportId: "report-2",
      patientId: "patient-1",
      pdfR2Key: pdfKey,
      requestedBy: "patient-1",
    });

    await queueReportFixture(context, payload);
    const firstBatch = createMessageBatch(payload, {
      attempts: 1,
      ack: vi.fn(),
      retry: vi.fn(),
    });
    await notificationWorker.queue(
      firstBatch,
      context.env,
      createExecutionContext(),
    );

    const secondBatch = createMessageBatch(payload, {
      attempts: 2,
      ack: vi.fn(),
      retry: vi.fn(),
    });
    await notificationWorker.queue(
      secondBatch,
      context.env,
      createExecutionContext(),
    );

    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(firstBatch.messages[0]?.ack).toHaveBeenCalledOnce();
    expect(secondBatch.messages[0]?.ack).toHaveBeenCalledOnce();
    expect(secondBatch.messages[0]?.retry).not.toHaveBeenCalled();
  });

  it("dead-letters terminal report email failures", async () => {
    const payload = createReportEmailQueueMessage({
      to: "doctor@example.com",
      reportType: "guideline",
      reportId: "report-3",
      patientId: "patient-1",
      pdfR2Key: "reports/patient-1/guideline/missing-terminal.pdf",
      requestedBy: "patient-1",
    });
    await queueReportFixture(context, payload);

    const ack = vi.fn();
    const retry = vi.fn();

    await context.db
      .update(emailNotifications)
      .set({ retryCount: 4 })
      .where(eq(emailNotifications.id, `report-email:${payload.traceId}`));
    const batch = createMessageBatch(payload, { attempts: 5, ack, retry });
    const execution = createExecutionContext();

    await notificationWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const [emailNotification] = await context.db
      .select()
      .from(emailNotifications)
      .where(eq(emailNotifications.id, `report-email:${payload.traceId}`))
      .limit(1);
    expect(emailNotification?.status).toBe("failed");
    expect(emailNotification?.retryCount).toBe(5);

    const deadLetters = await context.db.select().from(integrationDeadLetters);
    expect(deadLetters).toHaveLength(1);
    expect(deadLetters[0]?.queueName).toBe("polaris-notifications");
  });

  it.each([
    "deleted",
    "revoked",
    "changed PDF",
    "banned",
    "replaced destination",
    "upgraded distribution",
    "changed revision",
  ])("does not submit after %s", async (kind) => {
    const key = "reports/synthetic.pdf";
    const payload = createReportEmailQueueMessage({
      to: "doctor@example.test",
      reportType: "guideline",
      reportId: "report-new",
      patientId: "patient-1",
      pdfR2Key: key,
      requestedBy: kind === "revoked" ? "caregiver-123" : "patient-1",
    });
    const at = new Date();
    await context.env.R2.put(key, "Synthetic");
    const db = context.db;
    if (kind === "revoked") {
      await db
        .insert(user)
        .values([
          {
            id: "patient-1",
            name: "Pat",
            role: "patient",
            email: "fixture@example.test",
            emailVerified: true,
            createdAt: at,
            updatedAt: at,
          },
          {
            id: "caregiver-123",
            name: "Care",
            role: "caregiver_support",
            email: "helper@example.test",
            emailVerified: true,
            createdAt: at,
            updatedAt: at,
          },
        ])
        .onConflictDoNothing();
      await db.insert(patientCaregivers).values({
        id: "grant-test",
        patientId: "patient-1",
        caregiverId: "caregiver-123",
        status: "accepted",
        role: "manage",
        manageConfirmedAt: at,
        manageConfirmedBy: "patient-1",
        invitedAt: at,
        createdAt: at,
        updatedAt: at,
      });
    }
    await queueReportFixture(context, payload);
    if (kind === "deleted") await db.delete(emailNotifications);
    if (kind === "revoked")
      await db.update(patientCaregivers).set({ revokedAt: at });
    if (kind === "changed PDF")
      await context.env.R2.put(key, "Different length");
    if (kind === "changed revision")
      await db
        .update(guidelineAnalysisRuns)
        .set({ updatedAt: new Date(at.getTime() + 12000) });
    if (kind === "banned") await db.update(user).set({ banned: true });
    if (kind === "replaced destination")
      await db.update(emailNotifications).set({ to: "different@example.test" });
    const env =
      kind === "upgraded distribution"
        ? { ...context.env, ANALYSIS_REPORT_V2_GUIDELINE: "true" }
        : context.env;
    const ack = vi.fn();
    try {
      await notificationWorker.queue(
        createMessageBatch(payload, { attempts: 1, ack, retry: vi.fn() }),
        env as Env,
        createExecutionContext(),
      );
      expect(ack).toHaveBeenCalledOnce();
      expect(sendMock).not.toHaveBeenCalled();
      const notification = await db.query.emailNotifications.findFirst();
      if (kind === "deleted") expect(notification).toBeUndefined();
      else expect(notification?.status).toBe("cancelled");
    } finally {
      if (kind === "banned") await db.update(user).set({ banned: false });
    }
  });
});
