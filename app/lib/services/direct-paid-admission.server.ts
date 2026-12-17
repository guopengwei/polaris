import { refundUnadmittedDirectPayment } from "@workers/shared/payment";
import { and, eq, inArray, sql } from "drizzle-orm";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { guidelineJobs, jobPaymentRecords } from "~/lib/database/schema";
import { PaymentRequiredError, processJobPayment } from "./payment-gate.server";

const legacyTypes = {
  second_opinion: "second-opinion",
  guideline_analysis: "analysis",
  guideline_recommendation: "recommendation",
} as const;

type DirectAdmission = {
  serviceType: keyof typeof legacyTypes;
  userId: string;
  userRole: string;
  patientId: string;
  contextHash: string;
  scope: readonly unknown[];
};

const scopeKey = sql`json_extract(CASE WHEN json_valid(metadata) THEN metadata END, '$.directAdmission.scopeHash')`;
const unsettled = [
  "reserving",
  "reserved",
  "free_trial",
  "charging",
  "refunding",
] as const;

export async function admitDirectPaidJob<
  T extends { jobId: string | null; queued: boolean; cached?: boolean },
>(input: DirectAdmission, dispatch: (jobId: string) => Promise<T>) {
  const { serviceType, userId, userRole, patientId, contextHash } = input;
  if (isAdminRole(userRole)) {
    const jobId = crypto.randomUUID();
    const payment = await processJobPayment(
      userId,
      userRole,
      jobId,
      serviceType,
    );
    const result = await dispatch(jobId);
    return {
      ...result,
      paymentRecordId: result.jobId === jobId ? payment.paymentRecordId : null,
    };
  }

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(
      JSON.stringify([patientId, contextHash, input.scope]),
    ),
  );
  const scopeHash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

  // Scope coalesces unresolved repeats only. Terminal operations are immutable;
  // later explicitly requested reruns may acquire a new operation.
  const now = new Date();
  const id = crypto.randomUUID();
  const proposedJobId = crypto.randomUUID();
  const filter = and(
    eq(jobPaymentRecords.userId, userId),
    eq(jobPaymentRecords.serviceType, serviceType),
    sql`${scopeKey} = ${scopeHash}`,
    inArray(jobPaymentRecords.paymentStatus, unsettled),
  );
  await db
    .insert(jobPaymentRecords)
    .values({
      id,
      jobId: proposedJobId,
      userId,
      serviceType,
      paymentStatus: "reserving",
      reservationTransactionId: `${id}:reservation`,
      creditsCharged: CREDITS_PER_ANALYSIS,
      metadata: JSON.stringify({
        pendingAdmission: "direct",
        directAdmission: { scopeHash, patientId, contextHash },
      }),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
  const receipt = await db.query.jobPaymentRecords.findFirst({ where: filter });
  if (!receipt) throw new Error("direct_payment_admission_unconfirmed");
  const jobId = receipt.jobId;

  const readOwner = () =>
    db.query.guidelineJobs.findFirst({
      columns: { id: true, status: true },
      where: and(
        eq(guidelineJobs.id, jobId),
        eq(guidelineJobs.type, legacyTypes[serviceType]),
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.contextHash, contextHash),
      ),
    });

  if (receipt.paymentStatus === "refunding")
    throw new Error("direct_payment_admission_settling");
  if (receipt.paymentStatus !== "charging") {
    const payment = await processJobPayment(
      userId,
      userRole,
      jobId,
      serviceType,
    );
    if (!payment.canProceed)
      throw new PaymentRequiredError(
        payment.reason,
        payment.creditBalance,
        payment.freeTrialRemaining,
      );
    if (payment.paymentRecordId !== receipt.id)
      throw new Error("direct_payment_admission_identity_conflict");
  }

  // Retry only this exact persisted identity. Legacy owner insertion and
  // orphan compensation are fenced in D1, even when responses are lost.
  let result: T;
  try {
    result = await dispatch(jobId);
  } catch {
    const owner = await readOwner();
    if (owner?.status === "failed") throw new Error("direct_paid_job_failed");
    result = await dispatch(jobId);
  }

  if (result.jobId === jobId) {
    if (!(await readOwner()))
      throw new Error("direct_paid_job_owner_unconfirmed");
    return { ...result, paymentRecordId: receipt.id };
  }
  if (result.queued || !(result.cached || result.jobId)) {
    throw new Error("direct_paid_job_invalid_reuse_receipt");
  }
  // Only a proved cache hit or reuse on another owner is compensable.
  // Never refund on an exception or if this identity has acquired an owner.
  await refundUnadmittedDirectPayment(db, receipt.id, `${serviceType}_reused`);
  return { ...result, paymentRecordId: null };
}
