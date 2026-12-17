import { randomUUID } from "node:crypto";

import {
  finalizeJobPayment,
  reconcileTransitionalJobPayments,
  refundUnadmittedDirectPayment,
} from "@workers/shared/payment";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  creditBalances,
  creditTransactions,
  guidelineJobs,
  jobPaymentRecords,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import {
  adjustCredits,
  getCreditBalance,
  getTransactionHistory,
  reserveCredits,
} from "~/lib/services/credits.server";
import { admitDirectPaidJob } from "~/lib/services/direct-paid-admission.server";
import { processJobPayment } from "~/lib/services/payment-gate.server";

import { createTestContext } from "./utils/test-env";

describe("credit wallet atomicity", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    context.env.FREE_TRIAL_CREDITS = "200";
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(creditTransactions).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(user).run();
  });

  afterAll(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  it("uses only purchased credits when the free trial limit is zero", async () => {
    context.env.FREE_TRIAL_CREDITS = "0";
    const unpaid = await seedUser();
    expect(await getCreditBalance(unpaid)).toMatchObject({
      freeTrialRemaining: 0,
    });
    await expect(
      reserveCredits(unpaid, "trial_matcher", "unpaid", 20),
    ).rejects.toThrow("insufficient_credits");

    const paid = await seedUser({ balance: 20, freeTrialUsed: 1 });
    expect(
      await reserveCredits(paid, "trial_matcher", "paid", 20),
    ).toMatchObject({ type: "paid_credit" });
    expect(await readWallet(paid)).toMatchObject({
      balance: 0,
      reservedBalance: 20,
      freeTrialUsed: 1,
    });
  });

  it("creates a single wallet when first balance reads race", async () => {
    const userId = await seedUser();

    const [first, second] = await Promise.all([
      getCreditBalance(userId),
      getCreditBalance(userId),
    ]);

    expect(first).toMatchObject({ userId, balance: 0, reservedBalance: 0 });
    expect(second).toMatchObject({ userId, balance: 0, reservedBalance: 0 });
    const wallets = await context.db
      .select({ userId: creditBalances.userId })
      .from(creditBalances)
      .where(eq(creditBalances.userId, userId));
    expect(wallets).toHaveLength(1);
  });

  it("applies a retried adjustment operation only once", async () => {
    const userId = await seedUser({ balance: 10, freeTrialUsed: 200 });
    const transactionId = "adjustment-retry";
    await Promise.all([
      adjustCredits(userId, 5, "Support correction", "admin-1", {
        transactionId,
      }),
      adjustCredits(userId, 5, "Support correction", "admin-1", {
        transactionId,
      }),
    ]);

    expect(await readWallet(userId)).toMatchObject({ balance: 15 });
    expect(await countTransactions(transactionId)).toBe(1);
  });

  it("rolls back an adjustment ledger when its wallet update fails", async () => {
    const userId = await seedUser({ balance: 10, freeTrialUsed: 200 });
    await context.env.DB.exec(`
      create trigger credit_adjustment_balance_fail
      before update of balance on credit_balances
      when new.balance <> old.balance
      begin
        select raise(abort, 'adjustment-balance-fail');
      end;
    `);

    try {
      await expect(
        adjustCredits(userId, 5, "Support correction", "admin-1", {
          transactionId: "adjustment-fault",
        }),
      ).rejects.toThrow("adjustment-balance-fail");
    } finally {
      await context.env.DB.exec(
        "drop trigger if exists credit_adjustment_balance_fail",
      );
    }

    expect(await readWallet(userId)).toMatchObject({ balance: 10 });
    expect(await countTransactions("adjustment-fault")).toBe(0);
  });

  it("applies a retried standalone reservation only once", async () => {
    const userId = await seedUser({ balance: 40, freeTrialUsed: 200 });
    const transactionId = "reservation-retry";
    const reservations = await Promise.all([
      reserveCredits(userId, "trial_matcher", "job-reserve", 20, {
        transactionId,
      }),
      reserveCredits(userId, "trial_matcher", "job-reserve", 20, {
        transactionId,
      }),
    ]);
    expect(reservations).toEqual([
      { transactionId, type: "paid_credit" },
      { transactionId, type: "paid_credit" },
    ]);

    expect(await readWallet(userId)).toMatchObject({
      balance: 20,
      reservedBalance: 20,
    });
    expect(await countTransactions(transactionId)).toBe(1);
  });

  it("rejects a colliding reservation id with a different envelope", async () => {
    const firstUserId = await seedUser({ balance: 40, freeTrialUsed: 200 });
    const secondUserId = await seedUser({ balance: 40, freeTrialUsed: 200 });
    const transactionId = "reservation-collision";
    await reserveCredits(firstUserId, "trial_matcher", "job-first", 20, {
      transactionId,
    });

    await expect(
      reserveCredits(secondUserId, "trial_matcher", "job-second", 20, {
        transactionId,
      }),
    ).rejects.toThrow(`credit_reservation_conflict:${transactionId}`);
    expect(await readWallet(secondUserId)).toMatchObject({
      balance: 40,
      reservedBalance: 0,
    });
  });

  it("returns one reservation when the same job payment races", async () => {
    const userId = await seedUser({ balance: 40, freeTrialUsed: 200 });
    const payments = await Promise.all([
      processJobPayment(
        userId,
        "patient",
        "job-payment-race",
        "trial_matcher",
        20,
      ),
      processJobPayment(
        userId,
        "patient",
        "job-payment-race",
        "trial_matcher",
        20,
      ),
    ]);

    expect(payments[0]).toMatchObject({
      canProceed: true,
      paymentStatus: "reserved",
      reason: "has_credits",
    });
    expect(payments[1]).toMatchObject({
      paymentRecordId: payments[0]?.paymentRecordId,
      transactionId: payments[0]?.transactionId,
    });
    expect(await readWallet(userId)).toMatchObject({
      balance: 20,
      reservedBalance: 20,
    });

    const transactions = await context.db
      .select({ id: creditTransactions.id })
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.userId, userId),
          eq(creditTransactions.jobId, "job-payment-race"),
          eq(creditTransactions.type, "reservation"),
        ),
      );
    const paymentRecords = await context.db
      .select({ id: jobPaymentRecords.id })
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.jobId, "job-payment-race"));
    expect(transactions).toHaveLength(1);
    expect(paymentRecords).toHaveLength(1);
  });

  it("does not reserve before its payment record claim exists", async () => {
    const userId = await seedUser({ balance: 40, freeTrialUsed: 200 });
    await context.env.DB.exec(`
      create trigger job_payment_record_fail
      before insert on job_payment_records
      when new.job_id = 'job-payment-fault'
      begin
        select raise(abort, 'payment-record-fail');
      end;
    `);

    try {
      await expect(
        processJobPayment(
          userId,
          "patient",
          "job-payment-fault",
          "trial_matcher",
          20,
        ),
      ).rejects.toThrow();
    } finally {
      await context.env.DB.exec(
        "drop trigger if exists job_payment_record_fail",
      );
    }

    expect(await readWallet(userId)).toMatchObject({
      balance: 40,
      reservedBalance: 0,
    });
    expect(
      await context.db
        .select({ id: creditTransactions.id })
        .from(creditTransactions)
        .where(eq(creditTransactions.jobId, "job-payment-fault")),
    ).toHaveLength(0);
    expect(
      await context.db
        .select({ id: jobPaymentRecords.id })
        .from(jobPaymentRecords)
        .where(eq(jobPaymentRecords.jobId, "job-payment-fault")),
    ).toHaveLength(0);
  });

  it.each([0, 200])(
    "recovers an unacknowledged debit without admitted work (trial used %i)",
    async (freeTrialUsed) => {
      const userId = await seedUser({ balance: 40, freeTrialUsed });
      const jobId = randomUUID();
      await context.env.DB.exec(`create trigger interrupt_reservation before update of payment_status on job_payment_records
      when new.payment_status in ('reserved','free_trial') begin select raise(abort,'interrupted'); end;`);
      try {
        await expect(
          processJobPayment(userId, "patient", jobId, "trial_matcher", 20),
        ).rejects.toThrow();
      } finally {
        await context.env.DB.exec("drop trigger interrupt_reservation");
      }
      const payment = await context.db.query.jobPaymentRecords.findFirst();
      expect(payment?.paymentStatus).toBe("reserving");
      await reconcileTransitionalJobPayments(
        context.db,
        new Date(Date.now() + 1000),
      );
      await reconcileTransitionalJobPayments(
        context.db,
        new Date(Date.now() + 1000),
      );
      expect(await readWallet(userId)).toMatchObject({
        balance: 40,
        reservedBalance: 0,
        freeTrialUsed,
      });
      expect(await countTransactions(`${payment?.id}:refund`)).toBe(1);
      await expect(
        processJobPayment(userId, "patient", jobId, "trial_matcher", 20),
      ).rejects.toThrow("job_payment_record_invalid");
    },
  );
  it("resumes an interrupted authorization once under the same key", async () => {
    const userId = await seedUser({ balance: 40, freeTrialUsed: 200 });
    const jobId = randomUUID();
    await context.env.DB.exec(`create trigger interrupt_reservation before update of payment_status on job_payment_records
      when new.payment_status='reserved' begin select raise(abort,'interrupted'); end;`);
    try {
      await expect(
        processJobPayment(userId, "patient", jobId, "trial_matcher", 20),
      ).rejects.toThrow();
    } finally {
      await context.env.DB.exec("drop trigger interrupt_reservation");
    }
    const result = await processJobPayment(
      userId,
      "patient",
      jobId,
      "trial_matcher",
      20,
    );
    expect(result.canProceed).toBe(true);
    await reconcileTransitionalJobPayments(
      context.db,
      new Date(Date.now() + 1000),
    );
    expect(await readWallet(userId)).toMatchObject({
      balance: 20,
      reservedBalance: 20,
    });
    expect(await countTransactions(result.transactionId ?? "")).toBe(1);
  });
  it("commits the admin correction with its audit and replays its original balance", async () => {
    const userId = await seedUser({ balance: 10 });
    const admin = await seedUser();
    const transactionId = `admin-adjustment:${randomUUID()}`;
    const apply = () =>
      adjustCredits(userId, 5, "Correction", admin, { transactionId });
    await context.env.DB.exec(
      `create trigger audit_write_fail before insert on support_audit_entries begin select raise(abort,'audit failed'); end;`,
    );
    try {
      await expect(apply()).rejects.toThrow("audit failed");
    } finally {
      await context.env.DB.exec("drop trigger audit_write_fail");
    }
    expect(await readWallet(userId)).toMatchObject({ balance: 10 });
    expect(await apply()).toBe(15);
    expect(
      await adjustCredits(userId, 2, "Another correction", admin, {
        transactionId: `admin-adjustment:${randomUUID()}`,
      }),
    ).toBe(17);
    expect(await apply()).toBe(15);
    await expect(
      adjustCredits(userId, 6, "Correction", admin, { transactionId }),
    ).rejects.toThrow("credit_adjustment_conflict");
    expect(await readWallet(userId)).toMatchObject({ balance: 17 });
    expect(await context.db.select().from(supportAuditEntries)).toHaveLength(2);
  });

  it.each([0, 9])(
    "reconciles a direct admission interruption exactly once (trial limit %i)",
    async (limit) => {
      context.env.FREE_TRIAL_CREDITS = String(limit);
      const userId = await seedUser({ balance: 18, freeTrialUsed: 0 });
      const input = {
        patientId: userId,
        userId,
        userRole: "patient",
        serviceType: "second_opinion" as const,
        contextHash: "approved-snapshot",
        scope: ["fixture"],
      };
      const receiptKeys: string[] = [];
      await expect(
        admitDirectPaidJob(input, async (jobId) => {
          receiptKeys.push(jobId);
          throw new Error("synthetic acknowledgement unavailable");
        }),
      ).rejects.toThrow("synthetic acknowledgement unavailable");
      const held = await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.userId, userId),
      });
      expect(held?.paymentStatus).toBe(limit ? "free_trial" : "reserved");
      expect(receiptKeys).toEqual([held?.jobId, held?.jobId]);

      const now = new Date();
      let deliveryCalls = 0;
      const admitted = await admitDirectPaidJob(input, async (jobId) => {
        expect(jobId).toBe(held?.jobId);
        await context.db
          .insert(guidelineJobs)
          .values({
            id: jobId,
            type: "second-opinion",
            patientId: userId,
            contextHash: input.contextHash,
            createdAt: now,
            updatedAt: now,
            queuedAt: now,
          })
          .onConflictDoNothing();
        deliveryCalls += 1;
        if (deliveryCalls === 1)
          throw new Error("synthetic lost owner acknowledgement");
        return { jobId, queued: true };
      });
      expect(deliveryCalls).toBe(2);
      await refundUnadmittedDirectPayment(
        context.db,
        admitted.paymentRecordId as string,
        "synthetic_no_refund",
      );
      await reconcileTransitionalJobPayments(
        context.db,
        new Date(now.getTime() + 60_000),
      );
      await finalizeJobPayment(
        context.db,
        admitted.jobId,
        "second_opinion",
        true,
      );
      await finalizeJobPayment(
        context.db,
        admitted.jobId,
        "second_opinion",
        true,
      );
      expect(await getTransactionHistory(userId)).toMatchObject([
        { type: "usage", amount: -9 },
      ]);
      expect(await readWallet(userId)).toMatchObject({
        balance: limit ? 18 : 9,
        reservedBalance: 0,
      });
    },
  );

  it("settles an orphaned direct hold and cannot admit late work under that receipt", async () => {
    context.env.FREE_TRIAL_CREDITS = "0";
    const userId = await seedUser({ balance: 9 });
    const input = {
      patientId: userId,
      userId,
      userRole: "patient",
      serviceType: "guideline_analysis" as const,
      contextHash: "approved-snapshot",
      scope: ["fixture"],
    };
    await expect(
      admitDirectPaidJob(input, async () => {
        throw new Error("worker unavailable");
      }),
    ).rejects.toThrow("worker unavailable");
    const held = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.userId, userId),
    });
    if (!held) throw new Error("fixture payment missing");
    const now = new Date();
    await reconcileTransitionalJobPayments(
      context.db,
      new Date(now.getTime() + 60_000),
    );
    await expect(
      context.db.insert(guidelineJobs).values({
        id: held.jobId,
        type: "analysis",
        patientId: userId,
        contextHash: input.contextHash,
        createdAt: now,
        updatedAt: now,
        queuedAt: now,
      }),
    ).rejects.toThrow();
    expect(await getTransactionHistory(userId)).toMatchObject([
      { type: "refund", amount: 9 },
    ]);
    expect(await readWallet(userId)).toMatchObject({
      balance: 9,
      reservedBalance: 0,
    });
  });

  async function seedUser(
    input: { balance?: number; freeTrialUsed?: number } = {},
  ): Promise<string> {
    const userId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: userId,
      name: "Credit Test User",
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
      createdAt: now,
      updatedAt: now,
    });

    if (input.balance != null || input.freeTrialUsed != null) {
      await context.db.insert(creditBalances).values({
        userId,
        balance: input.balance ?? 0,
        reservedBalance: 0,
        lifetimePurchased: input.balance ?? 0,
        lifetimeUsed: 0,
        freeTrialUsed: input.freeTrialUsed ?? 0,
        createdAt: now,
        updatedAt: now,
      });
    }
    return userId;
  }

  function readWallet(userId: string) {
    return context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
  }

  async function countTransactions(transactionId: string): Promise<number> {
    const rows = await context.db
      .select({ id: creditTransactions.id })
      .from(creditTransactions)
      .where(eq(creditTransactions.id, transactionId));
    return rows.length;
  }
});
