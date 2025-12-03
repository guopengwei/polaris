import { and, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  creditBalances,
  creditTransactions,
  jobPaymentRecords,
  type SERVICE_TYPE_VALUES,
} from "~/lib/database/schema";

export type ServiceType = (typeof SERVICE_TYPE_VALUES)[number];

/**
 * Finalize payment when a job completes or fails
 * This is called from workers after job processing
 */
export async function finalizeJobPayment(
  db: DrizzleD1Database<typeof schema>,
  jobId: string,
  serviceType: ServiceType,
  success: boolean,
): Promise<void> {
  // Find the payment record for this job
  const paymentRecord = await db.query.jobPaymentRecords.findFirst({
    where: and(
      eq(jobPaymentRecords.jobId, jobId),
      eq(jobPaymentRecords.serviceType, serviceType),
    ),
  });

  if (!paymentRecord) {
    // No payment record found - could be an old job or admin job
    console.log(`No payment record found for job ${jobId} (${serviceType})`);
    return;
  }

  // Admin jobs don't need finalization
  if (paymentRecord.paymentStatus === "free_admin") {
    return;
  }

  // Already finalized
  if (
    paymentRecord.paymentStatus === "charged" ||
    paymentRecord.paymentStatus === "refunded"
  ) {
    return;
  }

  const now = new Date();

  if (success) {
    // Job succeeded - confirm the credit usage
    if (paymentRecord.reservationTransactionId) {
      await confirmCreditUsage(
        db,
        paymentRecord.reservationTransactionId,
        paymentRecord.userId,
        jobId,
        serviceType,
      );
    }

    await db
      .update(jobPaymentRecords)
      .set({
        paymentStatus: "charged",
        updatedAt: now,
      })
      .where(eq(jobPaymentRecords.id, paymentRecord.id));
  } else {
    // Job failed - refund the credits
    if (paymentRecord.reservationTransactionId) {
      await refundCredits(
        db,
        paymentRecord.reservationTransactionId,
        paymentRecord.userId,
        jobId,
        serviceType,
      );
    }

    await db
      .update(jobPaymentRecords)
      .set({
        paymentStatus: "refunded",
        updatedAt: now,
      })
      .where(eq(jobPaymentRecords.id, paymentRecord.id));
  }
}

/**
 * Confirm credit usage after job completes successfully
 */
async function confirmCreditUsage(
  db: DrizzleD1Database<typeof schema>,
  transactionId: string,
  userId: string,
  jobId: string,
  serviceType: ServiceType,
): Promise<void> {
  const transaction = await db.query.creditTransactions.findFirst({
    where: eq(creditTransactions.id, transactionId),
  });

  if (!transaction) {
    console.error(`Transaction not found: ${transactionId}`);
    return;
  }

  // Free trial credits don't need confirmation - they're already deducted
  if (transaction.type === "free_trial") {
    // Just update the job ID if needed
    if (!transaction.jobId) {
      await db
        .update(creditTransactions)
        .set({ jobId })
        .where(eq(creditTransactions.id, transactionId));
    }
    return;
  }

  const now = new Date();
  const amount = Math.abs(transaction.amount);

  // Move from reserved to used
  await db
    .update(creditBalances)
    .set({
      reservedBalance: sql`${creditBalances.reservedBalance} - ${amount}`,
      lifetimeUsed: sql`${creditBalances.lifetimeUsed} + ${amount}`,
      updatedAt: now,
    })
    .where(eq(creditBalances.userId, userId));

  // Get updated balance
  const updatedBalanceRecord = await db.query.creditBalances.findFirst({
    where: eq(creditBalances.userId, userId),
  });
  const updatedBalance = updatedBalanceRecord?.balance ?? 0;

  // Record the usage transaction
  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId,
    type: "usage",
    amount: -amount,
    balanceAfter: updatedBalance,
    serviceType,
    jobId,
    description: `Credit used for ${serviceType}`,
    metadata: JSON.stringify({ reservationId: transactionId }),
    createdAt: now,
  });

  // Mark reservation as released
  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId,
    type: "release",
    amount: 0,
    balanceAfter: updatedBalance,
    serviceType,
    jobId,
    description: `Reservation released for ${serviceType}`,
    metadata: JSON.stringify({ reservationId: transactionId }),
    createdAt: now,
  });
}

/**
 * Refund credits when a job fails
 */
async function refundCredits(
  db: DrizzleD1Database<typeof schema>,
  transactionId: string,
  userId: string,
  jobId: string,
  serviceType: ServiceType,
): Promise<void> {
  const transaction = await db.query.creditTransactions.findFirst({
    where: eq(creditTransactions.id, transactionId),
  });

  if (!transaction) {
    console.error(`Transaction not found: ${transactionId}`);
    return;
  }

  const now = new Date();
  const amount = Math.abs(transaction.amount);

  if (transaction.type === "free_trial") {
    // Refund free trial credit
    await db
      .update(creditBalances)
      .set({
        freeTrialUsed: sql`${creditBalances.freeTrialUsed} - ${amount}`,
        updatedAt: now,
      })
      .where(eq(creditBalances.userId, userId));
  } else {
    // Refund reserved credit
    await db
      .update(creditBalances)
      .set({
        balance: sql`${creditBalances.balance} + ${amount}`,
        reservedBalance: sql`${creditBalances.reservedBalance} - ${amount}`,
        updatedAt: now,
      })
      .where(eq(creditBalances.userId, userId));
  }

  // Get updated balance
  const updatedBalanceRecord = await db.query.creditBalances.findFirst({
    where: eq(creditBalances.userId, userId),
  });
  const updatedBalance = updatedBalanceRecord?.balance ?? 0;

  // Record the refund transaction
  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId,
    type: "refund",
    amount: amount,
    balanceAfter: updatedBalance,
    serviceType,
    jobId,
    description: `Refund for failed ${serviceType} job`,
    metadata: JSON.stringify({ originalTransactionId: transactionId }),
    createdAt: now,
  });
}
