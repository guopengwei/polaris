import { Buffer } from "node:buffer";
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

const { resendSendMock } = vi.hoisted(() => ({
  resendSendMock: vi.fn(),
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: resendSendMock,
    };
  },
}));

vi.mock("~/lib/jobs/todo-reminders.server", () => ({
  processTodoReminders: vi.fn(),
}));

vi.mock("~/lib/jobs/process-email-notifications.server", () => ({
  processEmailNotifications: vi.fn(),
}));

import notificationWorker from "@workers/notifications";
import {
  createReportEmailQueueMessage,
  type ReportEmailQueueMessage,
} from "@workers/shared/queues";
import { createTestContext } from "./utils/test-env";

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
        RESEND_API_KEY?: string;
        EMAIL_SENDER_NAME?: string;
        EMAIL_SENDER_ADDRESS?: string;
      }
    ).RESEND_API_KEY = "test-resend-key";
    (
      context.env as typeof context.env & {
        EMAIL_SENDER_NAME?: string;
      }
    ).EMAIL_SENDER_NAME = "Polaris Health";
    (
      context.env as typeof context.env & {
        EMAIL_SENDER_ADDRESS?: string;
      }
    ).EMAIL_SENDER_ADDRESS = "support@example.com";
  });

  afterAll(() => {
    context?.dispose();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches the PDF from R2 and sends a report email attachment", async () => {
    const pdfKey = "reports/patient-1/guideline/report-1.pdf";
    const pdfBytes = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]);
    await context.env.R2.put(pdfKey, pdfBytes);

    resendSendMock.mockResolvedValue({
      data: { id: "email-1" },
      error: null,
    });

    const payload = createReportEmailQueueMessage({
      to: "doctor@example.com",
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfR2Key: pdfKey,
      requestedBy: "patient-1",
      fileName: "guideline-analysis-report-1.pdf",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(payload, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await notificationWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    expect(resendSendMock).toHaveBeenCalledOnce();

    const emailArgs = resendSendMock.mock.calls[0]?.[0] as {
      to: string;
      subject: string;
      attachments?: Array<{ filename: string; content: string }>;
    };

    expect(emailArgs.to).toBe("doctor@example.com");
    expect(emailArgs.subject).toContain("Guideline Analysis");
    expect(emailArgs.attachments).toHaveLength(1);
    expect(emailArgs.attachments?.[0]?.filename).toBe(
      "guideline-analysis-report-1.pdf",
    );

    const encoded = emailArgs.attachments?.[0]?.content ?? "";
    expect(Buffer.from(encoded, "base64")).toEqual(Buffer.from(pdfBytes));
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

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(payload, { attempts: 2, ack, retry });
    const execution = createExecutionContext();

    await notificationWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledOnce();
    expect(resendSendMock).not.toHaveBeenCalled();
  });
});
