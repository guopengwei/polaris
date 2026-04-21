import { and, eq, gte, inArray, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  creditBalances,
  creditTransactions,
  jobPaymentRecords,
  type SERVICE_TYPE_VALUES,
} from "~/lib/database/schema";

export type ServiceType = (typeof SERVICE_TYPE_VALUES)[number];

type PaymentDatabase = DrizzleD1Database<typeof schema>;
type PaymentExecutor = Pick<PaymentDatabase, "query" | "insert" | "update">;
type PaymentRecord = typeof jobPaymentRecords.$inferSelect;
type ReservationTransaction = typeof creditTransactions.$inferSelect;

const FINALIZABLE_PAYMENT_STATUSES = ["reserved", "free_trial"] as const;

function getLedgerEntryId(
  paymentRecordId: string,
  kind: "refund" | "release" | "usage",
) {
  return `${paymentRecordId}:${kind}`;
}

async function claimTerminalPaymentStatus(
  db: PaymentExecutor,
  paymentRecordId: string,
  targetStatus: "charged" | "refunded",
  now: Date,
): Promise<boolean> {
  const updated = await db
    .update(jobPaymentRecords)
    .set({
      paymentStatus: targetStatus,
      updatedAt: now,
    })
    .where(
      and(
        eq(jobPaymentRecords.id, paymentRecordId),
        inArray(jobPaymentRecords.paymentStatus, FINALIZABLE_PAYMENT_STATUSES),
      ),
    )
    .returning({ id: jobPaymentRecords.id });

  return updated.length > 0;
}

async function getReservationTransaction(
  db: PaymentExecutor,
  transactionId: string,
): Promise<ReservationTransaction> {
  const transaction = await db.query.creditTransactions.findFirst({
    where: eq(creditTransactions.id, transactionId),
  });

  if (!transaction) {
    throw new Error(`Transaction not found: ${transactionId}`);
  }

  return transaction;
}

async function confirmCreditUsage(
  db: PaymentExecutor,
  paymentRecord: PaymentRecord,
  transaction: ReservationTransaction,
  now: Date,
): Promise<void> {
  if (transaction.type === "free_trial") {
    if (paymentRecord.jobId && transaction.jobId !== paymentRecord.jobId) {
      await db
        .update(creditTransactions)
        .set({ jobId: paymentRecord.jobId })
        .where(eq(creditTransactions.id, transaction.id));
    }
    return;
  }

  const amount = Math.abs(transaction.amount);
  const updatedBalances = await db
    .update(creditBalances)
    .set({
      reservedBalance: sql`${creditBalances.reservedBalance} - ${amount}`,
      lifetimeUsed: sql`${creditBalances.lifetimeUsed} + ${amount}`,
      updatedAt: now,
    })
    .where(
      and(
        eq(creditBalances.userId, paymentRecord.userId),
        gte(creditBalances.reservedBalance, amount),
      ),
    )
    .returning({ balance: creditBalances.balance });

  const updatedBalance = updatedBalances[0];
  if (!updatedBalance) {
    throw new Error(
      `Unable to confirm credit usage for payment record ${paymentRecord.id}`,
    );
  }

  await db
    .insert(creditTransactions)
    .values({
      id: getLedgerEntryId(paymentRecord.id, "usage"),
      userId: paymentRecord.userId,
      type: "usage",
      amount: -amount,
      balanceAfter: updatedBalance.balance,
      serviceType: paymentRecord.serviceType,
      jobId: paymentRecord.jobId,
      description: `Credit used for ${paymentRecord.serviceType}`,
      metadata: JSON.stringify({ reservationId: transaction.id }),
      createdAt: now,
    })
    .onConflictDoNothing();

  await db
    .insert(creditTransactions)
    .values({
      id: getLedgerEntryId(paymentRecord.id, "release"),
      userId: paymentRecord.userId,
      type: "release",
      amount: 0,
      balanceAfter: updatedBalance.balance,
      serviceType: paymentRecord.serviceType,
      jobId: paymentRecord.jobId,
      description: `Reservation released for ${paymentRecord.serviceType}`,
      metadata: JSON.stringify({ reservationId: transaction.id }),
      createdAt: now,
    })
    .onConflictDoNothing();
}

