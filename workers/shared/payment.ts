import { and, asc, eq, inArray, lte, or, sql } from "drizzle-orm";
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
  if (claimed?.paymentStatus === terminal) return;
  if (!claimed || claimed.paymentStatus !== transition) {
    if (
      ["his_export", "patient_education"].includes(payment.serviceType) &&
      !["free_admin", "free_upgrade"].includes(claimed?.paymentStatus ?? "")
    ) {
      throw new Error("professional_payment_settlement_conflict");
    }
    return;
  }

  if (!claimed.reservationTransactionId) {
    if (["his_export", "patient_education"].includes(claimed.serviceType))
      throw new Error("payment_reservation_missing");
    // Preserve legacy no-ledger settlement for historical non-report owners.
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
  assertReservation(claimed, reservation);
  if (action === "charge") {
    await insertUsage(db, claimed, reservation, now);
    await insertRelease(db, claimed, reservation, now);
  } else {
    await insertRefund(db, claimed, reservation, now, reason);
  }

  const evidenceId = `${claimed.id}:${action === "charge" ? "usage" : "refund"}`;
  if (
    !(await hasLedgerEntry(db, evidenceId)) ||
    (action === "charge" &&
      !(await hasLedgerEntry(db, `${claimed.id}:release`)))
  ) {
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
  if (!payment) {
    if (serviceType === "his_export" || serviceType === "patient_education")
      throw new Error("professional_payment_missing");
    return;
  }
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

function assertReservation(
  payment: PaymentRecord,
  reservation: ReservationTransaction,
) {
  if (
    reservation.id !== payment.reservationTransactionId ||
    reservation.userId !== payment.userId ||
    reservation.jobId !== payment.jobId ||
    reservation.serviceType !== payment.serviceType ||
    reservation.amount !== -payment.creditsCharged ||
    payment.creditsCharged <= 0 ||
    (reservation.type !== "free_trial" && reservation.type !== "reservation")
  ) {
    throw new Error("payment_reservation_identity_conflict");
  }
}

const admissionMarker = sql`json_extract(CASE WHEN json_valid(job_payment_records.metadata) THEN job_payment_records.metadata END,'$.pendingAdmission')`;
const directAdmission = sql`${admissionMarker} = 'direct'`;
const directOwnerExists = sql`EXISTS (SELECT 1 FROM guideline_jobs g
    WHERE g.id=job_payment_records.job_id AND g.type=CASE job_payment_records.service_type
      WHEN 'second_opinion' THEN 'second-opinion'
      WHEN 'guideline_analysis' THEN 'analysis'
      WHEN 'guideline_recommendation' THEN 'recommendation' END
    AND g.patient_id=json_extract(CASE WHEN json_valid(job_payment_records.metadata) THEN job_payment_records.metadata END,'$.directAdmission.patientId')
    AND g.context_hash=json_extract(CASE WHEN json_valid(job_payment_records.metadata) THEN job_payment_records.metadata END,'$.directAdmission.contextHash'))`;
// Never infer admission from a queue acknowledgement. Marked orphan candidates
// and legacy interrupted claims can be compensated only with no work receipt.
const noAdmission = sql`NOT EXISTS (SELECT 1 FROM llm_jobs j WHERE j.id=job_payment_records.job_id)
  AND NOT EXISTS (SELECT 1 FROM document_processing_jobs d WHERE d.id=job_payment_records.job_id)
  AND NOT EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.payment_record_id=job_payment_records.id)
  AND NOT EXISTS (SELECT 1 FROM credit_transactions t WHERE t.source_transaction_id=job_payment_records.reservation_transaction_id)
  AND NOT (coalesce(${directAdmission},0) AND ${directOwnerExists})`;
const pendingAdmission = sql`${admissionMarker} IN ('professional','recovery','direct')`;
const hasReservation = sql`EXISTS (SELECT 1 FROM credit_transactions t WHERE t.id=job_payment_records.reservation_transaction_id)`;

export async function refundUnadmittedDirectPayment(
  db: PaymentDatabase,
  paymentRecordId: string,
  reason: string,
): Promise<void> {
  await refundUnadmittedPayment(db, paymentRecordId, reason, directAdmission);
}

export async function refundUnadmittedTrialPayment(
  db: PaymentDatabase,
  paymentRecordId: string,
  reason: string,
): Promise<void> {
  await refundUnadmittedPayment(
    db,
    paymentRecordId,
    reason,
    sql`${admissionMarker} = 'recovery' AND ${jobPaymentRecords.serviceType} = 'trial_matcher'`,
  );
}

async function refundUnadmittedPayment(
  db: PaymentDatabase,
  paymentRecordId: string,
  reason: string,
  admissionFilter: ReturnType<typeof sql>,
): Promise<void> {
  const now = new Date();
  const [receipt] = await db
    .update(jobPaymentRecords)
    .set({ paymentStatus: "refunding", updatedAt: now })
    .where(
      and(
        eq(jobPaymentRecords.id, paymentRecordId),
        admissionFilter,
        inArray(jobPaymentRecords.paymentStatus, RESERVATION_STATUSES),
        noAdmission,
      ),
    )
    .returning();
  if (receipt) await settlePayment(db, receipt, "refund", now, reason);
}

export async function reconcileTransitionalJobPayments(
  db: PaymentDatabase,
  olderThan: Date,
): Promise<number> {
  const stale = await db
    .select()
    .from(jobPaymentRecords)
    .where(
      and(
        lte(jobPaymentRecords.updatedAt, olderThan),
        or(
          inArray(jobPaymentRecords.paymentStatus, [
            "reserving",
            "charging",
            "refunding",
          ]),
          and(
            noAdmission,
            or(
              and(
                eq(jobPaymentRecords.paymentStatus, "reservation_failed"),
                hasReservation,
              ),
              and(
                inArray(jobPaymentRecords.paymentStatus, RESERVATION_STATUSES),
                pendingAdmission,
              ),
            ),
          ),
        ),
      ),
    )
    .orderBy(asc(jobPaymentRecords.updatedAt))
    .limit(25);
  let recovered = 0;
  let conflicts = 0;
  for (const payment of stale) {
    try {
      if (
        payment.paymentStatus === "charging" ||
        payment.paymentStatus === "refunding"
      ) {
        await settlePayment(
          db,
          payment,
          payment.paymentStatus === "charging" ? "charge" : "refund",
          new Date(),
        );
      } else {
        if (!payment.reservationTransactionId)
          throw new Error("reservation_identity_missing");
        const reservation = await db.query.creditTransactions.findFirst({
          where: eq(creditTransactions.id, payment.reservationTransactionId),
        });
        if (reservation) assertReservation(payment, reservation);
        const unchanged = and(
          eq(jobPaymentRecords.id, payment.id),
          eq(jobPaymentRecords.paymentStatus, payment.paymentStatus),
          eq(jobPaymentRecords.updatedAt, payment.updatedAt),
          eq(
            jobPaymentRecords.reservationTransactionId,
            payment.reservationTransactionId,
          ),
        );
        if (!reservation) {
          if (payment.paymentStatus !== "reserving")
            throw new Error("reservation_missing");
          await db
            .update(jobPaymentRecords)
            .set({ paymentStatus: "reservation_failed", updatedAt: new Date() })
            .where(and(unchanged, sql`NOT (${hasReservation})`));
        } else {
          const [claimed] = await db
            .update(jobPaymentRecords)
            .set({
              paymentStatus: sql`CASE WHEN ${noAdmission} THEN 'refunding' ELSE ${reservation.type === "free_trial" ? "free_trial" : "reserved"} END`,
              updatedAt: new Date(),
            })
            .where(unchanged)
            .returning();
          if (claimed?.paymentStatus === "refunding")
            await settlePayment(
              db,
              claimed,
              "refund",
              new Date(),
              "unadmitted_reservation",
            );
        }
      }
      recovered++;
    } catch {
      // A corrupt historical receipt must not starve unrelated recoveries.
      conflicts++;
      await db
        .update(jobPaymentRecords)
        .set({ updatedAt: new Date() })
        .where(
          and(
            eq(jobPaymentRecords.id, payment.id),
            eq(jobPaymentRecords.updatedAt, payment.updatedAt),
          ),
        );
    }
  }
  if (conflicts) throw new Error("payment_reconciliation_pending");
  return recovered;
}
