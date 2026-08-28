import { randomUUID } from "node:crypto";
import { markGuidelineJobCompleted } from "@workers/guideline/persistence";
import type { GuidelineRouteContext } from "@workers/guideline/shared";
import { createWorkerContext } from "@workers/shared/context";
import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  creditBalances,
  creditTransactions,
  guidelineJobs,
  jobPaymentRecords,
  user,
} from "~/lib/database/schema";
import { processJobPayment } from "~/lib/services/payment-gate.server";
import { createTestContext } from "./utils/test-env";

describe("not-applicable guideline payment", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  beforeEach(async () => {
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(creditTransactions).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(user).run();
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("completes and caches the empty result while refunding its reservation", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Expected empty guideline patient",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(creditBalances).values({
      userId: patientId,
      balance: CREDITS_PER_ANALYSIS,
      reservedBalance: 0,
      lifetimePurchased: CREDITS_PER_ANALYSIS,
      lifetimeUsed: 0,
      freeTrialUsed: 200,
      createdAt: now,
      updatedAt: now,
    });
    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "guideline_recommendation",
    );
    expect(payment.canProceed).toBe(true);
    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "recommendation",
      patientId,
      contextHash: "snapshot-hash-not-applicable",
      language: "en",
      status: "processing",
      attempts: 1,
      maxAttempts: 3,
      queuedAt: now,
      startedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const execution = {
      waitUntil() {},
      passThroughOnException() {},
    } as unknown as ExecutionContext;
    const routeContext = {
      ...createWorkerContext(
        "guideline-worker",
        new Request("https://guideline.internal/test"),
        context.env,
        execution,
      ),
      params: {},
    } as GuidelineRouteContext;
    const job = await context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, jobId),
    });
    if (!job) throw new Error("guideline job missing");

    await markGuidelineJobCompleted(
      routeContext,
      job,
      {
        result: {
          patientId,
          contextHash: "snapshot-hash-not-applicable",
          recommendations: [],
        },
      },
      "recommendation",
      "not_applicable",
    );

    await expect(
      context.db.query.guidelineJobs.findFirst({
        where: eq(guidelineJobs.id, jobId),
      }),
    ).resolves.toMatchObject({ status: "completed" });
    await expect(
      context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.jobId, jobId),
      }),
    ).resolves.toMatchObject({ paymentStatus: "refunded" });
    await expect(
      context.db.query.creditBalances.findFirst({
        where: eq(creditBalances.userId, patientId),
      }),
    ).resolves.toMatchObject({
      balance: CREDITS_PER_ANALYSIS,
      reservedBalance: 0,
    });
    const transactions = await context.db.query.creditTransactions.findMany({
      orderBy: asc(creditTransactions.createdAt),
    });
    expect(transactions.map((transaction) => transaction.type)).toEqual([
      "reservation",
      "refund",
    ]);
  });
});
