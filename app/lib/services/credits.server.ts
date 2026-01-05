import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  creditBalances,
  creditTransactions,
  type SERVICE_TYPE_VALUES,
} from "~/lib/database/schema";

// Default value for free trial credits - can be overridden via env
const DEFAULT_FREE_TRIAL_CREDITS = 10 * CREDITS_PER_ANALYSIS;

function getFreeTrialCreditsLimit(): number {
  const configured = readFreeTrialCreditsFromEnv();
  if (configured != null && Number.isFinite(configured) && configured > 0) {
    return configured;
  }
  return DEFAULT_FREE_TRIAL_CREDITS;
}

export type ServiceType = (typeof SERVICE_TYPE_VALUES)[number];

export type CreditBalance = {
  userId: string;
  balance: number;
  reservedBalance: number;
  lifetimePurchased: number;
  lifetimeUsed: number;
  freeTrialUsed: number;
  freeTrialRemaining: number;
};

function readFreeTrialCreditsFromEnv(): number | null {
  const globalEnv = (
    globalThis as {
      ENV?: { FREE_TRIAL_CREDITS?: number };
    }
  ).ENV;
  if (globalEnv?.FREE_TRIAL_CREDITS != null) {
    return Number(globalEnv.FREE_TRIAL_CREDITS);
  }

  const rawProcess = typeof process !== "undefined" ? process.env : undefined;
  const processValue = rawProcess?.FREE_TRIAL_CREDITS;
  if (processValue) {
    const value = Number(processValue);
    if (Number.isFinite(value)) return value;
  }

  try {
    const runtimeEnv = (globalThis as { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__ as { FREE_TRIAL_CREDITS?: unknown } | undefined;
    const runtimeValue = runtimeEnv?.FREE_TRIAL_CREDITS;
    if (runtimeValue != null) {
      const value = Number(runtimeValue);
      if (Number.isFinite(value)) return value;
    }
  } catch {
    // ignore and fall through to default
  }

  return null;
}

/**
 * Get or create a credit balance record for a user
 */
export async function getCreditBalance(userId: string): Promise<CreditBalance> {
  let record = await db.query.creditBalances.findFirst({
    where: eq(creditBalances.userId, userId),
  });

  if (!record) {
    // Create a new credit balance record
    const now = new Date();
    await db.insert(creditBalances).values({
      userId,
      balance: 0,
      reservedBalance: 0,
      lifetimePurchased: 0,
      lifetimeUsed: 0,
      freeTrialUsed: 0,
      createdAt: now,
      updatedAt: now,
    });

    record = await db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });

    if (!record) {
      throw new Error("credit_balance_create_failed");
    }
  }

  return {
    userId: record.userId,
    balance: record.balance,
    reservedBalance: record.reservedBalance,
    lifetimePurchased: record.lifetimePurchased,
    lifetimeUsed: record.lifetimeUsed,
    freeTrialUsed: record.freeTrialUsed,
    freeTrialRemaining: Math.max(
      0,
      getFreeTrialCreditsLimit() - record.freeTrialUsed,
    ),
  };
}

/**
 * Check if user has available credits (either free trial or purchased)
 */
export async function hasAvailableCredits(
  userId: string,
  amount = CREDITS_PER_ANALYSIS,
): Promise<boolean> {
  const balance = await getCreditBalance(userId);

  // First check free trial
  if (balance.freeTrialRemaining >= amount) {
    return true;
  }

  // Then check purchased credits
  return balance.balance >= amount;
}

/**
 * Get the number of free trial credits remaining
 */
export async function getFreeTrialRemaining(userId: string): Promise<number> {
  const balance = await getCreditBalance(userId);
  return balance.freeTrialRemaining;
}

export type ReservationResult = {
  transactionId: string;
  type: "free_trial" | "paid_credit";
};

/**
 * Reserve credits for a pending job
 * Returns the transaction ID for the reservation
 */
