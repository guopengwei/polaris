import { randomUUID } from "node:crypto";

import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  creditBalances,
  creditTransactions,
  jobPaymentRecords,
  user,
} from "~/lib/database/schema";
import {
  adjustCredits,
  getCreditBalance,
  reserveCredits,
} from "~/lib/services/credits.server";
import { processJobPayment } from "~/lib/services/payment-gate.server";

import { createTestContext } from "./utils/test-env";

describe("credit wallet atomicity", () => {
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
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(creditTransactions).run();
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
    const restoreBatch = serializeD1Batches();

    try {
      await Promise.all([
        adjustCredits(userId, 5, "Support correction", "admin-1", {
          transactionId,
        }),
        adjustCredits(userId, 5, "Support correction", "admin-1", {
          transactionId,
        }),
      ]);
    } finally {
      restoreBatch();
    }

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
    const restoreBatch = serializeD1Batches();

    try {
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
    } finally {
      restoreBatch();
    }

    expect(await readWallet(userId)).toMatchObject({
      balance: 20,
      reservedBalance: 20,
    });
    expect(await countTransactions(transactionId)).toBe(1);
  });

  it("returns one reservation when the same job payment races", async () => {
    const userId = await seedUser({ balance: 40, freeTrialUsed: 200 });
    const restoreBatch = serializeD1Batches();

    let payments: Awaited<ReturnType<typeof processJobPayment>>[];
    try {
      payments = await Promise.all([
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
    } finally {
      restoreBatch();
    }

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

  it("rolls back a reservation when its payment record insert fails", async () => {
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
      ).rejects.toThrow("payment-record-fail");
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

  function serializeD1Batches(): () => void {
    const database = context.env.DB;
    const originalBatch = database.batch.bind(database);
    let tail = Promise.resolve();
    database.batch = ((statements: D1PreparedStatement[]) => {
      const result = tail.then(() => originalBatch(statements));
      tail = result.then(
        () => undefined,
        () => undefined,
      );
      return result;
    }) as D1Database["batch"];

    return () => {
      database.batch = originalBatch;
    };
  }
});
