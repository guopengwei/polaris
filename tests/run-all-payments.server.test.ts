import { randomUUID } from "node:crypto";
import {
  finalizeJobPayment as finalizeSharedJobPayment,
  refundJobPaymentRecord as refundSharedPaymentRecord,
} from "@workers/shared/payment";
import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  creditBalances,
  creditTransactions,
  jobPaymentRecords,
  user,
} from "~/lib/database/schema";
import { reserveRunAllPaymentsBatch } from "~/lib/services/run-all-payments.server";

import { createTestContext } from "./utils/test-env";

describe("reserveRunAllPaymentsBatch", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };
  const originalFreeTrialCredits = process.env.FREE_TRIAL_CREDITS;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    process.env.FREE_TRIAL_CREDITS = "200";
    await context.db.delete(creditTransactions).run();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(user).run();
  });

  afterAll(() => {
    if (originalFreeTrialCredits == null) {
      Reflect.deleteProperty(process.env, "FREE_TRIAL_CREDITS");
    } else {
      process.env.FREE_TRIAL_CREDITS = originalFreeTrialCredits;
    }
    delete runtime.__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  it("reserves every child payment in one D1 batch", async () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const userId = await seedUserWithBalance({
      balance: CREDITS_PER_ANALYSIS * 2,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      freeTrialUsed: 200 - CREDITS_PER_ANALYSIS,
      now,
    });
    const childPlans = [
      {
        childId: "child-guideline",
        paymentRecordId: "payment-guideline",
        jobId: "job-guideline",
        serviceType: "guideline_analysis" as const,
      },
      {
        childId: "child-opinion",
        paymentRecordId: "payment-opinion",
        jobId: "job-opinion",
        serviceType: "second_opinion" as const,
      },
      {
        childId: "child-trials",
        paymentRecordId: "payment-trials",
        jobId: "job-trials",
        serviceType: "trial_matcher" as const,
      },
    ];

    const dbBinding = context.env.DB;
    const originalBatch = dbBinding.batch.bind(dbBinding);
    let batchCalls = 0;
    const instrumentedBatch: D1Database["batch"] = async (statements) => {
      batchCalls += 1;
      return originalBatch(statements);
    };
    dbBinding.batch = instrumentedBatch;

    try {
      const result = await reserveRunAllPaymentsBatch({
        userId,
        userRole: "patient",
        childPlans,
        now,
      });

      expect(result.canProceed).toBe(true);
      if (!result.canProceed) {
        throw new Error("Expected run-all payment reservation to proceed");
      }
      expect(result.paymentRecords).toEqual([
        {
          childId: "child-guideline",
          paymentRecordId: "payment-guideline",
          jobId: "job-guideline",
          serviceType: "guideline_analysis",
          paymentStatus: "free_trial",
          reservationTransactionId: "payment-guideline:reservation",
          creditsCharged: CREDITS_PER_ANALYSIS,
        },
        {
          childId: "child-opinion",
          paymentRecordId: "payment-opinion",
          jobId: "job-opinion",
          serviceType: "second_opinion",
          paymentStatus: "reserved",
          reservationTransactionId: "payment-opinion:reservation",
          creditsCharged: CREDITS_PER_ANALYSIS,
        },
        {
          childId: "child-trials",
          paymentRecordId: "payment-trials",
          jobId: "job-trials",
          serviceType: "trial_matcher",
          paymentStatus: "reserved",
          reservationTransactionId: "payment-trials:reservation",
          creditsCharged: CREDITS_PER_ANALYSIS,
        },
      ]);
      expect(batchCalls).toBe(1);
    } finally {
      dbBinding.batch = originalBatch;
    }

    const balance = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
    expect(balance).toMatchObject({
      balance: 0,
      reservedBalance: CREDITS_PER_ANALYSIS * 2,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      lifetimeUsed: 0,
      freeTrialUsed: 200,
    });

    const transactions = await context.db.query.creditTransactions.findMany({
      orderBy: asc(creditTransactions.id),
    });
    expect(transactions).toHaveLength(3);
    expect(
      transactions.map((transaction) => ({
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        balanceAfter: transaction.balanceAfter,
        serviceType: transaction.serviceType,
        jobId: transaction.jobId,
        metadata: JSON.parse(transaction.metadata ?? "{}"),
      })),
    ).toEqual([
      {
        id: "payment-guideline:reservation",
        type: "free_trial",
        amount: -CREDITS_PER_ANALYSIS,
        balanceAfter: CREDITS_PER_ANALYSIS * 2,
        serviceType: "guideline_analysis",
        jobId: "job-guideline",
        metadata: { runAllChildId: "child-guideline" },
      },
      {
        id: "payment-opinion:reservation",
        type: "reservation",
        amount: -CREDITS_PER_ANALYSIS,
        balanceAfter: CREDITS_PER_ANALYSIS,
        serviceType: "second_opinion",
        jobId: "job-opinion",
        metadata: { runAllChildId: "child-opinion" },
      },
      {
        id: "payment-trials:reservation",
        type: "reservation",
        amount: -CREDITS_PER_ANALYSIS,
        balanceAfter: 0,
        serviceType: "trial_matcher",
        jobId: "job-trials",
        metadata: { runAllChildId: "child-trials" },
      },
    ]);

    const paymentRecords = await context.db.query.jobPaymentRecords.findMany({
      orderBy: asc(jobPaymentRecords.id),
    });
    expect(paymentRecords).toHaveLength(3);
    expect(
      paymentRecords.map((record) => ({
        id: record.id,
        jobId: record.jobId,
        serviceType: record.serviceType,
        paymentStatus: record.paymentStatus,
        reservationTransactionId: record.reservationTransactionId,
        creditsCharged: record.creditsCharged,
        metadata: JSON.parse(record.metadata ?? "{}"),
      })),
    ).toEqual([
      {
        id: "payment-guideline",
        jobId: "job-guideline",
        serviceType: "guideline_analysis",
        paymentStatus: "free_trial",
        reservationTransactionId: "payment-guideline:reservation",
        creditsCharged: CREDITS_PER_ANALYSIS,
        metadata: { runAllChildId: "child-guideline" },
      },
      {
        id: "payment-opinion",
        jobId: "job-opinion",
        serviceType: "second_opinion",
        paymentStatus: "reserved",
        reservationTransactionId: "payment-opinion:reservation",
        creditsCharged: CREDITS_PER_ANALYSIS,
        metadata: { runAllChildId: "child-opinion" },
      },
      {
        id: "payment-trials",
        jobId: "job-trials",
        serviceType: "trial_matcher",
        paymentStatus: "reserved",
        reservationTransactionId: "payment-trials:reservation",
        creditsCharged: CREDITS_PER_ANALYSIS,
        metadata: { runAllChildId: "child-trials" },
      },
    ]);
  });

  it("creates no partial reservations when the bundle is unaffordable", async () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const userId = await seedUserWithBalance({
      balance: 0,
      lifetimePurchased: 0,
      freeTrialUsed: 200 - CREDITS_PER_ANALYSIS,
      now,
    });

    const result = await reserveRunAllPaymentsBatch({
      userId,
      userRole: "patient",
      childPlans: [
        {
          childId: "child-guideline",
          paymentRecordId: "payment-guideline",
          jobId: "job-guideline",
          serviceType: "guideline_analysis",
        },
        {
          childId: "child-opinion",
          paymentRecordId: "payment-opinion",
          jobId: "job-opinion",
          serviceType: "second_opinion",
        },
      ],
      now,
    });

    expect(result).toEqual({
      canProceed: false,
      reason: "insufficient_credits",
      freeTrialRemaining: CREDITS_PER_ANALYSIS,
      creditBalance: 0,
    });

    const balance = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
    expect(balance).toMatchObject({
      balance: 0,
      reservedBalance: 0,
      lifetimePurchased: 0,
      lifetimeUsed: 0,
      freeTrialUsed: 200 - CREDITS_PER_ANALYSIS,
    });
    await expect(
      context.db.query.creditTransactions.findMany(),
    ).resolves.toEqual([]);
    await expect(
      context.db.query.jobPaymentRecords.findMany(),
    ).resolves.toEqual([]);
  });

  it("does not insert dependent rows when a stale snapshot misses the guarded update", async () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const userId = await seedUserWithBalance({
      balance: CREDITS_PER_ANALYSIS * 2,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      freeTrialUsed: 200,
      now,
    });

    const dbBinding = context.env.DB;
    const originalBatch = dbBinding.batch.bind(dbBinding);
    let mutatedBeforeBatch = false;
    const instrumentedBatch: D1Database["batch"] = async (statements) => {
      if (!mutatedBeforeBatch) {
        mutatedBeforeBatch = true;
        await context.db
          .update(creditBalances)
          .set({
            balance: CREDITS_PER_ANALYSIS,
            reservedBalance: CREDITS_PER_ANALYSIS,
            updatedAt: now,
          })
          .where(eq(creditBalances.userId, userId));
      }
      return originalBatch(statements);
    };
    dbBinding.batch = instrumentedBatch;

    try {
      const result = await reserveRunAllPaymentsBatch({
        userId,
        userRole: "patient",
        childPlans: [
          {
            childId: "child-stale",
            paymentRecordId: "payment-stale",
            jobId: "job-stale",
            serviceType: "trial_matcher",
          },
        ],
        now,
      });

      expect(result).toEqual({
        canProceed: false,
        reason: "insufficient_credits",
        freeTrialRemaining: 0,
        creditBalance: CREDITS_PER_ANALYSIS,
      });
    } finally {
      dbBinding.batch = originalBatch;
    }

    await expect(
      context.db.query.creditTransactions.findMany(),
    ).resolves.toEqual([]);
    await expect(
      context.db.query.jobPaymentRecords.findMany(),
    ).resolves.toEqual([]);

    const balance = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
    expect(balance).toMatchObject({
      balance: CREDITS_PER_ANALYSIS,
      reservedBalance: CREDITS_PER_ANALYSIS,
      freeTrialUsed: 200,
    });
  });

  it("finalizes a run-all paid-credit reservation through the shared finalizer", async () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const userId = await seedUserWithBalance({
      balance: CREDITS_PER_ANALYSIS * 2,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      freeTrialUsed: 200,
      now,
    });

    const result = await reserveRunAllPaymentsBatch({
      userId,
      userRole: "patient",
      childPlans: [
        {
          childId: "child-paid-finalize",
          paymentRecordId: "payment-paid-finalize",
          jobId: "job-paid-finalize",
          serviceType: "trial_matcher",
        },
      ],
      now,
    });
    expect(result.canProceed).toBe(true);

    await finalizeSharedJobPayment(
      context.db,
      "job-paid-finalize",
      "trial_matcher",
      true,
    );

    const paymentRecord = await getPaymentRecord("payment-paid-finalize");
    expect(paymentRecord).toMatchObject({
      paymentStatus: "charged",
      reservationTransactionId: "payment-paid-finalize:reservation",
      creditsCharged: CREDITS_PER_ANALYSIS,
    });

    const balance = await getBalance(userId);
    expect(balance).toMatchObject({
      balance: CREDITS_PER_ANALYSIS,
      reservedBalance: 0,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      lifetimeUsed: CREDITS_PER_ANALYSIS,
      freeTrialUsed: 200,
    });

    const transactions = await getTransactionsForJob("job-paid-finalize");
    expect(
      transactions.map((transaction) => ({
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        balanceAfter: transaction.balanceAfter,
      })),
    ).toEqual([
      {
        id: "payment-paid-finalize:release",
        type: "release",
        amount: 0,
        balanceAfter: CREDITS_PER_ANALYSIS,
      },
      {
        id: "payment-paid-finalize:reservation",
        type: "reservation",
        amount: -CREDITS_PER_ANALYSIS,
        balanceAfter: CREDITS_PER_ANALYSIS,
      },
      {
        id: "payment-paid-finalize:usage",
        type: "usage",
        amount: -CREDITS_PER_ANALYSIS,
        balanceAfter: CREDITS_PER_ANALYSIS,
      },
    ]);
  });

  it("refunds a run-all paid-credit reservation through the shared refund helper", async () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const userId = await seedUserWithBalance({
      balance: CREDITS_PER_ANALYSIS * 2,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      freeTrialUsed: 200,
      now,
    });

    const result = await reserveRunAllPaymentsBatch({
      userId,
      userRole: "patient",
      childPlans: [
        {
          childId: "child-paid-refund",
          paymentRecordId: "payment-paid-refund",
          jobId: "job-paid-refund",
          serviceType: "trial_matcher",
        },
      ],
      now,
    });
    expect(result.canProceed).toBe(true);

    await refundSharedPaymentRecord(
      context.db,
      "payment-paid-refund",
      "run-all child skipped",
    );

    const paymentRecord = await getPaymentRecord("payment-paid-refund");
    expect(paymentRecord).toMatchObject({
      paymentStatus: "refunded",
      reservationTransactionId: "payment-paid-refund:reservation",
      creditsCharged: CREDITS_PER_ANALYSIS,
    });

    const balance = await getBalance(userId);
    expect(balance).toMatchObject({
      balance: CREDITS_PER_ANALYSIS * 2,
      reservedBalance: 0,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      lifetimeUsed: 0,
      freeTrialUsed: 200,
    });

    const transactions = await getTransactionsForJob("job-paid-refund");
    expect(
      transactions.map((transaction) => ({
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        balanceAfter: transaction.balanceAfter,
      })),
    ).toEqual([
      {
        id: "payment-paid-refund:refund",
        type: "refund",
        amount: CREDITS_PER_ANALYSIS,
        balanceAfter: CREDITS_PER_ANALYSIS * 2,
      },
      {
        id: "payment-paid-refund:reservation",
        type: "reservation",
        amount: -CREDITS_PER_ANALYSIS,
        balanceAfter: CREDITS_PER_ANALYSIS,
      },
    ]);
  });

  async function seedUserWithBalance(input: {
    balance: number;
    lifetimePurchased: number;
    freeTrialUsed: number;
    now: Date;
  }) {
    const userId = randomUUID();
    await context.db.insert(user).values({
      id: userId,
      name: "Run All Patient",
      email: `${userId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      preferredLanguage: "en",
      isProxy: false,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: input.now,
      updatedAt: input.now,
    });

    await context.db.insert(creditBalances).values({
      userId,
      balance: input.balance,
      reservedBalance: 0,
      lifetimePurchased: input.lifetimePurchased,
      lifetimeUsed: 0,
      freeTrialUsed: input.freeTrialUsed,
      createdAt: input.now,
      updatedAt: input.now,
    });

    return userId;
  }

  async function getPaymentRecord(paymentRecordId: string) {
    return context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, paymentRecordId),
    });
  }

  async function getBalance(userId: string) {
    return context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
  }

  async function getTransactionsForJob(jobId: string) {
    return context.db.query.creditTransactions.findMany({
      where: eq(creditTransactions.jobId, jobId),
      orderBy: asc(creditTransactions.id),
    });
  }
});
