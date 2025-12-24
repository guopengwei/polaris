import { randomUUID } from "node:crypto";
import { createPaymentQueueMessage } from "@workers/shared/queues";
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
import adminDefaults from "~/lib/auth/admin-defaults.json";
import { paymentBatches, paymentBatchItems } from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

type PaymentWorkerModule = typeof import("@workers/payments");
type PaymentWorkerEnv = import("@workers/payments").PaymentWorkerEnv;

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const context: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {},
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return context;
}

const ADMIN_ID = adminDefaults.id;

function createMessageBatch<T>(items: T[]): MessageBatch<T> {
  return {
    queue: "polaris-payments",
    messages: items.map((body) => ({
      id: randomUUID(),
      timestamp: new Date(),
      attempts: 0,
      body,
      ack: vi.fn(),
      retry: vi.fn(),
    })),
    ackAll() {},
    retryAll() {},
  } as MessageBatch<T>;
}

describe("payments worker", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let env: PaymentWorkerEnv;
  let paymentModule: PaymentWorkerModule["default"];
  let dispose: () => void;
  let originalFetch: typeof fetch | undefined;

  beforeAll(async () => {
    context = await createTestContext();
    dispose = context.dispose;
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    env = context.env as PaymentWorkerEnv;
    paymentModule = (await import("@workers/payments")).default;
    originalFetch = globalThis.fetch;
  });

  beforeEach(async () => {
    // reset batch state
    const db = context.db;
    const now = new Date();
    await db
      .update(paymentBatches)
      .set({
        status: "pending",
        submittedAt: null,
        retryAttempts: 0,
        updatedAt: now,
      })
      .where(eq(paymentBatches.id, "batch_001"));
    await db
      .update(paymentBatchItems)
      .set({
        status: "pending",
        errorCode: null,
        errorMessage: null,
        updatedAt: now,
      })
      .where(eq(paymentBatchItems.batchId, "batch_001"));
    context.metrics.drain();
  });

  afterAll(() => {
    dispose?.();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    if (originalFetch) {
      globalThis.fetch = originalFetch;
    }
  });

  it("processes a payment batch and records metrics", async () => {
    env.PAYMENT_PROVIDER_BASE_URL = "https://payments.example";
    env.PAYMENT_PROVIDER_API_KEY = "test-provider-token";

    const fetchMock = vi.fn<
      (endpoint: string, options?: RequestInit) => Promise<Response>
    >(async (_endpoint, _options) => {
      return new Response(
        JSON.stringify({ status: "submitted", reference: "ref-001" }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const queueMessage = createPaymentQueueMessage({
      batchId: "batch_001",
      processor: "tango-card",
      submittedBy: ADMIN_ID,
    });
    const batch = createMessageBatch([queueMessage]);
    const execution = createExecutionContext();

    await paymentModule.queue(batch, env, execution);
    await execution.flush();

    expect(fetchMock).toHaveBeenCalled();
    const [message] = batch.messages;
    expect(message).toBeDefined();
    expect(message?.ack).toHaveBeenCalledTimes(1);
    expect(message?.retry).not.toHaveBeenCalled();

    const [updatedBatch] = await context.db
      .select()
      .from(paymentBatches)
      .where(eq(paymentBatches.id, "batch_001"));
    expect(updatedBatch?.status).toBe("submitted");
    expect(updatedBatch?.submittedAt).not.toBeNull();

    const metrics = context.metrics.drain();
    expect(metrics.length).toBeGreaterThan(0);

    const call = fetchMock.mock.calls[0];
    expect(call).toBeDefined();
    if (!call) {
      throw new Error("fetch mock was not called");
    }
    const [endpoint, options] = call;
    expect(endpoint).toBe("https://payments.example/batches");
    expect((options?.headers as Record<string, string>)?.Authorization).toBe(
      "Bearer test-provider-token",
    );
    expect((options?.headers as Record<string, string>)?.["content-type"]).toBe(
      "application/json",
    );
  });

  it("acknowledges non-retryable failures without provider config", async () => {
    env.PAYMENT_PROVIDER_BASE_URL = "";

    const queueMessage = createPaymentQueueMessage({
      batchId: "batch_001",
      processor: "tango-card",
      submittedBy: ADMIN_ID,
    });
    const batch = createMessageBatch([queueMessage]);
    const execution = createExecutionContext();

    await paymentModule.queue(batch, env, execution);
    await execution.flush();

    const [message] = batch.messages;
    expect(message).toBeDefined();
    expect(message?.ack).toHaveBeenCalledTimes(1);
    expect(message?.retry).not.toHaveBeenCalled();
  });

  it("acknowledges non-retryable failures without provider API key", async () => {
    env.PAYMENT_PROVIDER_BASE_URL = "https://payments.example";
    env.PAYMENT_PROVIDER_API_KEY = "";

    const queueMessage = createPaymentQueueMessage({
      batchId: "batch_001",
      processor: "tango-card",
      submittedBy: ADMIN_ID,
    });
    const batch = createMessageBatch([queueMessage]);
    const execution = createExecutionContext();

    await paymentModule.queue(batch, env, execution);
    await execution.flush();

    const [message] = batch.messages;
    expect(message).toBeDefined();
    expect(message?.ack).toHaveBeenCalledTimes(1);
    expect(message?.retry).not.toHaveBeenCalled();
  });
});
