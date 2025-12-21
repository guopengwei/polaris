import { and, eq } from "drizzle-orm";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  type JOB_PAYMENT_STATUS,
  jobPaymentRecords,
} from "~/lib/database/schema";
import {
  confirmCreditUsage,
  getCreditBalance,
  refundCredits,
  reserveCredits,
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
  // Check eligibility first
  const eligibility = await checkPaymentEligibility(
    userId,
    userRole,
    serviceType,
    creditsRequired,
  );

  if (!eligibility.canProceed) {
    return {
      canProceed: false,
      paymentRecordId: null,
      paymentStatus: null,
      transactionId: null,
      reason: eligibility.reason,
      freeTrialRemaining: eligibility.freeTrialRemaining,
      creditBalance: eligibility.creditBalance,
    };
  }

  const now = new Date();
  const paymentRecordId = crypto.randomUUID();
  const provisionalJobId = jobId ?? paymentRecordId;

  // Admin users - free access
  if (eligibility.reason === "admin_free") {
    await db.insert(jobPaymentRecords).values({
      id: paymentRecordId,
      userId,
      serviceType,
      jobId: provisionalJobId,
      paymentStatus: "free_admin",
      creditsCharged: 0,
      createdAt: now,
      updatedAt: now,
    });

    return {
      canProceed: true,
      paymentRecordId,
      paymentStatus: "free_admin",
      transactionId: null,
      reason: "admin_free",
      freeTrialRemaining: eligibility.freeTrialRemaining,
      creditBalance: eligibility.creditBalance,
    };
  }

  // Reserve credits (handles both free trial and purchased)
  const reservation = await reserveCredits(
    userId,
    serviceType,
    provisionalJobId,
    creditsRequired,
  );
  const updatedBalance = await getCreditBalance(userId);

  const paymentStatus: JobPaymentStatus =
    reservation.type === "free_trial" ? "free_trial" : "reserved";

  await db.insert(jobPaymentRecords).values({
    id: paymentRecordId,
    userId,
    serviceType,
    jobId: provisionalJobId,
    paymentStatus,
    reservationTransactionId: reservation.transactionId,
    creditsCharged: creditsRequired,
    createdAt: now,
    updatedAt: now,
  });

  return {
    canProceed: true,
    paymentRecordId,
    paymentStatus,
    transactionId: reservation.transactionId,
    reason: eligibility.reason,
    freeTrialRemaining: updatedBalance.freeTrialRemaining,
    creditBalance: updatedBalance.balance,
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
      await confirmCreditUsage(paymentRecord.reservationTransactionId, jobId);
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
        paymentRecord.reservationTransactionId,
        jobId,
        "Job failed",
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
 * Refund (or cancel) a payment reservation when a job is skipped or fails
 * before reaching worker finalization.
 */
export async function refundPaymentRecord(
  paymentRecordId: string,
  reason: string,
): Promise<void> {
  const record = await db.query.jobPaymentRecords.findFirst({
    where: eq(jobPaymentRecords.id, paymentRecordId),
  });
  if (!record) return;
  if (
    record.paymentStatus === "refunded" ||
    record.paymentStatus === "charged" ||
    record.paymentStatus === "free_admin"
  ) {
    return;
  }

  if (record.reservationTransactionId) {
    await refundCredits(
      record.reservationTransactionId,
      record.jobId ?? "unknown",
      reason,
    );
  }

  const now = new Date();
  await db
    .update(jobPaymentRecords)
    .set({
      paymentStatus: "refunded",
      updatedAt: now,
    })
    .where(eq(jobPaymentRecords.id, paymentRecordId));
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
