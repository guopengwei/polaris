import { refundJobPaymentRecord } from "@workers/shared/payment";
import { and, eq, sql } from "drizzle-orm";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  jobPaymentRecords,
  runAllChildJobs,
  runAllRuns,
  type SERVICE_TYPE_VALUES,
} from "~/lib/database/schema";
import { getCreditBalance, persistCreditReservation } from "./credits.server";

type ServiceType = (typeof SERVICE_TYPE_VALUES)[number];

export type RunAllPaymentChildPlan = {
  childId: string;
  paymentRecordId: string;
  jobId: string;
  serviceType: ServiceType;
  creditsRequired?: number;
};

export type RunAllPaymentReservationResult =
  | {
      canProceed: true;
      paymentRecords: Array<{
        childId: string;
        paymentRecordId: string;
        jobId: string;
        serviceType: ServiceType;
        paymentStatus: "free_admin" | "free_trial" | "reserved";
        reservationTransactionId: string | null;
        creditsCharged: number;
      }>;
    }
  | {
      canProceed: false;
      reason: "insufficient_credits";
      freeTrialRemaining: number;
      creditBalance: number;
    };

export type CreateRunAllPlanResult =
  | (Extract<RunAllPaymentReservationResult, { canProceed: true }> & {
      activeRunConflict: false;
    })
  | {
      canProceed: true;
      activeRunConflict: true;
      paymentRecords: [];
    }
  | (Extract<RunAllPaymentReservationResult, { canProceed: false }> & {
      activeRunConflict: false;
    });

function getD1Client(): D1Database {
  const client = (db as typeof db & { $client?: D1Database }).$client;
  if (!client) throw new Error("run_all_d1_client_unavailable");
  return client;
}