export async function reserveCredits(
  userId: string,
  serviceType: ServiceType,
  jobId: string | null,
  amount = CREDITS_PER_ANALYSIS,
): Promise<ReservationResult> {
  const balance = await getCreditBalance(userId);
  const freeTrialLimit = getFreeTrialCreditsLimit();

  // Check free trial first
  const useFreeTrialCredits = balance.freeTrialRemaining >= amount;

  if (!useFreeTrialCredits && balance.balance < amount) {
    throw new Error("insufficient_credits");
  }

  const now = new Date();
  const transactionId = crypto.randomUUID();

  if (useFreeTrialCredits) {
    // Use free trial
    const updatedFreeTrial = await db
      .update(creditBalances)
      .set({
        freeTrialUsed: sql`${creditBalances.freeTrialUsed} + ${amount}`,
        updatedAt: now,
      })
      .where(
        and(
          eq(creditBalances.userId, userId),
          lte(creditBalances.freeTrialUsed, freeTrialLimit - amount),
        ),
      )
      .returning({ freeTrialUsed: creditBalances.freeTrialUsed });

    if (updatedFreeTrial.length === 0) {
      throw new Error("insufficient_credits");
    }

    // Record the transaction
    const updatedBalance = await getCreditBalance(userId);
    await db.insert(creditTransactions).values({
      id: transactionId,
      userId,
      type: "free_trial",
      amount: -amount,
      balanceAfter: updatedBalance.balance,
      serviceType,
      jobId,
      description: `Free trial credit used for ${serviceType}`,
      createdAt: now,
    });

    return { transactionId, type: "free_trial" };
  }
  // Reserve from purchased credits
  const updatedPaid = await db
    .update(creditBalances)
    .set({
      balance: sql`${creditBalances.balance} - ${amount}`,
      reservedBalance: sql`${creditBalances.reservedBalance} + ${amount}`,
      updatedAt: now,
    })
    .where(
      and(
        eq(creditBalances.userId, userId),
        gte(creditBalances.balance, amount),
      ),
    )
    .returning({ balance: creditBalances.balance });

  if (updatedPaid.length === 0) {
    throw new Error("insufficient_credits");
  }

  // Record the reservation transaction
  const updatedBalance = await getCreditBalance(userId);
  await db.insert(creditTransactions).values({
    id: transactionId,
    userId,
    type: "reservation",
    amount: -amount,
    balanceAfter: updatedBalance.balance,
    serviceType,
    jobId,
    description: `Credit reserved for ${serviceType}`,
    createdAt: now,
  });

  return { transactionId, type: "paid_credit" };
}

/**
 * Confirm credit usage after job completes successfully
 */
export async function confirmCreditUsage(
  transactionId: string,
  jobId: string,
): Promise<void> {
  const transaction = await db.query.creditTransactions.findFirst({
    where: eq(creditTransactions.id, transactionId),
  });

  if (!transaction) {
    throw new Error(`Transaction not found: ${transactionId}`);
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
    .where(eq(creditBalances.userId, transaction.userId));

  // Record the usage transaction
  const updatedBalance = await getCreditBalance(transaction.userId);
  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId: transaction.userId,
    type: "usage",
    amount: -amount,
    balanceAfter: updatedBalance.balance,
    serviceType: transaction.serviceType,
    jobId,
    description: `Credit used for ${transaction.serviceType}`,
    metadata: JSON.stringify({ reservationId: transactionId }),
    createdAt: now,
  });

  // Mark reservation as released
  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId: transaction.userId,
    type: "release",
    amount: 0, // No balance change, just marks release
    balanceAfter: updatedBalance.balance,
    serviceType: transaction.serviceType,
    jobId,
    description: `Reservation released for ${transaction.serviceType}`,
    metadata: JSON.stringify({ reservationId: transactionId }),
    createdAt: now,
  });
}

/**
 * Refund credits when a job fails
 */
