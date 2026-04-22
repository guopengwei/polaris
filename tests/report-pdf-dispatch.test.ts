import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { describe, expect, it, vi } from "vitest";

type LoggerStub = {
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
};

function createQueueStub(sent: unknown[]) {
  const metrics = () => ({
    backlogCount: sent.length,
    backlogBytes: 0,
  });
  return {
    async metrics() {
      return metrics();
    },
    async send(body: unknown) {
      sent.push(body);
      return { metadata: { metrics: metrics() } };
    },
    async sendBatch(batch: Iterable<MessageSendRequest<unknown>>) {
      for (const item of batch) {
        sent.push(item.body);
      }
      return { metadata: { metrics: metrics() } };
    },
  } as Queue;
}

function createLoggerStub(): LoggerStub {
  return {
    info: vi.fn(),
    warn: vi.fn(),
  };
}

describe("report PDF queue dispatch", () => {
  it("enqueues a normalized report-pdf message", async () => {
    const sent: unknown[] = [];
    const logger = createLoggerStub();
    const queue = createQueueStub(sent);

    const enqueued = await enqueueReportPdfJob({
      queue,
      logger:
        logger as unknown as import("@workers/shared/logger").WorkerLogger,
      reportType: "guideline",
      reportId: "report_12345678",
      patientId: "patient_12345678",
      language: "zh_TW",
      traceId: "trace_12345678",
      metadata: { source: "guideline-worker" },
    });

    expect(enqueued).toBe(true);
    expect(sent.length).toBe(1);

    const payload = sent[0] as Record<string, unknown>;
    expect(payload.reportType).toBe("guideline");
    expect(payload.reportId).toBe("report_12345678");
    expect(payload.patientId).toBe("patient_12345678");
    expect(payload.language).toBe("zh-Hant");
    expect(payload.traceId).toBe("trace_12345678");
    expect(payload.version).toBe(1);

    expect(logger.info).toHaveBeenCalledOnce();
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it("returns false and warns when PDF queue is missing", async () => {
    const logger = createLoggerStub();

    const enqueued = await enqueueReportPdfJob({
      queue: undefined,
      logger:
        logger as unknown as import("@workers/shared/logger").WorkerLogger,
      reportType: "deep-search",
      reportId: "report_12345678",
      patientId: "patient_12345678",
      language: "en",
    });

    expect(enqueued).toBe(false);
    expect(logger.warn).toHaveBeenCalledOnce();
    expect(logger.info).not.toHaveBeenCalled();
  });
});
