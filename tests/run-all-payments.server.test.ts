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
import { reserveRunAllPayments } from "~/lib/services/run-all-payments.server";

import { createTestContext } from "./utils/test-env";

describe("reserveRunAllPayments", () => {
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

  it("reserves every child payment sequentially", async () => {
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

    const result = await reserveRunAllPayments({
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
        metadata: { freeTrialLimit: 200, runAllChildId: "child-guideline" },
      },
      {
        id: "payment-opinion:reservation",
        type: "reservation",
        amount: -CREDITS_PER_ANALYSIS,
        balanceAfter: CREDITS_PER_ANALYSIS,
        serviceType: "second_opinion",
        jobId: "job-opinion",
        metadata: { freeTrialLimit: 200, runAllChildId: "child-opinion" },
      },
      {
        id: "payment-trials:reservation",
        type: "reservation",
        amount: -CREDITS_PER_ANALYSIS,
        balanceAfter: 0,
        serviceType: "trial_matcher",
        jobId: "job-trials",
        metadata: { freeTrialLimit: 200, runAllChildId: "child-trials" },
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

    const result = await reserveRunAllPayments({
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
    const transactions = await context.db.query.creditTransactions.findMany();
    expect(transactions.map((entry) => entry.type).sort()).toEqual([
      "free_trial",
      "refund",
    ]);
    const payments = await context.db.query.jobPaymentRecords.findMany();
    expect(payments.map((payment) => payment.paymentStatus).sort()).toEqual([
      "refunded",
      "reservation_failed",
    ]);
  });

  it("resumes compensation after an earlier refund was interrupted", async () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const userId = await seedUserWithBalance({
      balance: CREDITS_PER_ANALYSIS * 3,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 3,
      freeTrialUsed: 200,
      now,
    });
    const childPlans = [
      {
        childId: "child-one",
        paymentRecordId: "payment-one",
        jobId: "job-one",
        serviceType: "guideline_analysis" as const,
      },
      {
        childId: "child-two",
        paymentRecordId: "payment-two",
        jobId: "job-two",
        serviceType: "second_opinion" as const,
      },
      {
        childId: "child-three",
        paymentRecordId: "payment-three",
        jobId: "job-three",
        serviceType: "trial_matcher" as const,
      },
    ];
    await reserveRunAllPayments({
      userId,
      userRole: "patient",
      childPlans,
      now,
    });
    await refundSharedPaymentRecord(
      context.db,
      "payment-one",
      "interrupted_compensation",
    );

    const recovered = await reserveRunAllPayments({
      userId,
      userRole: "patient",
      childPlans,
      now,
    });

    expect(recovered.canProceed).toBe(false);
    const payments = await context.db.query.jobPaymentRecords.findMany();
    expect(payments.map((payment) => payment.paymentStatus).sort()).toEqual([
      "refunded",
      "refunded",
      "refunded",
    ]);
    expect(await getBalance(userId)).toMatchObject({
      balance: CREDITS_PER_ANALYSIS * 3,
      reservedBalance: 0,
    });
  });

  it("rejects a reservation after a competing wallet mutation", async () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const userId = await seedUserWithBalance({
      balance: CREDITS_PER_ANALYSIS * 2,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      freeTrialUsed: 200,
      now,
    });

    await context.env.DB.exec(`
      create trigger run_all_competing_wallet_mutation
      before insert on credit_transactions
      when new.job_id = 'job-stale'
      begin
        update credit_balances set balance = 0 where user_id = new.user_id;
      end;
    `);
    try {
      const result = await reserveRunAllPayments({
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
        creditBalance: CREDITS_PER_ANALYSIS * 2,
      });
    } finally {
      await context.env.DB.exec(
        "drop trigger if exists run_all_competing_wallet_mutation",
      );
    }

    await expect(
      context.db.query.creditTransactions.findMany(),
    ).resolves.toEqual([]);
    const failedPayment = await context.db.query.jobPaymentRecords.findFirst();
    expect(failedPayment?.paymentStatus).toBe("reservation_failed");

    const balance = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
    expect(balance).toMatchObject({
      balance: CREDITS_PER_ANALYSIS * 2,
      reservedBalance: 0,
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

    const result = await reserveRunAllPayments({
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

    const result = await reserveRunAllPayments({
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