async function refundCredits(
  db: PaymentExecutor,
  paymentRecord: PaymentRecord,
  transaction: ReservationTransaction,
  now: Date,
  reason?: string,
): Promise<void> {
  const amount = Math.abs(transaction.amount);
  let balanceAfter = 0;

  if (transaction.type === "free_trial") {
    const updatedBalances = await db
      .update(creditBalances)
      .set({
        freeTrialUsed: sql`${creditBalances.freeTrialUsed} - ${amount}`,
        updatedAt: now,
      })
      .where(
        and(
          eq(creditBalances.userId, paymentRecord.userId),
          gte(creditBalances.freeTrialUsed, amount),
        ),
      )
      .returning({ balance: creditBalances.balance });

    const updatedBalance = updatedBalances[0];
    if (!updatedBalance) {
      throw new Error(
        `Unable to refund free-trial credits for payment record ${paymentRecord.id}`,
      );
    }
    balanceAfter = updatedBalance.balance;
  } else {
    const updatedBalances = await db
      .update(creditBalances)
      .set({
        balance: sql`${creditBalances.balance} + ${amount}`,
        reservedBalance: sql`${creditBalances.reservedBalance} - ${amount}`,
        updatedAt: now,
      })
      .where(
        and(
          eq(creditBalances.userId, paymentRecord.userId),
          gte(creditBalances.reservedBalance, amount),
        ),
      )
      .returning({ balance: creditBalances.balance });

    const updatedBalance = updatedBalances[0];
    if (!updatedBalance) {
      throw new Error(
        `Unable to refund reserved credits for payment record ${paymentRecord.id}`,
      );
    }
    balanceAfter = updatedBalance.balance;
  }

  await db
    .insert(creditTransactions)
    .values({
      id: getLedgerEntryId(paymentRecord.id, "refund"),
      userId: paymentRecord.userId,
      type: "refund",
      amount,
      balanceAfter,
      serviceType: paymentRecord.serviceType,
      jobId: paymentRecord.jobId,
      description:
        reason ?? `Refund for failed ${paymentRecord.serviceType} job`,
      metadata: JSON.stringify({ originalTransactionId: transaction.id }),
      createdAt: now,
    })
    .onConflictDoNothing();
}

/**
 * Finalize payment when a job completes or fails
 * This is called from workers after job processing
 */
export async function finalizeJobPayment(
  db: PaymentDatabase,
  jobId: string,
  serviceType: ServiceType,
  success: boolean,
): Promise<void> {
  await db.transaction(async (tx) => {
    const paymentRecord = await tx.query.jobPaymentRecords.findFirst({
      where: and(
        eq(jobPaymentRecords.jobId, jobId),
        eq(jobPaymentRecords.serviceType, serviceType),
      ),
    });

    if (!paymentRecord) {
      console.log(`No payment record found for job ${jobId} (${serviceType})`);
      return;
    }

    if (
      paymentRecord.paymentStatus === "free_admin" ||
      paymentRecord.paymentStatus === "charged" ||
      paymentRecord.paymentStatus === "refunded"
    ) {
      return;
    }

    const now = new Date();
    const targetStatus = success ? "charged" : "refunded";
    const claimed = await claimTerminalPaymentStatus(
      tx,
      paymentRecord.id,
      targetStatus,
      now,
    );
    if (!claimed) {
      return;
    }

    if (!paymentRecord.reservationTransactionId) {
      return;
    }

    const transaction = await getReservationTransaction(
      tx,
      paymentRecord.reservationTransactionId,
    );

    if (success) {
      await confirmCreditUsage(tx, paymentRecord, transaction, now);
      return;
    }

    await refundCredits(tx, paymentRecord, transaction, now);
  });
}

export async function refundJobPaymentRecord(
  db: PaymentDatabase,
  paymentRecordId: string,
  reason: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const paymentRecord = await tx.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, paymentRecordId),
    });
    if (!paymentRecord) {
      return;
    }

    if (
      paymentRecord.paymentStatus === "free_admin" ||
      paymentRecord.paymentStatus === "charged" ||
      paymentRecord.paymentStatus === "refunded"
    ) {
      return;
    }

    const now = new Date();
    const claimed = await claimTerminalPaymentStatus(
      tx,
      paymentRecord.id,
      "refunded",
      now,
    );
    if (!claimed) {
      return;
    }

    if (!paymentRecord.reservationTransactionId) {
      return;
    }

    const transaction = await getReservationTransaction(
      tx,
      paymentRecord.reservationTransactionId,
    );
    await refundCredits(tx, paymentRecord, transaction, now, reason);
  });
}