function isActiveRunConflict(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.message} ${String((error as { cause?: unknown }).cause ?? "")}`
      : String(error);
  return (
    message.includes("run_all_runs_active_patient_unique") ||
    message.includes("UNIQUE constraint failed: run_all_runs.patient_id")
  );
}

async function reserveChildPayment(input: {
  userId: string;
  userRole: string;
  child: RunAllPaymentChildPlan;
  now: Date;
}): Promise<
  | Extract<
      RunAllPaymentReservationResult,
      { canProceed: true }
    >["paymentRecords"][number]
  | null
> {
  const amount = input.child.creditsRequired ?? CREDITS_PER_ANALYSIS;
  const reservationId = `${input.child.paymentRecordId}:reservation`;
  const existing = await db.query.jobPaymentRecords.findFirst({
    where: eq(jobPaymentRecords.id, input.child.paymentRecordId),
  });

  if (isAdminRole(input.userRole)) {
    if (!existing) {
      await db.insert(jobPaymentRecords).values({
        id: input.child.paymentRecordId,
        userId: input.userId,
        serviceType: input.child.serviceType,
        jobId: input.child.jobId,
        paymentStatus: "free_admin",
        creditsCharged: 0,
        metadata: JSON.stringify({ runAllChildId: input.child.childId }),
        createdAt: input.now,
        updatedAt: input.now,
      });
    }
    return {
      ...input.child,
      paymentStatus: "free_admin",
      reservationTransactionId: null,
      creditsCharged: 0,
    };
  }

  if (!existing) {
    await db.insert(jobPaymentRecords).values({
      id: input.child.paymentRecordId,
      userId: input.userId,
      serviceType: input.child.serviceType,
      jobId: input.child.jobId,
      paymentStatus: "reserving",
      reservationTransactionId: reservationId,
      creditsCharged: amount,
      metadata: JSON.stringify({ runAllChildId: input.child.childId }),
      createdAt: input.now,
      updatedAt: input.now,
    });
  }

  const payment =
    existing ??
    (await db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.id, input.child.paymentRecordId),
    }));
  if (!payment)
    throw new Error(`run_all_payment_missing:${input.child.paymentRecordId}`);
  if (
    payment.paymentStatus === "reserved" ||
    payment.paymentStatus === "free_trial"
  ) {
    return {
      ...input.child,
      paymentStatus: payment.paymentStatus,
      reservationTransactionId: payment.reservationTransactionId,
      creditsCharged: payment.creditsCharged,
    };
  }
  if (payment.paymentStatus !== "reserving") return null;

  const reserve = () =>
    persistCreditReservation({
      paymentRecordId: payment.id,
      client: getD1Client(),
      userId: input.userId,
      serviceType: input.child.serviceType,
      jobId: input.child.jobId,
      amount,
      transactionId: reservationId,
      now: input.now,
      metadata: { runAllChildId: input.child.childId },
    });
  const reservation = await reserve().catch(reserve);
  if (!reservation.canProceed) {
    await db
      .update(jobPaymentRecords)
      .set({ paymentStatus: "reservation_failed", updatedAt: input.now })
      .where(
        and(
          eq(jobPaymentRecords.id, payment.id),
          eq(jobPaymentRecords.paymentStatus, "reserving"),
          sql`NOT EXISTS (SELECT 1 FROM credit_transactions t WHERE t.id = ${jobPaymentRecords.reservationTransactionId})`,
        ),
      );
    return null;
  }

  const paymentStatus =
    reservation.type === "free_trial" ? "free_trial" : "reserved";
  const [promoted] = await db
    .update(jobPaymentRecords)
    .set({ paymentStatus, updatedAt: input.now })
    .where(
      and(
        eq(jobPaymentRecords.id, payment.id),
        eq(jobPaymentRecords.paymentStatus, "reserving"),
      ),
    )
    .returning({ id: jobPaymentRecords.id });
  if (
    !promoted &&
    !(await db.query.jobPaymentRecords.findFirst({
      where: and(
        eq(jobPaymentRecords.id, payment.id),
        eq(jobPaymentRecords.paymentStatus, paymentStatus),
      ),
    }))
  )
    throw new Error("run_all_payment_claim_lost");
  return {
    ...input.child,
    paymentStatus,
    reservationTransactionId: reservation.transactionId,
    creditsCharged: amount,
  };
}

export async function reserveRunAllPayments(input: {
  userId: string;
  userRole: string;
  childPlans: RunAllPaymentChildPlan[];
  now?: Date;
}): Promise<RunAllPaymentReservationResult> {
  const now = input.now ?? new Date();
  const completed: Extract<
    RunAllPaymentReservationResult,
    { canProceed: true }
  >["paymentRecords"] = [];
  for (const child of input.childPlans) {
    const payment = await reserveChildPayment({
      userId: input.userId,
      userRole: input.userRole,
      child,
      now,
    });
    if (payment) {
      completed.push(payment);
      continue;
    }
    for (const planned of input.childPlans) {
      await refundJobPaymentRecord(
        db,
        planned.paymentRecordId,
        "run_all_reservation_compensation",
      );
    }
    const balance = await getCreditBalance(input.userId);
    return {
      canProceed: false,
      reason: "insufficient_credits",
      freeTrialRemaining: balance.freeTrialRemaining,
      creditBalance: balance.balance,
    };
  }
  return { canProceed: true, paymentRecords: completed };
}

function toPaymentChildPlans(
  childPlans: Array<typeof runAllChildJobs.$inferInsert>,
): RunAllPaymentChildPlan[] {
  return childPlans
    .filter((child) => child.requiresPayment !== false)
    .map((child) => {
      if (!child.serviceType || !child.paymentRecordId) {
        throw new Error("run_all_child_payment_plan_invalid");
      }
      return {
        childId: child.id,
        paymentRecordId: child.paymentRecordId,
        jobId: child.jobId,
        serviceType: child.serviceType,
        creditsRequired: child.creditsRequired,
      };
    });
}

function withPlannedPaymentId(
  child: typeof runAllChildJobs.$inferInsert,
): string | null {
  if (child.requiresPayment === false || !child.paymentRecordId) {
    return child.payload ?? null;
  }
  let payload: Record<string, unknown> = {};
  if (child.payload) {
    try {
      payload = JSON.parse(child.payload) as Record<string, unknown>;
    } catch {
      payload = {};
    }
  }
  return JSON.stringify({
    ...payload,
    plannedPaymentRecordId: child.paymentRecordId,
  });
}

function getPlannedPaymentId(
  child: typeof runAllChildJobs.$inferSelect,
): string | null {
  if (child.paymentRecordId) return child.paymentRecordId;
  if (!child.payload) return null;
  try {
    const payload = JSON.parse(child.payload) as {
      plannedPaymentRecordId?: unknown;
    };
    return typeof payload.plannedPaymentRecordId === "string"
      ? payload.plannedPaymentRecordId
      : null;
  } catch {
    return null;
  }
}

async function failRunAllPaymentPlanning(runId: string, now: Date) {
  await db
    .update(runAllRuns)
    .set({ status: "failed", lastError: "payment_required", updatedAt: now })
    .where(eq(runAllRuns.id, runId));
  await db
    .update(runAllChildJobs)
    .set({
      status: "canceled",
      lastError: "payment_required",
      updatedAt: now,
    })
    .where(eq(runAllChildJobs.runId, runId));
}

export async function createRunAllPlanWithPayments(input: {
  run: typeof runAllRuns.$inferInsert;
  userId: string;
  userRole: string;
  childPlans: Array<typeof runAllChildJobs.$inferInsert>;
  now: Date;
}): Promise<CreateRunAllPlanResult> {
  try {
    await db.insert(runAllRuns).values(input.run);
  } catch (error) {
    if (isActiveRunConflict(error)) {
      return { canProceed: true, activeRunConflict: true, paymentRecords: [] };
    }
    throw error;
  }

  for (const child of input.childPlans) {
    await db
      .insert(runAllChildJobs)
      .values({
        ...child,
        paymentRecordId: null,
        payload: withPlannedPaymentId(child),
      })
      .onConflictDoNothing();
  }
  const reservations = await reserveRunAllPayments({
    userId: input.userId,
    userRole: input.userRole,
    childPlans: toPaymentChildPlans(input.childPlans),
    now: input.now,
  });
  if (!reservations.canProceed) {
    await failRunAllPaymentPlanning(input.run.id, input.now);
    return { ...reservations, activeRunConflict: false };
  }
  for (const payment of reservations.paymentRecords) {
    await db
      .update(runAllChildJobs)
      .set({ paymentRecordId: payment.paymentRecordId, updatedAt: input.now })
      .where(eq(runAllChildJobs.id, payment.childId));
  }
  return { ...reservations, activeRunConflict: false };
}

export async function recoverRunAllPaymentPlanning(
  runId: string,
): Promise<boolean> {
  const run = await db.query.runAllRuns.findFirst({
    where: eq(runAllRuns.id, runId),
  });
  if (run?.status !== "planning") return true;

  const children = await db.query.runAllChildJobs.findMany({
    where: eq(runAllChildJobs.runId, runId),
  });
  const paymentChildren = children.filter(
    (child) => child.requiresPayment !== false,
  );
  if (paymentChildren.every((child) => child.paymentRecordId)) return true;

  const childPlans: RunAllPaymentChildPlan[] = [];
  for (const child of paymentChildren) {
    const paymentRecordId = getPlannedPaymentId(child);
    if (!paymentRecordId || !child.serviceType) return false;
    childPlans.push({
      childId: child.id,
      paymentRecordId,
      jobId: child.jobId,
      serviceType: child.serviceType,
      creditsRequired: child.creditsRequired,
    });
  }

  const now = new Date();
  let userRole = "patient";
  try {
    const payload = JSON.parse(paymentChildren[0]?.payload ?? "{}") as {
      userRole?: unknown;
    };
    if (typeof payload.userRole === "string") userRole = payload.userRole;
  } catch {
    // The reservation path remains fail-closed with the patient role.
  }
  const reservations = await reserveRunAllPayments({
    userId: run.billingUserId,
    userRole,
    childPlans,
    now,
  });
  if (!reservations.canProceed) {
    await failRunAllPaymentPlanning(runId, now);
    return false;
  }
  for (const payment of reservations.paymentRecords) {
    await db
      .update(runAllChildJobs)
      .set({ paymentRecordId: payment.paymentRecordId, updatedAt: now })
      .where(eq(runAllChildJobs.id, payment.childId));
  }
  return true;
}
