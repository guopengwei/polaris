import { randomUUID } from "node:crypto";
import docWorker from "@workers/doc";
import { DocumentJobClaimDeferredError } from "@workers/doc/job-claim";
import { processDocumentRecoveryMessage } from "@workers/doc/recovery";
import { createDocumentRecoveryQueueMessage } from "@workers/shared/queues";
import { expect, it, vi } from "vitest";
import { createTestContext } from "./utils/test-env";

vi.mock("@workers/doc/recovery", () => ({
  processDocumentRecoveryMessage: vi.fn(),
}));

it("bounds active deliveries and retries a deferred job independently", async () => {
  const context = await createTestContext({ seed: false });
  const messages = Array.from({ length: 4 }, () => ({
    id: randomUUID(),
    attempts: 1,
    timestamp: new Date(),
    body: createDocumentRecoveryQueueMessage({
      jobId: randomUUID(),
      batchId: randomUUID(),
      patientId: randomUUID(),
      recoveredDocumentId: randomUUID(),
      pageCount: 2,
      priority: "standard",
      traceId: randomUUID(),
    }),
    ack: vi.fn(),
    retry: vi.fn(),
  }));
  const batch = {
    queue: "documents",
    messages,
    ackAll: vi.fn(),
    retryAll: vi.fn(),
    metadata: { metrics: { backlogCount: 4, backlogBytes: 0 } },
  };
  const execution: ExecutionContext = {
    waitUntil() {},
    passThroughOnException() {},
    props: {},
    abort() {},
    get exports(): never {
      throw new Error("unused");
    },
    get tracing(): never {
      throw new Error("unused");
    },
  };
  const env = { ...context.env, DOC_WORKER_CONCURRENCY: "2" };
  const gates = messages.map(() => {
    let resolve!: () => void;
    const promise = new Promise<void>((release) => {
      resolve = release;
    });
    return { promise, resolve };
  });
  let active = 0;
  let peak = 0;
  const completed: number[] = [];
  vi.mocked(processDocumentRecoveryMessage).mockImplementation(
    async (_env, payload) => {
      const index = messages.findIndex(
        ({ body }) => body.jobId === payload.jobId,
      );
      active += 1;
      peak = Math.max(peak, active);
      await gates[index]!.promise;
      active -= 1;
      completed.push(index);
      if (index === 1)
        throw new DocumentJobClaimDeferredError(
          "processing",
          new Date(Date.now() + 60000),
        );
    },
  );
  try {
    await docWorker.queue({ ...batch, messages: [] }, env, execution);
    expect(processDocumentRecoveryMessage).not.toHaveBeenCalled();
    const processing = docWorker.queue(batch, env, execution);
    try {
      await vi.waitFor(() =>
        expect(processDocumentRecoveryMessage).toHaveBeenCalledTimes(2),
      );
      gates[1]!.resolve();
      await vi.waitFor(() =>
        expect(processDocumentRecoveryMessage).toHaveBeenCalledTimes(3),
      );
      gates[2]!.resolve();
      await vi.waitFor(() =>
        expect(processDocumentRecoveryMessage).toHaveBeenCalledTimes(4),
      );
    } finally {
      for (const gate of gates) gate.resolve();
      await processing;
    }
    expect(peak).toBe(2);
    expect(completed.slice(0, 2)).toEqual([1, 2]);
    messages.forEach((message, index) => {
      expect(message.ack).toHaveBeenCalledTimes(index === 1 ? 0 : 1);
      expect(message.retry).toHaveBeenCalledTimes(index === 1 ? 1 : 0);
    });
  } finally {
    context.dispose();
  }
});
