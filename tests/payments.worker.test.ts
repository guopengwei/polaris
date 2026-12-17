import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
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
  dataExports,
  integrationDeadLetters,
  paymentBatches,
  paymentBatchItems,
  paymentRecords,
  rewardLedgerEntries,
} from "~/lib/database/schema";
import { loadMigrations } from "./utils/migration-runner";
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
        metadata: null,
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
    expect(JSON.parse(String(options?.body)).orders).toEqual([
      {
        paymentId: "payrec_001",
        rewardType: "gift_card",
        amountCents: 5000,
        currency: "USD",
      },
    ]);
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

  it.each([
    ["empty receipt", () => Response.json({})],
    [
      "unknown status",
      () => Response.json({ status: "queued", reference: "ref-001" }),
    ],
    ["missing reference", () => Response.json({ status: "reconciled" })],
    ["non-JSON receipt", () => new Response("not-json")],
    [
      "transport outcome unknown",
      () => {
        throw new TypeError("connection lost");
      },
    ],
  ])(
    "holds %s for reconciliation without resubmission",
    async (_label, receipt) => {
      env.PAYMENT_PROVIDER_BASE_URL = "https://payments.example";
      env.PAYMENT_PROVIDER_API_KEY = "test-provider-token";
      const fetchMock = vi.fn(async () => receipt());
      globalThis.fetch = fetchMock;
      const payload = createPaymentQueueMessage({
        batchId: "batch_001",
        processor: "tango-card",
        submittedBy: ADMIN_ID,
      });
      const execution = createExecutionContext();
      for (const tryNumber of [1, 2]) {
        const batch = createMessageBatch([payload], tryNumber);
        await paymentModule.queue(batch, env, execution);
        expect(batch.messages[0]?.ack).toHaveBeenCalledOnce();
        expect(batch.messages[0]?.retry).not.toHaveBeenCalled();
      }
      await execution.flush();
      expect(fetchMock).toHaveBeenCalledOnce();
      const row = await context.db.query.paymentBatches.findFirst({
        where: eq(paymentBatches.id, "batch_001"),
      });
      expect(row?.status).toBe("reconciliation_required");
      expect(row?.submittedAt).toBeNull();
      expect(JSON.parse(row?.metadata ?? "{}").submission.idempotencyKey).toBe(
        "payment-batch:batch_001",
      );
      const items = await context.db.query.paymentBatchItems.findMany({
        where: eq(paymentBatchItems.batchId, "batch_001"),
      });
      expect(items.length).toBeGreaterThan(0);
      expect(items.every(({ status }) => status === "pending")).toBe(true);
    },
  );

  it("projects a reconciled batch to the patient and admin records, including replay of older pending rows", async () => {
    const { db } = context;
    const resetProjections = async () => {
      await db
        .update(rewardLedgerEntries)
        .set({ status: "pending", exportId: "export_001" })
        .where(eq(rewardLedgerEntries.id, "reward_001"));
      await db
        .update(dataExports)
        .set({ paymentStatus: "pending" })
        .where(eq(dataExports.id, "export_001"));
      await db
        .update(paymentRecords)
        .set({ status: "pending", processedAt: null, reference: null })
        .where(eq(paymentRecords.id, "payrec_001"));
      await db
        .update(paymentBatchItems)
        .set({ status: "pending" })
        .where(eq(paymentBatchItems.id, "batch_item_001"));
    };
    await resetProjections();
    env.PAYMENT_PROVIDER_API_KEY = "test-key";
    env.PAYMENT_PROVIDER_BASE_URL = "https://payments.example";
    const provider = vi.fn(async () =>
      Response.json({ status: "reconciled", reference: "confirmed" }),
    );
    globalThis.fetch = provider;
    const message = createPaymentQueueMessage({
      batchId: "batch_001",
      processor: "tango-card",
      submittedBy: ADMIN_ID,
    });
    for (let turn = 0; turn < 2; turn++) {
      if (turn === 1) await resetProjections();
      const batch = createMessageBatch([message]);
      await paymentModule.queue(batch, env, createExecutionContext());
      expect(batch.messages[0]?.ack).toHaveBeenCalledOnce();
      const batchRecord = await db.query.paymentBatches.findFirst({
        where: eq(paymentBatches.id, "batch_001"),
      });
      const record = await db.query.paymentRecords.findFirst({
        where: eq(paymentRecords.id, "payrec_001"),
      });
      expect(record).toMatchObject({
        status: "completed",
        reference: "confirmed",
        processedAt: batchRecord?.updatedAt,
      });
      expect(
        await db.query.rewardLedgerEntries.findFirst({
          where: eq(rewardLedgerEntries.id, "reward_001"),
        }),
      ).toMatchObject({ status: "completed" });
      expect(
        await db.query.dataExports.findFirst({
          where: eq(dataExports.id, "export_001"),
        }),
      ).toMatchObject({ paymentStatus: "paid" });
      expect(
        await db.query.paymentBatchItems.findFirst({
          where: eq(paymentBatchItems.id, "batch_item_001"),
        }),
      ).toMatchObject({ status: "completed" });
    }
    expect(provider).toHaveBeenCalledOnce();
  });

  it.each([
    ["insufficient funds for confidential-person", "insufficient_funds"],
    [
      JSON.stringify({
        error: { code: "invalid_recipient", message: "confidential-person" },
      }),
      "invalid_recipient",
    ],
    ["unrecognized confidential-person", "unclassified_provider_error"],
  ])(
    "projects a failed payout and retains only a diagnostic category",
    async (body, category) => {
      await context.db
        .update(rewardLedgerEntries)
        .set({ status: "pending" })
        .where(eq(rewardLedgerEntries.id, "reward_001"));
      await context.db
        .update(paymentRecords)
        .set({ status: "pending" })
        .where(eq(paymentRecords.id, "payrec_001"));
      env.PAYMENT_PROVIDER_BASE_URL = "https://payments.example";
      env.PAYMENT_PROVIDER_API_KEY = "test-key";
      globalThis.fetch = vi.fn(async () => new Response(body, { status: 422 }));
      const message = createPaymentQueueMessage({
        batchId: "batch_001",
        processor: "tango-card",
        submittedBy: ADMIN_ID,
      });
      const batch = createMessageBatch([message]);
      await paymentModule.queue(batch, env, createExecutionContext());
      expect(batch.messages[0]?.ack).toHaveBeenCalledOnce();
      const deadLetter =
        await context.db.query.integrationDeadLetters.findFirst();
      expect(deadLetter?.lastError).toContain(`(422): ${category}`);
      expect(deadLetter?.lastError).not.toContain("confidential-person");
      const parent = await context.db.query.paymentBatches.findFirst({
        where: eq(paymentBatches.id, "batch_001"),
      });
      expect(parent?.metadata).not.toContain("confidential-person");
      expect(
        await context.db.query.rewardLedgerEntries.findFirst({
          where: eq(rewardLedgerEntries.id, "reward_001"),
        }),
      ).toMatchObject({ status: "failed" });
      expect(
        await context.db.query.paymentRecords.findFirst({
          where: eq(paymentRecords.id, "payrec_001"),
        }),
      ).toMatchObject({ status: "failed" });
    },
  );

  it("holds a queued order after a signed obligation mismatch", async () => {
    await context.db
      .update(paymentRecords)
      .set({ amountCents: 999 })
      .where(eq(paymentRecords.id, "payrec_001"));
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const batch = createMessageBatch([
      createPaymentQueueMessage({
        batchId: "batch_001",
        processor: "tango-card",
        submittedBy: ADMIN_ID,
      }),
    ]);
    await paymentModule.queue(batch, env, createExecutionContext());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(
      (
        await context.db.query.paymentBatches.findFirst({
          where: eq(paymentBatches.id, "batch_001"),
        })
      )?.status,
    ).toBe("reconciliation_required");
    await context.db
      .update(paymentRecords)
      .set({ amountCents: 5000 })
      .where(eq(paymentRecords.id, "payrec_001"));
  });
  it.each(["url", "api-key"] as const)(
    "resumes the same payout after local %s configuration is restored",
    async (missing) => {
      env.PAYMENT_PROVIDER_BASE_URL =
        missing === "url" ? "" : "https://payments.example";
      env.PAYMENT_PROVIDER_API_KEY =
        missing === "api-key" ? "" : "test-provider-token";
      const fetchMock = vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              status: "submitted",
              reference: "resumed-provider-reference",
            }),
          ),
      );
      globalThis.fetch = fetchMock as unknown as typeof fetch;
      const queueMessage = createPaymentQueueMessage({
        batchId: "batch_001",
        processor: "tango-card",
        submittedBy: ADMIN_ID,
      });
      const deferred = createMessageBatch([queueMessage]);
      const execution = createExecutionContext();
      await paymentModule.queue(deferred, env, execution);
      await execution.flush();
      expect(deferred.messages[0]?.ack).toHaveBeenCalledOnce();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(
        await context.db.query.paymentBatches.findFirst({
          where: eq(paymentBatches.id, "batch_001"),
        }),
      ).toMatchObject({ status: "pending", retryAttempts: 0 });
      expect(
        (await context.db.select().from(paymentBatchItems))
          .filter((item) => item.batchId === "batch_001")
          .map(({ status }) => status),
      ).toEqual(["pending"]);
      expect(
        await context.db.select().from(integrationDeadLetters),
      ).toHaveLength(0);

      env.PAYMENT_PROVIDER_BASE_URL = "https://payments.example";
      env.PAYMENT_PROVIDER_API_KEY = "test-provider-token";
      const resumed = createMessageBatch([queueMessage, queueMessage]);
      await paymentModule.queue(resumed, env, execution);
      await execution.flush();
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(
        await context.db.query.paymentBatches.findFirst({
          where: eq(paymentBatches.id, "batch_001"),
        }),
      ).toMatchObject({ status: "submitted" });
    },
  );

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
});

