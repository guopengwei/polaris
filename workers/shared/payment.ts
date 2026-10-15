import { and, eq, inArray, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  creditTransactions,
  jobPaymentRecords,
  type SERVICE_TYPE_VALUES,
} from "~/lib/database/schema";

export type ServiceType = (typeof SERVICE_TYPE_VALUES)[number];
type PaymentDatabase = DrizzleD1Database<typeof schema>;
type PaymentRecord = typeof jobPaymentRecords.$inferSelect;
type ReservationTransaction = typeof creditTransactions.$inferSelect;
type SettlementAction = "charge" | "refund";

const RESERVATION_STATUSES = ["reserved", "free_trial"] as const;

function getD1Client(db: PaymentDatabase): D1Database {
  const client = (db as PaymentDatabase & { $client?: D1Database }).$client;
  if (!client) throw new Error("payment_d1_client_unavailable");
  return client;
}

function toSqlTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

async function claimSettlement(
  db: PaymentDatabase,
  paymentRecordId: string,
  action: SettlementAction,
  now: Date,
): Promise<PaymentRecord | undefined> {
  const transition = action === "charge" ? "charging" : "refunding";
  await db
    .update(jobPaymentRecords)
    .set({ paymentStatus: transition, updatedAt: now })
    .where(
      and(
        eq(jobPaymentRecords.id, paymentRecordId),
        inArray(jobPaymentRecords.paymentStatus, RESERVATION_STATUSES),
      ),
    );
  return db.query.jobPaymentRecords.findFirst({
    where: eq(jobPaymentRecords.id, paymentRecordId),
  });
}

async function getReservation(
  db: PaymentDatabase,
  transactionId: string,
): Promise<ReservationTransaction> {
  const transaction = await db.query.creditTransactions.findFirst({
    where: eq(creditTransactions.id, transactionId),
  });
  if (
    !transaction ||
    (transaction.type !== "reservation" && transaction.type !== "free_trial")
  ) {
    throw new Error(`payment_reservation_invalid:${transactionId}`);
  }
  return transaction;
}

async function hasLedgerEntry(
  db: PaymentDatabase,
  id: string,
): Promise<boolean> {
  return Boolean(
    await db.query.creditTransactions.findFirst({
      columns: { id: true },
      where: eq(creditTransactions.id, id),
    }),
  );
}

async function insertUsage(
  db: PaymentDatabase,
  payment: PaymentRecord,
  reservation: ReservationTransaction,
  now: Date,
): Promise<void> {
  const id = `${payment.id}:usage`;
  if (await hasLedgerEntry(db, id)) return;
  const amount = Math.abs(reservation.amount);
  await getD1Client(db)
    .prepare(`
      insert into credit_transactions (
        id, user_id, type, amount, balance_after, service_type, job_id,
        description, metadata, mutation_mode, source_transaction_id, created_at
      )
      select ?, ?, 'usage', ?, balance, ?, ?, ?, ?, 'trigger_v1', ?, ?
      from credit_balances where user_id = ?
    `)
    .bind(
      id,
      payment.userId,
      -amount,
      payment.serviceType,
      payment.jobId,
      `Credit used for ${payment.serviceType}`,
      JSON.stringify({ reservationId: reservation.id }),
      reservation.id,
      toSqlTimestamp(now),
      payment.userId,
    )
    .run();
}

async function insertRelease(
  db: PaymentDatabase,
  payment: PaymentRecord,
  reservation: ReservationTransaction,
  now: Date,
): Promise<void> {
  const id = `${payment.id}:release`;
  if (await hasLedgerEntry(db, id)) return;
  await getD1Client(db)
    .prepare(`
      insert into credit_transactions (
        id, user_id, type, amount, balance_after, service_type, job_id,
        description, metadata, mutation_mode, source_transaction_id, created_at
      )
      select ?, ?, 'release', 0, balance, ?, ?, ?, ?, 'trigger_v1', ?, ?
      from credit_balances where user_id = ?
    `)
    .bind(
      id,
      payment.userId,
      payment.serviceType,
      payment.jobId,
      `Reservation released for ${payment.serviceType}`,
      JSON.stringify({ reservationId: reservation.id }),
      reservation.id,
      toSqlTimestamp(now),
      payment.userId,
    )
    .run();
}

async function insertRefund(
  db: PaymentDatabase,
  payment: PaymentRecord,
  reservation: ReservationTransaction,
  now: Date,
  reason?: string,
): Promise<void> {
  const id = `${payment.id}:refund`;
  if (await hasLedgerEntry(db, id)) return;
  const amount = Math.abs(reservation.amount);
  await getD1Client(db)
    .prepare(`
      insert into credit_transactions (
        id, user_id, type, amount, balance_after, service_type, job_id,
        description, metadata, mutation_mode, source_transaction_id, created_at
      )
      select ?, ?, 'refund', ?,
        balance + case when ? = 'reservation' then ? else 0 end,
        ?, ?, ?, ?, 'trigger_v1', ?, ?
      from credit_balances where user_id = ?
    `)
    .bind(
      id,
      payment.userId,
      amount,
      reservation.type,
      amount,
      payment.serviceType,
      payment.jobId,
      reason ?? `Refund for failed ${payment.serviceType} job`,
      JSON.stringify({ originalTransactionId: reservation.id }),
      reservation.id,
      toSqlTimestamp(now),
      payment.userId,
    )
    .run();
}

