import { and, eq, inArray } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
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

function isFinalizablePaymentStatus(
  status: PaymentRecord["paymentStatus"],
): boolean {
  return (FINALIZABLE_PAYMENT_STATUSES as readonly string[]).includes(status);
}

function toSqlTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

// Cloudflare D1 rejects SQL BEGIN/SAVEPOINT in Workers. Use the native D1
// batch API for atomic multi-statement settlement instead of db.transaction().
function getD1Client(db: PaymentDatabase): D1Database {
  const client = (db as PaymentDatabase & { $client?: D1Database }).$client;
  if (!client) {
    throw new Error("D1 client is unavailable on payment database");
  }
  return client;
}

function getBatchRows<T>(results: D1Result[], index: number): T[] {
  return (results[index]?.results ?? []) as T[];
}

async function assertPaymentNoLongerFinalizable(
  db: PaymentExecutor,
  paymentRecordId: string,
  action: "charge" | "refund",
): Promise<void> {
  const paymentRecord = await db.query.jobPaymentRecords.findFirst({
    where: eq(jobPaymentRecords.id, paymentRecordId),
  });

  if (
    !paymentRecord ||
    !isFinalizablePaymentStatus(paymentRecord.paymentStatus)
  ) {
    return;
  }

  throw new Error(
    `Unable to ${action} payment record ${paymentRecordId}: ` +
      "credit balance update did not apply",
  );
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
  db: PaymentDatabase,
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
    const claimed = await claimTerminalPaymentStatus(
      db,
      paymentRecord.id,
      "charged",
      now,
    );
    if (!claimed) {
      await assertPaymentNoLongerFinalizable(db, paymentRecord.id, "charge");
    }
    return;
  }

  await confirmReservedCreditUsage(db, paymentRecord, transaction, now);
}

async function confirmReservedCreditUsage(
  db: PaymentDatabase,
  paymentRecord: PaymentRecord,
  transaction: ReservationTransaction,
  now: Date,
): Promise<void> {
  const amount = Math.abs(transaction.amount);
  const usageEntryId = getLedgerEntryId(paymentRecord.id, "usage");
  const releaseEntryId = getLedgerEntryId(paymentRecord.id, "release");
  const createdAt = toSqlTimestamp(now);
  const client = getD1Client(db);
  const results = await client.batch([
    client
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
          created_at
        )
        select
          ?,
          ?,
          'usage',
          ?,
          balance,
          ?,
          ?,
          ?,
          ?,
          ?
        from credit_balances
        where user_id = ?
          and reserved_balance >= ?
          and exists (
            select 1
            from job_payment_records
            where id = ?
              and payment_status in ('reserved', 'free_trial')
          )
        on conflict(id) do nothing
      `)
      .bind(
        usageEntryId,
        paymentRecord.userId,
        -amount,
        paymentRecord.serviceType,
        paymentRecord.jobId,
        `Credit used for ${paymentRecord.serviceType}`,
        JSON.stringify({ reservationId: transaction.id }),
        createdAt,
        paymentRecord.userId,
        amount,
        paymentRecord.id,
      ),
    client
      .prepare(`
        update credit_balances
        set
          reserved_balance = reserved_balance - ?,
          lifetime_used = lifetime_used + ?,
          updated_at = ?
        where user_id = ?
          and reserved_balance >= ?
          and exists (
            select 1
            from credit_transactions
            where id = ?
          )
          and exists (
            select 1
            from job_payment_records
            where id = ?
              and payment_status in ('reserved', 'free_trial')
          )
        returning user_id
      `)
      .bind(
        amount,
        amount,
        createdAt,
        paymentRecord.userId,
        amount,
        usageEntryId,
        paymentRecord.id,
      ),
    client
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
          created_at
        )
        select
          ?,
          ?,
          'release',
          0,
          balance,
          ?,
          ?,
          ?,
          ?,
          ?
        from credit_balances
        where user_id = ?
          and exists (
            select 1
            from credit_transactions
            where id = ?
          )
          and exists (
            select 1
            from job_payment_records
            where id = ?
              and payment_status in ('reserved', 'free_trial')
          )
        on conflict(id) do nothing
      `)
      .bind(
        releaseEntryId,
        paymentRecord.userId,
        paymentRecord.serviceType,
        paymentRecord.jobId,
        `Reservation released for ${paymentRecord.serviceType}`,
        JSON.stringify({ reservationId: transaction.id }),
        createdAt,
        paymentRecord.userId,
        usageEntryId,
        paymentRecord.id,
      ),
    client
      .prepare(`
        update job_payment_records
        set payment_status = 'charged', updated_at = ?
        where id = ?
          and payment_status in ('reserved', 'free_trial')
          and exists (
            select 1
            from credit_transactions
            where id = ?
          )
          and exists (
            select 1
            from credit_transactions
            where id = ?
          )
        returning id
      `)
      .bind(createdAt, paymentRecord.id, usageEntryId, releaseEntryId),
  ]);

  const statusRows = getBatchRows<{ id: string }>(results, 3);
  if (statusRows.length === 0) {
    await assertPaymentNoLongerFinalizable(db, paymentRecord.id, "charge");
  }
}

