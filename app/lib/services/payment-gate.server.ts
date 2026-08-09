import {
  finalizeJobPayment as finalizeSharedJobPayment,
  refundJobPaymentRecord,
} from "@workers/shared/payment";
import { and, eq } from "drizzle-orm";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  creditTransactions,
  type JOB_PAYMENT_STATUS,
  jobPaymentRecords,
} from "~/lib/database/schema";
import {
  createCreditReservationBatchPlan,
  getCreditBalance,
  resolveCreditReservationBatchResult,
  type ServiceType,
} from "./credits.server";

export type PaymentEligibilityReason =
  | "admin_free"
  | "free_trial"
  | "has_credits"
  | "insufficient_credits";

export type PaymentEligibility = {
  canProceed: boolean;
  reason: PaymentEligibilityReason;
  requiresPayment: boolean;
  freeTrialRemaining: number;
  creditBalance: number;
};

/**
 * Check if a user is eligible to run a paid service
 */
export async function checkPaymentEligibility(
  userId: string,
  userRole: string,
  _serviceType: ServiceType,
  creditsRequired = CREDITS_PER_ANALYSIS,
): Promise<PaymentEligibility> {
  // Admin users always get free access
  if (isAdminRole(userRole)) {
    const balance = await getCreditBalance(userId);
    return {
      canProceed: true,
      reason: "admin_free",
      requiresPayment: false,
      freeTrialRemaining: balance.freeTrialRemaining,
      creditBalance: balance.balance,
    };
  }

  // Check credit balance
  const balance = await getCreditBalance(userId);

  // Free trial credits available (need CREDITS_PER_ANALYSIS credits for one analysis)
  if (balance.freeTrialRemaining >= creditsRequired) {
    return {
      canProceed: true,
      reason: "free_trial",
      requiresPayment: false,
      freeTrialRemaining: balance.freeTrialRemaining,
      creditBalance: balance.balance,
    };
  }

  // Purchased credits available (need CREDITS_PER_ANALYSIS credits for one analysis)
  if (balance.balance >= creditsRequired) {
    return {
      canProceed: true,
      reason: "has_credits",
      requiresPayment: false,
      freeTrialRemaining: balance.freeTrialRemaining,
      creditBalance: balance.balance,
    };
  }

  // No credits available - payment required
  return {
    canProceed: false,
    reason: "insufficient_credits",
    requiresPayment: true,
    freeTrialRemaining: balance.freeTrialRemaining,
    creditBalance: balance.balance,
  };
}

export type JobPaymentStatus = (typeof JOB_PAYMENT_STATUS)[number];

export type PaymentResult = {
  canProceed: boolean;
  paymentRecordId: string | null;
  paymentStatus: JobPaymentStatus | null;
  transactionId: string | null;
  reason: PaymentEligibilityReason;
  freeTrialRemaining: number;
  creditBalance: number;
};

type JobPaymentRecord = typeof jobPaymentRecords.$inferSelect;

function getPaymentD1Client(): D1Database {
  const client = (db as typeof db & { $client?: D1Database }).$client;
  if (!client) {
    throw new Error("payment_d1_client_unavailable");
  }
  return client;
}

function getD1BatchRows<T>(results: D1Result[], index: number): T[] {
  return (results[index]?.results ?? []) as T[];
}

function toSqlTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

async function findJobPaymentRecord(
  serviceType: ServiceType,
  jobId: string,
): Promise<JobPaymentRecord | undefined> {
  return db.query.jobPaymentRecords.findFirst({
    where: and(
      eq(jobPaymentRecords.serviceType, serviceType),
      eq(jobPaymentRecords.jobId, jobId),
    ),
  });
}

