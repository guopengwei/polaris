import { and, desc, eq, sql } from "drizzle-orm";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  creditBalances,
  creditTransactions,
  type SERVICE_TYPE_VALUES,
} from "~/lib/database/schema";

// Default value for free trial credits - can be overridden via env
const DEFAULT_FREE_TRIAL_CREDITS = 200;

export function getFreeTrialCreditsLimit(): number {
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
    await db
      .insert(creditBalances)
      .values({
        userId,
        balance: 0,
        reservedBalance: 0,
        lifetimePurchased: 0,
        lifetimeUsed: 0,
        freeTrialUsed: 0,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();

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

export type CreditReservationBatchPlan = {
  statements: D1PreparedStatement[];
  transactionId: string;
  userId: string;
  serviceType: ServiceType;
  jobId: string | null;
  amount: number;
  freeTrialLimit: number;
  ledgerResultIndex: number;
  balanceResultIndex: number;
};

export type CreditReservationBatchResult =
  | {
      canProceed: true;
      transactionId: string;
      type: "free_trial" | "paid_credit";
      balance: number;
      reservedBalance: number;
      freeTrialUsed: number;
      freeTrialRemaining: number;
    }
  | {
      canProceed: false;
      balance: number;
      freeTrialRemaining: number;
    };

export type CreditMutationOptions = {
  transactionId?: string;
  now?: Date;
};

type CreditReservationLedgerRow = {
  id: string;
  type: "free_trial" | "reservation";
  balanceAfter: number;
};

type CreditReservationBalanceRow = {
  balance: number;
  reservedBalance: number;
  freeTrialUsed: number;
};

function getCreditD1Client(): D1Database {
  const client = (db as typeof db & { $client?: D1Database }).$client;
  if (!client) {
    throw new Error("credit_d1_client_unavailable");
  }
  return client;
}

function getD1BatchRows<T>(results: D1Result[], index: number): T[] {
  return (results[index]?.results ?? []) as T[];
}

function toSqlTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

function assertPositiveCreditAmount(amount: number): void {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("invalid_credit_amount");
  }
}

async function readCreditBalanceFromD1(
  client: D1Database,
  userId: string,
): Promise<CreditReservationBalanceRow> {
  const row = await client
    .prepare(`
      select
        balance,
        reserved_balance as reservedBalance,
        free_trial_used as freeTrialUsed
      from credit_balances
      where user_id = ?
    `)
    .bind(userId)
    .first<CreditReservationBalanceRow>();

  return {
    balance: Number(row?.balance ?? 0),
    reservedBalance: Number(row?.reservedBalance ?? 0),
    freeTrialUsed: Number(row?.freeTrialUsed ?? 0),
  };
}

export function createCreditReservationBatchPlan(input: {
  client: D1Database;
  userId: string;
  serviceType: ServiceType;
  jobId: string | null;
  amount?: number;
  transactionId?: string;
  now?: Date;
}): CreditReservationBatchPlan {
  const amount = input.amount ?? CREDITS_PER_ANALYSIS;
  assertPositiveCreditAmount(amount);

  const transactionId = input.transactionId ?? crypto.randomUUID();
  const freeTrialLimit = getFreeTrialCreditsLimit();
  const freeTrialThreshold = freeTrialLimit - amount;
  const timestamp = toSqlTimestamp(input.now ?? new Date());
  const freeTrialDescription = `Free trial credit used for ${input.serviceType}`;
  const reservationDescription = `Credit reserved for ${input.serviceType}`;

  // D1's native batch is the transaction boundary. The ledger entry is the
  // claim, and the wallet update is conditional on that exact claim.
  const statements = [
    input.client
      .prepare(`
        insert into credit_balances (
          user_id,
          balance,
          reserved_balance,
          lifetime_purchased,
          lifetime_used,
          free_trial_used,
          created_at,
          updated_at
        ) values (?, 0, 0, 0, 0, 0, ?, ?)
        on conflict(user_id) do nothing
      `)
      .bind(input.userId, timestamp, timestamp),
    input.client
      .prepare(`
        insert into credit_transactions (
          id,
          user_id,
          type,
          amount,
          balance_after,
          service_type,
          job_id,
          description,
          created_at
        )
        select
          ?,
          balance.user_id,
          case
            when balance.free_trial_used <= ? then 'free_trial'
            else 'reservation'
          end,
          ?,
          case
            when balance.free_trial_used <= ? then balance.balance
            else balance.balance - ?
          end,
          ?,
          ?,
          case
            when balance.free_trial_used <= ? then ?
            else ?
          end,
          ?
        from credit_balances as balance
        where balance.user_id = ?
          and (
            balance.free_trial_used <= ?
            or balance.balance >= ?
          )
        returning id, type, balance_after as balanceAfter
      `)
      .bind(
        transactionId,
        freeTrialThreshold,
        -amount,
        freeTrialThreshold,
        amount,
        input.serviceType,
        input.jobId,
        freeTrialThreshold,
        freeTrialDescription,
        reservationDescription,
        timestamp,
        input.userId,
        freeTrialThreshold,
        amount,
      ),
    input.client
      .prepare(`
        update credit_balances
        set
          free_trial_used = free_trial_used + case
            when (
              select type from credit_transactions where id = ?
            ) = 'free_trial' then ?
            else 0
          end,
          balance = balance - case
            when (
              select type from credit_transactions where id = ?
            ) = 'reservation' then ?
            else 0
          end,
          reserved_balance = reserved_balance + case
            when (
              select type from credit_transactions where id = ?
            ) = 'reservation' then ?
            else 0
          end,
          updated_at = ?
        where user_id = ?
          and exists (
            select 1
            from credit_transactions as reservation
            where reservation.id = ?
              and reservation.user_id = ?
              and reservation.amount = ?
              and reservation.service_type = ?
              and reservation.job_id is ?
              and (
                (
                  reservation.type = 'free_trial'
                  and credit_balances.free_trial_used <= ?
                )
                or (
                  reservation.type = 'reservation'
                  and credit_balances.balance >= ?
                )
              )
          )
        returning
          balance,
          reserved_balance as reservedBalance,
          free_trial_used as freeTrialUsed
      `)
      .bind(
        transactionId,
        amount,
        transactionId,
        amount,
        transactionId,
        amount,
        timestamp,
        input.userId,
        transactionId,
        input.userId,
        -amount,
        input.serviceType,
        input.jobId,
        freeTrialThreshold,
        amount,
      ),
  ];

  return {
    statements,
    transactionId,
    userId: input.userId,
    serviceType: input.serviceType,
    jobId: input.jobId,
    amount,
    freeTrialLimit,
    ledgerResultIndex: 1,
    balanceResultIndex: 2,
  };
}

export async function resolveCreditReservationBatchResult(input: {
  client: D1Database;
  plan: CreditReservationBatchPlan;
  results: D1Result[];
}): Promise<CreditReservationBatchResult> {
  const ledgerRows = getD1BatchRows<CreditReservationLedgerRow>(
    input.results,
    input.plan.ledgerResultIndex,
  );
  const balanceRows = getD1BatchRows<CreditReservationBalanceRow>(
    input.results,
    input.plan.balanceResultIndex,
  );

  if (ledgerRows.length === 1 && balanceRows.length === 1) {
    const ledger = ledgerRows[0];
    const balance = balanceRows[0];
    if (!ledger || !balance) {
      throw new Error("credit_reservation_result_missing");
    }
    return {
      canProceed: true,
      transactionId: ledger.id,
      type: ledger.type === "free_trial" ? "free_trial" : "paid_credit",
      balance: Number(balance.balance),
      reservedBalance: Number(balance.reservedBalance),
      freeTrialUsed: Number(balance.freeTrialUsed),
      freeTrialRemaining: Math.max(
        0,
        input.plan.freeTrialLimit - Number(balance.freeTrialUsed),
      ),
    };
  }

  if (ledgerRows.length !== 0 || balanceRows.length !== 0) {
    throw new Error(
      `credit_reservation_incomplete:${input.plan.transactionId}`,
    );
  }

  const balance = await readCreditBalanceFromD1(
    input.client,
    input.plan.userId,
  );
  return {
    canProceed: false,
    balance: balance.balance,
    freeTrialRemaining: Math.max(
      0,
      input.plan.freeTrialLimit - balance.freeTrialUsed,
    ),
  };
}

/**
 * Reserve credits for a pending job
 * Returns the transaction ID for the reservation
 */
export async function reserveCredits(
  userId: string,
  serviceType: ServiceType,
  jobId: string | null,
  amount = CREDITS_PER_ANALYSIS,
  options: CreditMutationOptions = {},
): Promise<ReservationResult> {
  const client = getCreditD1Client();
  const plan = createCreditReservationBatchPlan({
    client,
    userId,
    serviceType,
    jobId,
    amount,
    transactionId: options.transactionId,
    now: options.now,
  });

  let results: D1Result[];
  try {
    results = await client.batch(plan.statements);
  } catch (error) {
    const existing = await db.query.creditTransactions.findFirst({
      where: eq(creditTransactions.id, plan.transactionId),
    });
    if (
      existing?.userId === userId &&
      existing.amount === -amount &&
      existing.serviceType === serviceType &&
      existing.jobId === jobId &&
      (existing.type === "free_trial" || existing.type === "reservation")
    ) {
      return {
        transactionId: existing.id,
        type: existing.type === "free_trial" ? "free_trial" : "paid_credit",
      };
    }
    throw error;
  }

  const reservation = await resolveCreditReservationBatchResult({
    client,
    plan,
    results,
  });
  if (!reservation.canProceed) {
    throw new Error("insufficient_credits");
  }

  return {
    transactionId: reservation.transactionId,
    type: reservation.type,
  };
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
  options: CreditMutationOptions = {},
): Promise<void> {
  if (!Number.isSafeInteger(amount) || amount === 0) {
    throw new Error("invalid_credit_amount");
  }

  const client = getCreditD1Client();
  const transactionId = options.transactionId ?? crypto.randomUUID();
  const timestamp = toSqlTimestamp(options.now ?? new Date());
  const metadata = JSON.stringify({ adjustedBy: adminUserId });
  const statements = [
    client
      .prepare(`
        insert into credit_balances (
          user_id,
          balance,
          reserved_balance,
          lifetime_purchased,
          lifetime_used,
          free_trial_used,
          created_at,
          updated_at
        ) values (?, 0, 0, 0, 0, 0, ?, ?)
        on conflict(user_id) do nothing
      `)
      .bind(userId, timestamp, timestamp),
    client
      .prepare(`
        insert into credit_transactions (
          id,
          user_id,
          type,
          amount,
          balance_after,
          description,
          metadata,
          created_at
        )
        select
          ?,
          balance.user_id,
          'adjustment',
          ?,
          balance.balance + ?,
          ?,
          ?,
          ?
        from credit_balances as balance
        where balance.user_id = ?
          and (? > 0 or balance.balance >= abs(?))
        returning id, balance_after as balanceAfter
      `)
      .bind(
        transactionId,
        amount,
        amount,
        reason,
        metadata,
        timestamp,
        userId,
        amount,
        amount,
      ),
    client
      .prepare(`
        update credit_balances
        set
          balance = balance + ?,
          updated_at = ?
        where user_id = ?
          and exists (
            select 1
            from credit_transactions as adjustment
            where adjustment.id = ?
              and adjustment.user_id = ?
              and adjustment.type = 'adjustment'
              and adjustment.amount = ?
              and adjustment.balance_after = credit_balances.balance + ?
          )
        returning balance
      `)
      .bind(amount, timestamp, userId, transactionId, userId, amount, amount),
  ];

  let results: D1Result[];
  try {
    results = await client.batch(statements);
  } catch (error) {
    const existing = await db.query.creditTransactions.findFirst({
      where: eq(creditTransactions.id, transactionId),
    });
    if (
      existing?.userId === userId &&
      existing.type === "adjustment" &&
      existing.amount === amount &&
      existing.description === reason &&
      existing.metadata === metadata
    ) {
      return;
    }
    throw error;
  }

  const ledgerRows = getD1BatchRows<{ id: string; balanceAfter: number }>(
    results,
    1,
  );
  const balanceRows = getD1BatchRows<{ balance: number }>(results, 2);
  if (ledgerRows.length === 1 && balanceRows.length === 1) {
    return;
  }
  if (ledgerRows.length !== 0 || balanceRows.length !== 0) {
    throw new Error(`credit_adjustment_incomplete:${transactionId}`);
  }
  throw new Error("insufficient_balance");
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