it("backfills an existing reconciled provider receipt without overwriting a terminal item", async () => {
  const database = new DatabaseSync(":memory:");
  try {
    const migrations = await loadMigrations();
    const index = migrations.findIndex(({ sql }) =>
      sql.includes("CREATE TRIGGER payment_batch_project_outcome"),
    );
    expect(index).toBeGreaterThan(0);
    for (const migration of migrations.slice(0, index))
      database.exec(migration.sql);
    database.exec(readFileSync("app/lib/database/seed.sql", "utf8"));
    database.exec(`UPDATE payment_batches SET status='reconciled', updated_at=12345 WHERE id='batch_001';
      UPDATE payment_batch_items SET status='failed' WHERE id='batch_item_002';`);
    const migration = migrations[index];
    if (!migration) throw Error("Missing payment outcome migration");
    database.exec(migration.sql);
    expect(
      database
        .prepare(
          "SELECT status, processed_at FROM payment_records WHERE id='payrec_001'",
        )
        .get(),
    ).toMatchObject({ status: "completed", processed_at: 12345 });
    expect(
      database
        .prepare(
          "SELECT status FROM reward_ledger_entries WHERE id='reward_001'",
        )
        .get(),
    ).toMatchObject({ status: "completed" });
    expect(
      database
        .prepare(
          "SELECT status FROM reward_ledger_entries WHERE id='reward_002'",
        )
        .get(),
    ).toMatchObject({ status: "failed" });
    expect(
      database
        .prepare(
          "SELECT status FROM payment_batch_items WHERE id='batch_item_002'",
        )
        .get(),
    ).toMatchObject({ status: "failed" });
  } finally {
    database.close();
  }
});
