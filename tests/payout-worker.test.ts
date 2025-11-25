import { randomUUID } from "node:crypto";
import { createPaymentQueueMessage } from "@workers/shared/queues";
import { inArray } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import adminDefaults from "~/lib/auth/admin-defaults.json";
import {
  dataCampaigns,
  integrationDeadLetters,
  patientConsents,
  paymentBatches,
  paymentBatchItems,
  rewardLedgerEntries,
  user,
} from "~/lib/database/schema";
import * as paymentBatchService from "~/lib/services/payment-batches.server";
import { createTestContext } from "./utils/test-env";

type PayoutWorkerModule = typeof import("@workers/payouts");
type PayoutWorkerEnv = import("@workers/payouts").PayoutWorkerEnv;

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

describe("payout worker automation", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let env: PayoutWorkerEnv;
  let payoutModule: PayoutWorkerModule["default"];
  let dispose: () => void;

  beforeAll(async () => {
    context = await createTestContext();
    dispose = context.dispose;
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env;
    env = context.env as PayoutWorkerEnv;
    payoutModule = (await import("@workers/payouts")).default;
  });

  afterAll(() => {
    dispose?.();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    await context.db.delete(paymentBatchItems).run();
    await context.db.delete(paymentBatches).run();
    await context.db.delete(rewardLedgerEntries).run();
    await context.db.delete(user).run();
    await context.db.delete(integrationDeadLetters).run();
    context.queues.payment.drain();
    context.metrics.drain();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function seedPendingLedger({
    campaignId = randomUUID(),
    count = 2,
  }: {
    campaignId?: string;
    count?: number;
  }) {
    const patientId = randomUUID();
    const consentId = `${campaignId}-consent`;
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Automated Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(dataCampaigns).values({
      id: campaignId,
      title: "Automated Reward Campaign",
      description: "Used for payout worker tests",
      campaignType: "academic",
      organizationName: "Automation Org",
      rewardType: "gift_card",
      rewardAmountCents: 1000,
      rewardCurrency: "USD",
      startDate: now.toISOString(),
      endDate: null,
      status: "active",
      eligibilityCriteria: "Mock cohort",
      dataSnapshotVersion: "v1",
      metadata: null,
      createdBy: null,
      approvedBy: null,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientConsents).values({
      id: consentId,
      patientId,
      campaignId,
      consentGiven: true,
      consentDate: now,
      consentFormVersion: "v1",
      payloadHash: null,
      metadata: null,
      revokedAt: null,
      revokeReason: null,
      ipAddress: null,
      userAgent: null,
      createdAt: now,
      updatedAt: now,
    });

    for (let index = 0; index < count; index += 1) {
      await context.db.insert(rewardLedgerEntries).values({
        id: `${campaignId}-${index}`,
        patientId,
        campaignId,
        consentId,
        entryType: "payout",
        status: "pending",
        amountCents: 1000,
        currency: "USD",
        reference: null,
        notes: null,
        createdAt: now,
        updatedAt: now,
      });
    }
    return { campaignId, patientId };
  }

  it("creates payment batches for pending campaigns", async () => {
    const { campaignId } = await seedPendingLedger({});
    env.PAYMENT_AUTOMATION_USER_ID = adminDefaults.id;
    env.PAYMENT_AUTOMATION_PROCESSOR = "tango";

    const createBatchSpy = vi
      .spyOn(paymentBatchService, "createPaymentBatchForCampaign")
      .mockImplementation(async (options) => {
        await context.queues.payment.send(
          createPaymentQueueMessage({
            batchId: "automated-batch",
            processor: options.processor,
            submittedBy: options.submittedBy,
          }),
        );
        return {
          status: "created",
          batchId: "automated-batch",
          itemCount: 2,
          queued: true,
        };
      });

    const controller = {
      scheduledTime: Date.now(),
    } as ScheduledController;
    const execution = createExecutionContext();

    await payoutModule.scheduled(controller, env, execution);
    await execution.flush();

    const queueMessages = context.queues.payment.drain();
    expect(queueMessages).toHaveLength(1);
    const payload = queueMessages[0] as ReturnType<
      typeof createPaymentQueueMessage
    >;
    expect(payload.batchId).toBe("automated-batch");
    expect(payload.processor).toBe("tango");

    expect(createBatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ campaignId }),
    );
  });

  it("records dead letters and continues when batch creation fails", async () => {
    const { campaignId } = await seedPendingLedger({});
    env.PAYMENT_AUTOMATION_USER_ID = adminDefaults.id;
    env.PAYMENT_AUTOMATION_PROCESSOR = "tango";

    const createBatchSpy = vi
      .spyOn(paymentBatchService, "createPaymentBatchForCampaign")
      .mockRejectedValueOnce(new Error("processor down"));

    const controller = {
      scheduledTime: Date.now(),
    } as ScheduledController;
    const execution = createExecutionContext();

    await expect(
      payoutModule.scheduled(controller, env, execution),
    ).rejects.toThrow("Failed to create payout batches");
    await execution.flush();

    const deadLetters = await context.db
      .select()
      .from(integrationDeadLetters)
      .where(inArray(integrationDeadLetters.queueName, ["polaris-payouts"]));
    expect(deadLetters).toHaveLength(1);
    expect(deadLetters[0]?.payload).toContain(campaignId);
    expect(createBatchSpy).toHaveBeenCalled();
  });
});