export async function refundCredits(
  transactionId: string,
  jobId: string,
  reason?: string,
): Promise<void> {
  const transaction = await db.query.creditTransactions.findFirst({
    where: eq(creditTransactions.id, transactionId),
  });

  if (!transaction) {
    throw new Error(`Transaction not found: ${transactionId}`);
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
      .where(eq(creditBalances.userId, transaction.userId));
  } else {
    // Refund reserved credit
    await db
      .update(creditBalances)
      .set({
        balance: sql`${creditBalances.balance} + ${amount}`,
        reservedBalance: sql`${creditBalances.reservedBalance} - ${amount}`,
        updatedAt: now,
      })
      .where(eq(creditBalances.userId, transaction.userId));
  }

  // Record the refund transaction
  const updatedBalance = await getCreditBalance(transaction.userId);
  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId: transaction.userId,
    type: "refund",
    amount: amount, // Positive because we're adding back
    balanceAfter: updatedBalance.balance,
    serviceType: transaction.serviceType,
    jobId,
    description: reason || `Refund for failed ${transaction.serviceType} job`,
    metadata: JSON.stringify({ originalTransactionId: transactionId }),
    createdAt: now,
  });
}

/**
 * Add credits to a user's balance (after Stripe purchase)
 */
export async function addCredits(
  userId: string,
  amount: number,
  stripeSessionId: string,
  stripePaymentIntentId?: string,
): Promise<void> {
  // Check for idempotency - don't add twice for the same session
  const existingTransaction = await db.query.creditTransactions.findFirst({
    where: and(
      eq(creditTransactions.userId, userId),
      eq(creditTransactions.stripeSessionId, stripeSessionId),
      eq(creditTransactions.type, "purchase"),
    ),
  });

  if (existingTransaction) {
    console.log(`Credits already added for session ${stripeSessionId}`);
    return;
  }

  const now = new Date();

  // Ensure credit balance record exists
  await getCreditBalance(userId);

  // Add credits
  await db
    .update(creditBalances)
    .set({
      balance: sql`${creditBalances.balance} + ${amount}`,
      lifetimePurchased: sql`${creditBalances.lifetimePurchased} + ${amount}`,
      updatedAt: now,
    })
    .where(eq(creditBalances.userId, userId));

  // Record the purchase transaction
  const updatedBalance = await getCreditBalance(userId);
  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId,
    type: "purchase",
    amount: amount,
    balanceAfter: updatedBalance.balance,
    stripeSessionId,
    stripePaymentIntentId: stripePaymentIntentId ?? null,
    description: `Purchased ${amount} credit${amount > 1 ? "s" : ""}`,
    createdAt: now,
  });
}

/**
 * Admin function to adjust credits manually
 */
export async function adjustCredits(
  userId: string,
  amount: number,
  reason: string,
  adminUserId: string,
): Promise<void> {
  const now = new Date();

  // Ensure credit balance record exists
  await getCreditBalance(userId);

  const updateConditions = [eq(creditBalances.userId, userId)];
  if (amount < 0) {
    updateConditions.push(gte(creditBalances.balance, Math.abs(amount)));
  }

  const updatedRows = await db
    .update(creditBalances)
    .set({
      balance: sql`${creditBalances.balance} + ${amount}`,
      updatedAt: now,
    })
    .where(and(...updateConditions))
    .returning({ balance: creditBalances.balance });

  if (updatedRows.length === 0) {
    throw new Error("insufficient_balance");
  }

  // Record the adjustment
  const updatedBalance = await getCreditBalance(userId);
  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId,
    type: "adjustment",
    amount,
    balanceAfter: updatedBalance.balance,
    description: reason,
    metadata: JSON.stringify({ adjustedBy: adminUserId }),
    createdAt: now,
  });
}

export type TransactionHistoryEntry = {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  serviceType: string | null;
  description: string | null;
  createdAt: Date;
};

/**
 * Get transaction history for a user
 */
export async function getTransactionHistory(
  userId: string,
  limit = 50,
): Promise<TransactionHistoryEntry[]> {
  const transactions = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, userId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(limit);

  return transactions.map((t) => ({
    id: t.id,
    type: t.type,
    amount: t.amount,
    balanceAfter: t.balanceAfter,
    serviceType: t.serviceType,
    description: t.description,
    createdAt: t.createdAt,
  }));
}