async function resolveExistingJobPayment(input: {
  record: JobPaymentRecord;
  userId: string;
  userRole: string;
  serviceType: ServiceType;
  jobId: string;
  creditsRequired: number;
}): Promise<PaymentResult> {
  const { record } = input;
  if (
    record.userId !== input.userId ||
    record.serviceType !== input.serviceType ||
    record.jobId !== input.jobId
  ) {
    throw new Error(`job_payment_record_conflict:${input.jobId}`);
  }

  const balance = await getCreditBalance(input.userId);
  if (record.paymentStatus === "free_admin") {
    if (
      !isAdminRole(input.userRole) ||
      record.creditsCharged !== 0 ||
      record.reservationTransactionId
    ) {
      throw new Error(`job_payment_record_invalid:${record.id}`);
    }
    return {
      canProceed: true,
      paymentRecordId: record.id,
      paymentStatus: record.paymentStatus,
      transactionId: null,
      reason: "admin_free",
      freeTrialRemaining: balance.freeTrialRemaining,
      creditBalance: balance.balance,
    };
  }

  if (
    record.creditsCharged !== input.creditsRequired ||
    !record.reservationTransactionId
  ) {
    throw new Error(`job_payment_record_invalid:${record.id}`);
  }

  const reservation = await db.query.creditTransactions.findFirst({
    where: eq(creditTransactions.id, record.reservationTransactionId),
  });
  if (
    !reservation ||
    reservation.userId !== input.userId ||
    reservation.serviceType !== input.serviceType ||
    reservation.jobId !== input.jobId ||
    reservation.amount !== -input.creditsRequired ||
    (reservation.type !== "free_trial" && reservation.type !== "reservation")
  ) {
    throw new Error(`job_payment_reservation_invalid:${record.id}`);
  }

  if (
    (record.paymentStatus === "free_trial" &&
      reservation.type !== "free_trial") ||
    (record.paymentStatus === "reserved" && reservation.type !== "reservation")
  ) {
    throw new Error(`job_payment_status_invalid:${record.id}`);
  }

  return {
    canProceed: true,
    paymentRecordId: record.id,
    paymentStatus: record.paymentStatus,
    transactionId: reservation.id,
    reason: reservation.type === "free_trial" ? "free_trial" : "has_credits",
    freeTrialRemaining: balance.freeTrialRemaining,
    creditBalance: balance.balance,
  };
}

/**
 * Process payment for a job
 * This creates a payment record and reserves credits if needed
 */
