import { randomUUID } from "node:crypto";
import {
  finalizeJobPayment as finalizeSharedJobPayment,
  refundJobPaymentRecord as refundSharedPaymentRecord,
} from "@workers/shared/payment";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  creditBalances,
  creditTransactions,
  jobPaymentRecords,
  user,
} from "~/lib/database/schema";
import {
  processJobPayment,
  refundPaymentRecord,
} from "~/lib/services/payment-gate.server";

import { createTestContext } from "./utils/test-env";

describe("payment finalization", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    await context.db.delete(creditTransactions).run();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(user).run();
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  it("charges reserved credits only once when the shared finalizer runs twice", async () => {
    const patientId = await seedPatientWithPaidCredits();
    const jobId = randomUUID();

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.paymentStatus).toBe("reserved");

    await finalizeSharedJobPayment(context.db, jobId, "trial_matcher", true);
    await finalizeSharedJobPayment(context.db, jobId, "trial_matcher", true);

    const paymentRecord = await getPaymentRecord(jobId);
    expect(paymentRecord?.paymentStatus).toBe("charged");

    const balance = await getBalance(patientId);
    expect(balance?.balance).toBe(CREDITS_PER_ANALYSIS);
    expect(balance?.reservedBalance).toBe(0);
    expect(balance?.lifetimeUsed).toBe(CREDITS_PER_ANALYSIS);

    expect(await countCreditTransactions(jobId, "usage")).toBe(1);
    expect(await countCreditTransactions(jobId, "release")).toBe(1);
  });

  it("finalizes payments without Drizzle transactions in worker runtime", async () => {
    const patientId = await seedPatientWithPaidCredits();
    const jobId = randomUUID();

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.paymentStatus).toBe("reserved");

    const workerDb = createTransactionRejectingDb();

    await finalizeSharedJobPayment(workerDb, jobId, "trial_matcher", true);

    const paymentRecord = await getPaymentRecord(jobId);
    expect(paymentRecord?.paymentStatus).toBe("charged");

    const balance = await getBalance(patientId);
    expect(balance?.balance).toBe(CREDITS_PER_ANALYSIS);
    expect(balance?.reservedBalance).toBe(0);
    expect(balance?.lifetimeUsed).toBe(CREDITS_PER_ANALYSIS);
  });

  it("refunds reserved credits only once when the shared finalizer runs twice", async () => {
    const patientId = await seedPatientWithPaidCredits();
    const jobId = randomUUID();

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.paymentStatus).toBe("reserved");

    await finalizeSharedJobPayment(context.db, jobId, "trial_matcher", false);
    await finalizeSharedJobPayment(context.db, jobId, "trial_matcher", false);

    const paymentRecord = await getPaymentRecord(jobId);
    expect(paymentRecord?.paymentStatus).toBe("refunded");

    const balance = await getBalance(patientId);
    expect(balance?.balance).toBe(CREDITS_PER_ANALYSIS * 2);
    expect(balance?.reservedBalance).toBe(0);
    expect(balance?.lifetimeUsed).toBe(0);

    expect(await countCreditTransactions(jobId, "refund")).toBe(1);
  });

  it("refundPaymentRecord remains idempotent for skipped jobs", async () => {
    const patientId = await seedPatientWithPaidCredits();
    const jobId = randomUUID();

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.paymentRecordId).toBeTruthy();

    await refundPaymentRecord(payment.paymentRecordId as string, "job skipped");
    await refundPaymentRecord(payment.paymentRecordId as string, "job skipped");

    const paymentRecord = await getPaymentRecord(jobId);
    expect(paymentRecord?.paymentStatus).toBe("refunded");

    const balance = await getBalance(patientId);
    expect(balance?.balance).toBe(CREDITS_PER_ANALYSIS * 2);
    expect(balance?.reservedBalance).toBe(0);

    expect(await countCreditTransactions(jobId, "refund")).toBe(1);
  });

  it("refunds payment records without Drizzle transactions in worker runtime", async () => {
    const patientId = await seedPatientWithPaidCredits();
    const jobId = randomUUID();

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.paymentRecordId).toBeTruthy();

    await refundSharedPaymentRecord(
      createTransactionRejectingDb(),
      payment.paymentRecordId as string,
      "job skipped",
    );

    const paymentRecord = await getPaymentRecord(jobId);
    expect(paymentRecord?.paymentStatus).toBe("refunded");

    const balance = await getBalance(patientId);
    expect(balance?.balance).toBe(CREDITS_PER_ANALYSIS * 2);
    expect(balance?.reservedBalance).toBe(0);

    expect(await countCreditTransactions(jobId, "refund")).toBe(1);
  });

  async function seedPatientWithPaidCredits() {
    const patientId = randomUUID();
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      name: "Patient Test",
      email: `${patientId}@example.com`,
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

    await context.db.insert(creditBalances).values({
      userId: patientId,
      balance: CREDITS_PER_ANALYSIS * 2,
      reservedBalance: 0,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      lifetimeUsed: 0,
      freeTrialUsed: 999,
      createdAt: now,
      updatedAt: now,
    });

    return patientId;
  }

  async function getPaymentRecord(jobId: string) {
    return context.db.query.jobPaymentRecords.findFirst({
      where: and(
        eq(jobPaymentRecords.jobId, jobId),
        eq(jobPaymentRecords.serviceType, "trial_matcher"),
      ),
    });
  }

  async function getBalance(userId: string) {
    return context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
  }

  async function countCreditTransactions(
    jobId: string,
    type: "refund" | "release" | "usage",
  ) {
    const rows = await context.db
      .select({ id: creditTransactions.id })
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.jobId, jobId),
          eq(creditTransactions.type, type),
        ),
      );

    return rows.length;
  }

  function createTransactionRejectingDb(): typeof context.db {
    return new Proxy(context.db, {
      get(target, prop, receiver) {
        if (prop === "transaction") {
          return async () => {
            throw new Error(
              "D1_ERROR: To execute a transaction, please use the " +
                "state.storage.transaction() or state.storage.transactionSync() " +
                "APIs instead of the SQL BEGIN TRANSACTION or SAVEPOINT statements.",
            );
          };
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  }
});