async function settlePayment(
  db: PaymentDatabase,
  payment: PaymentRecord,
  action: SettlementAction,
  now: Date,
  reason?: string,
): Promise<void> {
  const transition = action === "charge" ? "charging" : "refunding";
  const terminal = action === "charge" ? "charged" : "refunded";
  const claimed = await claimSettlement(db, payment.id, action, now);
  if (!claimed || claimed.paymentStatus === terminal) return;
  if (claimed.paymentStatus !== transition) return;

  if (!claimed.reservationTransactionId) {
    await db
      .update(jobPaymentRecords)
      .set({ paymentStatus: terminal, updatedAt: now })
      .where(
        and(
          eq(jobPaymentRecords.id, claimed.id),
          eq(jobPaymentRecords.paymentStatus, transition),
        ),
      );
    return;
  }

  const reservation = await getReservation(
    db,
    claimed.reservationTransactionId,
  );
  if (action === "charge") {
    await insertUsage(db, claimed, reservation, now);
    await insertRelease(db, claimed, reservation, now);
  } else {
    await insertRefund(db, claimed, reservation, now, reason);
  }

  const evidenceId = `${claimed.id}:${action === "charge" ? "usage" : "refund"}`;
  if (!(await hasLedgerEntry(db, evidenceId))) {
    throw new Error(`payment_settlement_evidence_missing:${claimed.id}`);
  }
  await db
    .update(jobPaymentRecords)
    .set({ paymentStatus: terminal, updatedAt: now })
    .where(
      and(
        eq(jobPaymentRecords.id, claimed.id),
        eq(jobPaymentRecords.paymentStatus, transition),
      ),
    );
}

export async function finalizeJobPayment(
  db: PaymentDatabase,
  jobId: string,
  serviceType: ServiceType,
  success: boolean,
): Promise<void> {
  const payment = await db.query.jobPaymentRecords.findFirst({
    where: and(
      or(
        eq(jobPaymentRecords.jobId, jobId),
        sql`${jobPaymentRecords.id} = (SELECT i.payment_record_id FROM case_refresh_items i JOIN llm_jobs j ON j.refresh_item_id=i.id WHERE j.id=${jobId} AND (i.canonical_job_id=j.id OR j.idempotency_key=CASE WHEN i.retry_generation>1 THEN 'case-refresh-item:' || i.id || ':generation:' || i.retry_generation ELSE 'case-refresh-item:' || i.id END))`,
      ),
      eq(jobPaymentRecords.serviceType, serviceType),
    ),
  });
  if (!payment) return;
  await settlePayment(db, payment, success ? "charge" : "refund", new Date());
}

export async function refundJobPaymentRecord(
  db: PaymentDatabase,
  paymentRecordId: string,
  reason: string,
): Promise<void> {
  const payment = await db.query.jobPaymentRecords.findFirst({
    where: eq(jobPaymentRecords.id, paymentRecordId),
  });
  if (!payment) return;
  await settlePayment(db, payment, "refund", new Date(), reason);
}

export async function reconcileTransitionalJobPayments(
  db: PaymentDatabase,
  olderThan: Date,
): Promise<number> {
  const stale = await db.query.jobPaymentRecords.findMany({
    where: inArray(jobPaymentRecords.paymentStatus, [
      "reserving",
      "charging",
      "refunding",
    ]),
  });
  let recovered = 0;
  for (const payment of stale) {
    if (payment.updatedAt > olderThan) continue;
    if (payment.paymentStatus === "reserving") {
      const reservation = payment.reservationTransactionId
        ? await db.query.creditTransactions.findFirst({
            where: eq(creditTransactions.id, payment.reservationTransactionId),
          })
        : null;
      await db
        .update(jobPaymentRecords)
        .set({
          paymentStatus:
            reservation?.type === "free_trial"
              ? "free_trial"
              : reservation?.type === "reservation"
                ? "reserved"
                : "reservation_failed",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(jobPaymentRecords.id, payment.id),
            eq(jobPaymentRecords.paymentStatus, "reserving"),
          ),
        );
      recovered += 1;
      continue;
    }
    await settlePayment(
      db,
      payment,
      payment.paymentStatus === "charging" ? "charge" : "refund",
      new Date(),
    );
    recovered += 1;
  }
  return recovered;
}