async function refundCredits(
  db: PaymentDatabase,
  paymentRecord: PaymentRecord,
  transaction: ReservationTransaction,
  now: Date,
  reason?: string,
): Promise<void> {
  if (transaction.type === "free_trial") {
    await refundFreeTrialCredits(db, paymentRecord, transaction, now, reason);
    return;
  }

  await refundReservedCredits(db, paymentRecord, transaction, now, reason);
}

async function refundReservedCredits(
  db: PaymentDatabase,
  paymentRecord: PaymentRecord,
  transaction: ReservationTransaction,
  now: Date,
  reason?: string,
): Promise<void> {
  const amount = Math.abs(transaction.amount);
  const refundEntryId = getLedgerEntryId(paymentRecord.id, "refund");
  const createdAt = toSqlTimestamp(now);
  const client = getD1Client(db);
  const results = await client.batch([
    client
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
          created_at
        )
        select
          ?,
          ?,
          'refund',
          ?,
          balance + ?,
          ?,
          ?,
          ?,
          ?,
          ?
        from credit_balances
        where user_id = ?
          and reserved_balance >= ?
          and exists (
            select 1
            from job_payment_records
            where id = ?
              and payment_status in ('reserved', 'free_trial')
          )
        on conflict(id) do nothing
      `)
      .bind(
        refundEntryId,
        paymentRecord.userId,
        amount,
        amount,
        paymentRecord.serviceType,
        paymentRecord.jobId,
        reason ?? `Refund for failed ${paymentRecord.serviceType} job`,
        JSON.stringify({ originalTransactionId: transaction.id }),
        createdAt,
        paymentRecord.userId,
        amount,
        paymentRecord.id,
      ),
    client
      .prepare(`
        update credit_balances
        set
          balance = balance + ?,
          reserved_balance = reserved_balance - ?,
          updated_at = ?
        where user_id = ?
          and reserved_balance >= ?
          and exists (
            select 1
            from credit_transactions
            where id = ?
          )
          and exists (
            select 1
            from job_payment_records
            where id = ?
              and payment_status in ('reserved', 'free_trial')
          )
        returning user_id
      `)
      .bind(
        amount,
        amount,
        createdAt,
        paymentRecord.userId,
        amount,
        refundEntryId,
        paymentRecord.id,
      ),
    client
      .prepare(`
        update job_payment_records
        set payment_status = 'refunded', updated_at = ?
        where id = ?
          and payment_status in ('reserved', 'free_trial')
          and exists (
            select 1
            from credit_transactions
            where id = ?
          )
        returning id
      `)
      .bind(createdAt, paymentRecord.id, refundEntryId),
  ]);

  const statusRows = getBatchRows<{ id: string }>(results, 2);
  if (statusRows.length === 0) {
    await assertPaymentNoLongerFinalizable(db, paymentRecord.id, "refund");
  }
}

async function refundFreeTrialCredits(
  db: PaymentDatabase,
  paymentRecord: PaymentRecord,
  transaction: ReservationTransaction,
  now: Date,
  reason?: string,
): Promise<void> {
  const amount = Math.abs(transaction.amount);
  const refundEntryId = getLedgerEntryId(paymentRecord.id, "refund");
  const createdAt = toSqlTimestamp(now);
  const client = getD1Client(db);
  const results = await client.batch([
    client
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
          created_at
        )
        select
          ?,
          ?,
          'refund',
          ?,
          balance,
          ?,
          ?,
          ?,
          ?,
          ?
        from credit_balances
        where user_id = ?
          and free_trial_used >= ?
          and exists (
            select 1
            from job_payment_records
            where id = ?
              and payment_status in ('reserved', 'free_trial')
          )
        on conflict(id) do nothing
      `)
      .bind(
        refundEntryId,
        paymentRecord.userId,
        amount,
        paymentRecord.serviceType,
        paymentRecord.jobId,
        reason ?? `Refund for failed ${paymentRecord.serviceType} job`,
        JSON.stringify({ originalTransactionId: transaction.id }),
        createdAt,
        paymentRecord.userId,
        amount,
        paymentRecord.id,
      ),
    client
      .prepare(`
        update credit_balances
        set free_trial_used = free_trial_used - ?, updated_at = ?
        where user_id = ?
          and free_trial_used >= ?
          and exists (
            select 1
            from credit_transactions
            where id = ?
          )
          and exists (
            select 1
            from job_payment_records
            where id = ?
              and payment_status in ('reserved', 'free_trial')
          )
        returning user_id
      `)
      .bind(
        amount,
        createdAt,
        paymentRecord.userId,
        amount,
        refundEntryId,
        paymentRecord.id,
      ),
    client
      .prepare(`
        update job_payment_records
        set payment_status = 'refunded', updated_at = ?
        where id = ?
          and payment_status in ('reserved', 'free_trial')
          and exists (
            select 1
            from credit_transactions
            where id = ?
          )
        returning id
      `)
      .bind(createdAt, paymentRecord.id, refundEntryId),
  ]);

  const statusRows = getBatchRows<{ id: string }>(results, 2);
  if (statusRows.length === 0) {
    await assertPaymentNoLongerFinalizable(db, paymentRecord.id, "refund");
  }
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
  const paymentRecord = await db.query.jobPaymentRecords.findFirst({
    where: and(
      eq(jobPaymentRecords.jobId, jobId),
      eq(jobPaymentRecords.serviceType, serviceType),
    ),
  });

  if (!paymentRecord) {
    console.log(`No payment record found for job ${jobId} (${serviceType})`);
    return;
  }

  if (!isFinalizablePaymentStatus(paymentRecord.paymentStatus)) {
    return;
  }

  const now = new Date();
  const targetStatus = success ? "charged" : "refunded";

  if (!paymentRecord.reservationTransactionId) {
    await claimTerminalPaymentStatus(db, paymentRecord.id, targetStatus, now);
    return;
  }

  const transaction = await getReservationTransaction(
    db,
    paymentRecord.reservationTransactionId,
  );

  if (success) {
    await confirmCreditUsage(db, paymentRecord, transaction, now);
    return;
  }

  await refundCredits(db, paymentRecord, transaction, now);
}

export async function refundJobPaymentRecord(
  db: PaymentDatabase,
  paymentRecordId: string,
  reason: string,
): Promise<void> {
  const paymentRecord = await db.query.jobPaymentRecords.findFirst({
    where: eq(jobPaymentRecords.id, paymentRecordId),
  });
  if (!paymentRecord) {
    return;
  }

  if (!isFinalizablePaymentStatus(paymentRecord.paymentStatus)) {
    return;
  }

  const now = new Date();

  if (!paymentRecord.reservationTransactionId) {
    await claimTerminalPaymentStatus(db, paymentRecord.id, "refunded", now);
    return;
  }

  const transaction = await getReservationTransaction(
    db,
    paymentRecord.reservationTransactionId,
  );
  await refundCredits(db, paymentRecord, transaction, now, reason);
}
