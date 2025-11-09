import { randomUUID } from "node:crypto";

import type { ApiWorkerEnv } from "@workers/api";
import { assertPaymentQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import adminDefaults from "~/lib/auth/admin-defaults.json";
import {
  paymentBatches,
  paymentBatchItems,
  rewardLedgerEntries,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

const PATIENT_ID = "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ";
const CAMPAIGN_ID = "campaign_001";
const CONSENT_ID = "consent_001";
const ADMIN_ID = adminDefaults.id;

describe("api payments", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let env: ApiWorkerEnv;
  let dispose: () => void;
  let apiWorker: typeof import("@workers/api").default;

  beforeAll(async () => {
    context = await createTestContext();
    dispose = context.dispose;
    env = {
      ...context.env,
      DOCUMENT_QUEUE: context.queues.document,
      AI_QUEUE: context.queues.ai,
      PAYMENT_QUEUE: context.queues.payment,
      ALLOWED_ORIGINS: "http://localhost:5173",
      API_AUTH_TOKEN:
        "X8Upas+vjmlOHl/LrUDpjywpapo6fOgKFAzO6TH4pfrfUxTp5tqTLxH6Gy3FAfQS",
    };
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = env;
    ({ default: apiWorker } = await import("@workers/api"));
  });

  afterAll(() => {
    dispose?.();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
  });

  it("creates a payment batch and enqueues reconciliation", async () => {
    const ledgerId = randomUUID();
    const now = new Date();
    await context.db.insert(rewardLedgerEntries).values({
      id: ledgerId,
      patientId: PATIENT_ID,
      campaignId: CAMPAIGN_ID,
      consentId: CONSENT_ID,
      entryType: "sign-up-bonus",
      status: "pending",
      amountCents: 1500,
      currency: "USD",
      reference: null,
      notes: null,
      createdAt: now,
      updatedAt: now,
    });

    const request = new Request("https://api.test/v1/payments/batches", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization:
          "Bearer X8Upas+vjmlOHl/LrUDpjywpapo6fOgKFAzO6TH4pfrfUxTp5tqTLxH6Gy3FAfQS",
      },
      body: JSON.stringify({
        campaignId: CAMPAIGN_ID,
        submittedBy: ADMIN_ID,
      }),
    });

    const response = await apiWorker.fetch(
      request,
      env,
      createExecutionContext(),
    );
    expect(response.status).toBe(201);
    const body = (await response.json()) as {
      batchId: string;
      queued: boolean;
      itemCount: number;
    };
    expect(body.batchId).toBeDefined();
    expect(body.itemCount).toBe(1);
    expect(body.queued).toBe(true);

    const [batch] = await context.db
      .select()
      .from(paymentBatches)
      .where(eq(paymentBatches.id, body.batchId));
    expect(batch?.status).toBe("pending");

    const items = await context.db
      .select()
      .from(paymentBatchItems)
      .where(eq(paymentBatchItems.batchId, body.batchId));
    expect(items).toHaveLength(1);
    expect(items[0]?.ledgerEntryId).toBe(ledgerId);

    const messages = context.queues.payment.drain();
    expect(messages).toHaveLength(1);
    const queuedMessage = assertPaymentQueueMessage(messages[0]);
    expect(queuedMessage.batchId).toBe(body.batchId);
    expect(queuedMessage.processor).toBe("tango");
    expect(queuedMessage.submittedBy).toBe(ADMIN_ID);

    await context.db
      .delete(paymentBatches)
      .where(eq(paymentBatches.id, body.batchId));
  });
});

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