export async function processJobPayment(
  userId: string,
  userRole: string,
  jobId: string | null,
  serviceType: ServiceType,
  creditsRequired = CREDITS_PER_ANALYSIS,
): Promise<PaymentResult> {
  if (!Number.isSafeInteger(creditsRequired) || creditsRequired <= 0) {
    throw new Error("invalid_credit_amount");
  }

  const now = new Date();
  const paymentRecordId = crypto.randomUUID();
  const provisionalJobId = jobId ?? paymentRecordId;

  const existingPayment = await findJobPaymentRecord(
    serviceType,
    provisionalJobId,
  );
  if (existingPayment) {
    return resolveExistingJobPayment({
      record: existingPayment,
      userId,
      userRole,
      serviceType,
      jobId: provisionalJobId,
      creditsRequired,
    });
  }

  // Admin users - free access
  if (isAdminRole(userRole)) {
    await getCreditBalance(userId);
    await db
      .insert(jobPaymentRecords)
      .values({
        id: paymentRecordId,
        userId,
        serviceType,
        jobId: provisionalJobId,
        paymentStatus: "free_admin",
        creditsCharged: 0,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();

    const persistedPayment = await findJobPaymentRecord(
      serviceType,
      provisionalJobId,
    );
    if (!persistedPayment) {
      throw new Error(`job_payment_record_create_failed:${provisionalJobId}`);
    }
    return resolveExistingJobPayment({
      record: persistedPayment,
      userId,
      userRole,
      serviceType,
      jobId: provisionalJobId,
      creditsRequired,
    });
  }

  const client = getPaymentD1Client();
  const reservationTransactionId = `${paymentRecordId}:reservation`;
  const reservationPlan = createCreditReservationBatchPlan({
    client,
    userId,
    serviceType,
    jobId: provisionalJobId,
    amount: creditsRequired,
    transactionId: reservationTransactionId,
    now,
  });

  const timestamp = toSqlTimestamp(now);
  const paymentResultIndex = reservationPlan.statements.length;
  const paymentStatement = client
    .prepare(`
      insert into job_payment_records (
        id,
        user_id,
        service_type,
        job_id,
        payment_status,
        reservation_transaction_id,
        credits_charged,
        created_at,
        updated_at
      )
      select
        ?,
        reservation.user_id,
        ?,
        ?,
        case
          when reservation.type = 'free_trial' then 'free_trial'
          else 'reserved'
        end,
        reservation.id,
        ?,
        ?,
        ?
      from credit_transactions as reservation
      where reservation.id = ?
        and reservation.user_id = ?
        and reservation.amount = ?
        and reservation.service_type = ?
        and reservation.job_id is ?
        and reservation.type in ('free_trial', 'reservation')
      returning id, payment_status as paymentStatus
    `)
    .bind(
      paymentRecordId,
      serviceType,
      provisionalJobId,
      creditsRequired,
      timestamp,
      timestamp,
      reservationTransactionId,
      userId,
      -creditsRequired,
      serviceType,
      provisionalJobId,
    );

  let results: D1Result[];
  try {
    results = await client.batch([
      ...reservationPlan.statements,
      paymentStatement,
    ]);
  } catch (error) {
    const concurrentPayment = await findJobPaymentRecord(
      serviceType,
      provisionalJobId,
    );
    if (concurrentPayment) {
      return resolveExistingJobPayment({
        record: concurrentPayment,
        userId,
        userRole,
        serviceType,
        jobId: provisionalJobId,
        creditsRequired,
      });
    }
    throw error;
  }

  const reservation = await resolveCreditReservationBatchResult({
    client,
    plan: reservationPlan,
    results,
  });
  const paymentRows = getD1BatchRows<{
    id: string;
    paymentStatus: "free_trial" | "reserved";
  }>(results, paymentResultIndex);

  if (!reservation.canProceed) {
    const concurrentPayment = await findJobPaymentRecord(
      serviceType,
      provisionalJobId,
    );
    if (concurrentPayment) {
      return resolveExistingJobPayment({
        record: concurrentPayment,
        userId,
        userRole,
        serviceType,
        jobId: provisionalJobId,
        creditsRequired,
      });
    }
    return {
      canProceed: false,
      paymentRecordId: null,
      paymentStatus: null,
      transactionId: null,
      reason: "insufficient_credits",
      freeTrialRemaining: reservation.freeTrialRemaining,
      creditBalance: reservation.balance,
    };
  }

  const paymentRow = paymentRows[0];
  if (paymentRows.length !== 1 || !paymentRow) {
    throw new Error(`job_payment_reservation_incomplete:${provisionalJobId}`);
  }

  const paymentStatus: JobPaymentStatus = paymentRow.paymentStatus;

  return {
    canProceed: true,
    paymentRecordId: paymentRow.id,
    paymentStatus,
    transactionId: reservation.transactionId,
    reason: reservation.type === "free_trial" ? "free_trial" : "has_credits",
    freeTrialRemaining: reservation.freeTrialRemaining,
    creditBalance: reservation.balance,
  };
}

/**
 * Update the job ID on a payment record after job creation
 */
export async function updateJobPaymentRecord(
  paymentRecordId: string,
  updates: { jobId?: string },
): Promise<void> {
  const now = new Date();
  await db
    .update(jobPaymentRecords)
    .set({
      ...updates,
      updatedAt: now,
    })
    .where(eq(jobPaymentRecords.id, paymentRecordId));
}

/**
 * Finalize payment when a job completes or fails
 */
export async function finalizeJobPayment(
  jobId: string,
  serviceType: ServiceType,
  success: boolean,
): Promise<void> {
  await finalizeSharedJobPayment(db, jobId, serviceType, success);
}

/**
 * Refund (or cancel) a payment reservation when a job is skipped or fails
 * before reaching worker finalization.
 */
export async function refundPaymentRecord(
  paymentRecordId: string,
  reason: string,
): Promise<void> {
  await refundJobPaymentRecord(db, paymentRecordId, reason);
}

/**
 * Get payment record for a job
 */
export async function getJobPaymentRecord(
  jobId: string,
  serviceType: ServiceType,
) {
  return db.query.jobPaymentRecords.findFirst({
    where: and(
      eq(jobPaymentRecords.jobId, jobId),
      eq(jobPaymentRecords.serviceType, serviceType),
    ),
  });
}

/**
 * Custom error for payment required scenarios
 */
export class PaymentRequiredError extends Error {
  constructor(
    public reason: PaymentEligibilityReason,
    public creditBalance: number,
    public freeTrialRemaining = 0,
  ) {
    super(`Payment required: ${reason}`);
    this.name = "PaymentRequiredError";
  }
}
