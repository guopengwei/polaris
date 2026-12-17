import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, desc, eq, sql } from "drizzle-orm";
import { parseBillingConfig } from "~/lib/config/billing";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  creditBalances,
  creditTransactions,
  type SERVICE_TYPE_VALUES,
} from "~/lib/database/schema";

export function getFreeTrialCreditsLimit(): number {
  return parseBillingConfig(getRuntimeEnv()).FREE_TRIAL_CREDITS;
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

export type CreditReservationResult =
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
  metadata?: Record<string, unknown>;
};

type CreditReservationLedgerRow = {
  id: string;
  type: "free_trial" | "reservation";
  balanceAfter: number;
};

type CreditReservationEvidenceRow = CreditReservationLedgerRow & {
  userId: string;
  amount: number;
  serviceType: ServiceType;
  jobId: string | null;
  mutationMode: string;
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

export async function persistCreditReservation(input: {
  client: D1Database;
  paymentRecordId?: string;
  userId: string;
  serviceType: ServiceType;
  jobId: string | null;
  amount?: number;
  transactionId?: string;
  now?: Date;
  metadata?: Record<string, unknown>;
}): Promise<CreditReservationResult> {
  const amount = input.amount ?? CREDITS_PER_ANALYSIS;
  assertPositiveCreditAmount(amount);

  const transactionId = input.transactionId ?? crypto.randomUUID();
  const freeTrialLimit = getFreeTrialCreditsLimit();
  const freeTrialThreshold = freeTrialLimit - amount;
  const timestamp = toSqlTimestamp(input.now ?? new Date());
  const freeTrialDescription = `Free trial credit used for ${input.serviceType}`;
  const reservationDescription = `Credit reserved for ${input.serviceType}`;
  const metadata = JSON.stringify({
    ...input.metadata,
    freeTrialLimit,
  });

  await input.client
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
    .bind(input.userId, timestamp, timestamp)
    .run();

  let ledger: CreditReservationLedgerRow | null = null;
  try {
    ledger = await input.client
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
          metadata,
          mutation_mode,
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
          ?,
          'trigger_v1',
          ?
        from credit_balances as balance
        where balance.user_id = ?
          and (? is null or exists (
            select 1 from job_payment_records p where p.id = ? and p.user_id = balance.user_id
              and p.reservation_transaction_id = ? and p.payment_status = 'reserving'
              and p.job_id = ? and p.service_type = ? and p.credits_charged = ?
          ))
          and (
            balance.free_trial_used <= ?
            or balance.balance >= ?
          )
        on conflict(id) do nothing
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
        metadata,
        timestamp,
        input.userId,
        input.paymentRecordId ?? null,
        input.paymentRecordId ?? null,
        transactionId,
        input.jobId,
        input.serviceType,
        amount,
        freeTrialThreshold,
        amount,
      )
      .first<CreditReservationLedgerRow>();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes("credit_") || !message.includes("insufficient")) {
      throw error;
    }
  }

  if (!ledger) {
    const existing = await input.client
      .prepare(`
        select
          id,
          user_id as userId,
          type,
          amount,
          balance_after as balanceAfter,
          service_type as serviceType,
          job_id as jobId,
          mutation_mode as mutationMode
        from credit_transactions where id = ?
      `)
      .bind(transactionId)
      .first<CreditReservationEvidenceRow>();
    if (existing) {
      if (
        existing.userId !== input.userId ||
        existing.amount !== -amount ||
        existing.serviceType !== input.serviceType ||
        existing.jobId !== input.jobId ||
        existing.mutationMode !== "trigger_v1" ||
        (existing.type !== "free_trial" && existing.type !== "reservation")
      ) {
        throw new Error(`credit_reservation_conflict:${transactionId}`);
      }
      ledger = existing;
    }
  }

  const balance = await readCreditBalanceFromD1(input.client, input.userId);
  if (ledger) {
    return {
      canProceed: true,
      transactionId: ledger.id,
      type: ledger.type === "free_trial" ? "free_trial" : "paid_credit",
      balance: balance.balance,
      reservedBalance: balance.reservedBalance,
      freeTrialUsed: balance.freeTrialUsed,
      freeTrialRemaining: Math.max(0, freeTrialLimit - balance.freeTrialUsed),
    };
  }
  return {
    canProceed: false,
    balance: balance.balance,
    freeTrialRemaining: Math.max(0, freeTrialLimit - balance.freeTrialUsed),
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
  const reservation = await persistCreditReservation({
    client,
    userId,
    serviceType,
    jobId,
    amount,
    transactionId: options.transactionId,
    now: options.now,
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

  const now = new Date();
  const amount = Math.abs(transaction.amount);
  const client = getCreditD1Client();
  const timestamp = toSqlTimestamp(now);
  await client
    .prepare(`
      insert into credit_transactions (
        id, user_id, type, amount, balance_after, service_type, job_id,
        description, metadata, mutation_mode, source_transaction_id, created_at
      )
      select ?, ?, 'usage', ?, balance, ?, ?, ?, ?, 'trigger_v1', ?, ?
      from credit_balances where user_id = ?
      on conflict(id) do nothing
    `)
    .bind(
      `${transactionId}:usage`,
      transaction.userId,
      -amount,
      transaction.serviceType,
      jobId,
      `Credit used for ${transaction.serviceType}`,
      JSON.stringify({ reservationId: transactionId }),
      transactionId,
      timestamp,
      transaction.userId,
    )
    .run();
  await client
    .prepare(`
      insert into credit_transactions (
        id, user_id, type, amount, balance_after, service_type, job_id,
        description, metadata, mutation_mode, source_transaction_id, created_at
      )
      select ?, ?, 'release', 0, balance, ?, ?, ?, ?, 'trigger_v1', ?, ?
      from credit_balances where user_id = ?
      on conflict(id) do nothing
    `)
    .bind(
      `${transactionId}:release`,
      transaction.userId,
      transaction.serviceType,
      jobId,
      `Reservation released for ${transaction.serviceType}`,
      JSON.stringify({ reservationId: transactionId }),
      transactionId,
      timestamp,
      transaction.userId,
    )
    .run();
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

  const client = getCreditD1Client();
  await client
    .prepare(`
      insert into credit_transactions (
        id, user_id, type, amount, balance_after, service_type, job_id,
        description, metadata, mutation_mode, source_transaction_id, created_at
      )
      select ?, ?, 'refund', ?,
        balance + case when ? = 'reservation' then ? else 0 end,
        ?, ?, ?, ?, 'trigger_v1', ?, ?
      from credit_balances where user_id = ?
      on conflict(id) do nothing
    `)
    .bind(
      `${transactionId}:refund`,
      transaction.userId,
      amount,
      transaction.type,
      amount,
      transaction.serviceType,
      jobId,
      reason || `Refund for failed ${transaction.serviceType} job`,
      JSON.stringify({ originalTransactionId: transactionId }),
      transactionId,
      toSqlTimestamp(now),
      transaction.userId,
    )
    .run();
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
  const now = new Date();
  await getCreditBalance(userId);
  const client = getCreditD1Client();
  await client
    .prepare(`
      insert into credit_transactions (
        id, user_id, type, amount, balance_after, stripe_session_id,
        stripe_payment_intent_id, description, mutation_mode, created_at
      )
      select ?, ?, 'purchase', ?, balance + ?, ?, ?, ?, 'trigger_v1', ?
      from credit_balances where user_id = ?
      and (? is null or (
        not exists (select 1 from credit_transactions where stripe_payment_intent_id = ? and type='purchase')
        and not exists (select 1 from integration_dead_letters where queue_name='stripe-wallet-review'
          and status='pending' and json_extract(case when json_valid(payload) then payload end,'$.paymentIntentId') = ?)
        and exists (select 1 from stripe_checkout_sessions s where s.id=? and s.user_id=?
          and s.status='pending' and s.credits_purchased=? and (s.payment_intent_id is null or s.payment_intent_id=?))
      ))
      on conflict do nothing
    `)
    .bind(
      `purchase:${stripeSessionId}`,
      userId,
      amount,
      amount,
      stripeSessionId,
      stripePaymentIntentId ?? null,
      `Purchased ${amount} credit${amount > 1 ? "s" : ""}`,
      toSqlTimestamp(now),
      userId,
      stripePaymentIntentId ?? null,
      stripePaymentIntentId ?? null,
      stripePaymentIntentId ?? null,
      stripeSessionId,
      userId,
      amount,
      stripePaymentIntentId ?? null,
    )
    .run();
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
): Promise<number> {
  if (!Number.isSafeInteger(amount) || amount === 0) {
    throw new Error("invalid_credit_amount");
  }

  const client = getCreditD1Client();
  const transactionId = options.transactionId ?? crypto.randomUUID();
  const timestamp = toSqlTimestamp(options.now ?? new Date());
  const metadata = JSON.stringify({ adjustedBy: adminUserId });
  await client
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
    .bind(userId, timestamp, timestamp)
    .run();

  let inserted: { id: string; balanceAfter: number } | null = null;
  try {
    inserted = await client
      .prepare(`
        insert into credit_transactions (
          id,
          user_id,
          type,
          amount,
          balance_after,
          description,
          metadata,
          mutation_mode,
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
          'trigger_v1',
          ?
        from credit_balances as balance
        where balance.user_id = ?
          and (? > 0 or balance.balance >= abs(?))
        on conflict(id) do nothing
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
      )
      .first<{ id: string; balanceAfter: number }>();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("credit_balance_insufficient")) {
      throw new Error("insufficient_balance");
    }
    throw error;
  }
  if (inserted) return inserted.balanceAfter;
  const existing = await db.query.creditTransactions.findFirst({
    where: eq(creditTransactions.id, transactionId),
  });
  if (!existing) throw new Error("insufficient_balance");
  if (
    existing.userId !== userId ||
    existing.type !== "adjustment" ||
    existing.amount !== amount ||
    existing.description !== reason ||
    existing.metadata !== metadata
  ) {
    throw new Error(`credit_adjustment_conflict:${transactionId}`);
  }
  return existing.balanceAfter;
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
    .where(
      and(
        eq(creditTransactions.userId, userId),
        sql`${creditTransactions.type} <> 'release'
          AND (
            ${creditTransactions.type} NOT IN ('reservation','free_trial')
            OR NOT EXISTS (
              SELECT 1 FROM credit_transactions terminal
              WHERE terminal.source_transaction_id=${creditTransactions.id}
                AND terminal.user_id=${creditTransactions.userId}
                AND terminal.type IN ('usage','refund')
            )
          )`,
      ),
    )
    .orderBy(desc(creditTransactions.createdAt), desc(creditTransactions.id))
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
