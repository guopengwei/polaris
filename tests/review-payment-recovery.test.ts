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
import {
  integrationDeadLetters,
  paymentBatches,
  paymentBatchItems,
} from "~/lib/database/schema";
import { resetPaymentWorkerFixture } from "./utils/payout-receipt";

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

function createMessageBatch<T>(items: T[], attempts = 0): MessageBatch<T> {
  return {
    queue: "polaris-payments",
    messages: items.map((body) => ({
      id: randomUUID(),
      timestamp: new Date(),
      attempts,
      body,
      ack: vi.fn(),
      retry: vi.fn(),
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

describe("payments worker", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let env: PaymentWorkerEnv;
  let paymentModule: PaymentWorkerModule["default"];
  let dispose: () => void;
  let originalFetch: typeof fetch | undefined;

  beforeAll(async () => {
    context = await createTestContext({ seedUnsettledResearchRewards: true });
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
        submissionLeaseExpiresAt: null,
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
    await resetPaymentWorkerFixture(db, ADMIN_ID);
    await db.delete(integrationDeadLetters).run();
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
    expect(
      (options?.headers as Record<string, string>)?.["Idempotency-Key"],
    ).toBe("payment-batch:batch_001");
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

  it("retries when the batch is already leased for submission", async () => {
    const leaseExpiresAt = new Date(Date.now() + 2 * 60_000);
    await context.db
      .update(paymentBatches)
      .set({
        status: "submitting",
        submissionLeaseExpiresAt: leaseExpiresAt,
        updatedAt: new Date(),
      })
      .where(eq(paymentBatches.id, "batch_001"));

    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const queueMessage = createPaymentQueueMessage({
      batchId: "batch_001",
      processor: "tango-card",
      submittedBy: ADMIN_ID,
    });
    const batch = createMessageBatch([queueMessage], 2);
    const execution = createExecutionContext();

    await paymentModule.queue(batch, env, execution);
    await execution.flush();

    const [message] = batch.messages;
    expect(message?.ack).not.toHaveBeenCalled();
    expect(message?.retry).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("marks exhausted retryable failures as failed and writes a dead letter", async () => {
    await context.db
      .update(paymentBatches)
      .set({ retryAttempts: 4 })
      .where(eq(paymentBatches.id, "batch_001"));
    env.PAYMENT_PROVIDER_BASE_URL = "https://payments.example";
    env.PAYMENT_PROVIDER_API_KEY = "test-provider-token";

    globalThis.fetch = vi.fn(async () => {
      return new Response(JSON.stringify({ message: "upstream unavailable" }), {
        status: 503,
        headers: { "content-type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const queueMessage = createPaymentQueueMessage({
      batchId: "batch_001",
      processor: "tango-card",
      submittedBy: ADMIN_ID,
    });
    const batch = createMessageBatch([queueMessage], 5);
    const execution = createExecutionContext();

    await paymentModule.queue(batch, env, execution);
    await execution.flush();

    const [message] = batch.messages;
    expect(message?.ack).toHaveBeenCalledTimes(1);
    expect(message?.retry).not.toHaveBeenCalled();

    const [updatedBatch] = await context.db
      .select()
      .from(paymentBatches)
      .where(eq(paymentBatches.id, "batch_001"));
    expect(updatedBatch?.status).toBe("failed");
    expect(updatedBatch?.submissionLeaseExpiresAt).toBeNull();

    const batchItems = await context.db
      .select()
      .from(paymentBatchItems)
      .where(eq(paymentBatchItems.batchId, "batch_001"));
    expect(batchItems.every((item) => item.status === "failed")).toBe(true);

    const deadLetters = await context.db.select().from(integrationDeadLetters);
    expect(deadLetters).toHaveLength(1);
    expect(deadLetters[0]?.queueName).toBe("polaris-payments");
  });
  it("repairs pending children of a submitted parent", async () => {
    await context.db
      .update(paymentBatches)
      .set({ status: "submitted", submittedAt: new Date() })
      .where(eq(paymentBatches.id, "batch_001"));
    const itemsBefore = await context.db
      .select()
      .from(paymentBatchItems)
      .where(eq(paymentBatchItems.batchId, "batch_001"));
    expect(itemsBefore.length).toBeGreaterThan(0);
    const batch = createMessageBatch(
      [
        createPaymentQueueMessage({
          batchId: "batch_001",
          processor: "tango-card",
          submittedBy: ADMIN_ID,
        }),
      ],
      2,
    );
    await paymentModule.queue(batch, env, createExecutionContext());
    expect(batch.messages[0]?.ack).toHaveBeenCalledOnce();
    const itemsAfter = await context.db
      .select()
      .from(paymentBatchItems)
      .where(eq(paymentBatchItems.batchId, "batch_001"));
    expect(itemsAfter.every((item) => item.status === "processing")).toBe(true);
  });

  it("does not acknowledge before terminal persistence succeeds", async () => {
    await context.db
      .update(paymentBatches)
      .set({ retryAttempts: 4 })
      .where(eq(paymentBatches.id, "batch_001"));
    env.PAYMENT_PROVIDER_BASE_URL = "https://payments.example";
    env.PAYMENT_PROVIDER_API_KEY = "test-provider-token";
    globalThis.fetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ message: "unavailable" }), {
          status: 503,
        }),
    ) as typeof fetch;
    const prepare = env.DB.prepare.bind(env.DB);
    let batchUpdates = 0;
    const spy = vi.spyOn(env.DB, "prepare").mockImplementation((query) => {
      if (query.startsWith('update "payment_batches"') && ++batchUpdates === 3)
        throw new Error("injected dead-letter persistence failure");
      return prepare(query);
    });
    const batch = createMessageBatch(
      [
        createPaymentQueueMessage({
          batchId: "batch_001",
          processor: "tango-card",
          submittedBy: ADMIN_ID,
        }),
      ],
      5,
    );
    try {
      await expect(
        paymentModule.queue(batch, env, createExecutionContext()),
      ).rejects.toThrow();
    } finally {
      spy.mockRestore();
    }
    expect(batchUpdates).toBe(3);
    expect(batch.messages[0]?.ack).not.toHaveBeenCalled();
    expect(batch.messages[0]?.retry).not.toHaveBeenCalled();
    expect(
      (
        await context.db.query.paymentBatches.findFirst({
          where: eq(paymentBatches.id, "batch_001"),
        })
      )?.status,
    ).toBe("failed");
    expect(await context.db.select().from(integrationDeadLetters)).toHaveLength(
      1,
    );
  });
});
