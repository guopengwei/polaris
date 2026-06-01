import { getDatabaseBinding } from "@workers/shared/bindings";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { isAdminRole } from "~/lib/constants/roles";
import type {
  runAllChildJobs,
  runAllRuns,
  SERVICE_TYPE_VALUES,
} from "~/lib/database/schema";
import { getFreeTrialCreditsLimit } from "./credits.server";

type ServiceType = (typeof SERVICE_TYPE_VALUES)[number];

export type RunAllPaymentChildPlan = {
  childId: string;
  paymentRecordId: string;
  jobId: string;
  serviceType: ServiceType;
  creditsRequired?: number;
};

export type RunAllPaymentBatchResult =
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

type CreditBalanceSnapshot = {
  exists: boolean;
  balance: number;
  reservedBalance: number;
  freeTrialUsed: number;
};

type PlannedChildPayment = {
  childId: string;
  paymentRecordId: string;
  jobId: string;
  serviceType: ServiceType;
  creditsRequired: number;
  paymentStatus: "free_trial" | "reserved";
  transactionType: "free_trial" | "reservation";
  reservationTransactionId: string;
  balanceAfter: number;
};

type SuccessfulBatchResult = Extract<
  RunAllPaymentBatchResult,
  { canProceed: true }
>;
type FailedBatchResult = Extract<
  RunAllPaymentBatchResult,
  { canProceed: false }
>;

export type RunAllPaymentReservationBatchPlan = {
  statements: D1PreparedStatement[];
  paymentRecords: SuccessfulBatchResult["paymentRecords"];
  guardedUpdateIndex: number | null;
  userId: string;
  freeTrialLimit: number | null;
};

export type RunAllPaymentReservationPlanResult =
  | {
      canProceed: true;
      batchPlan: RunAllPaymentReservationBatchPlan;
    }
  | FailedBatchResult;

export type CreateRunAllPlanBatchResult =
  | {
      canProceed: true;
      activeRunConflict: false;
      paymentRecords: SuccessfulBatchResult["paymentRecords"];
    }
  | {
      canProceed: true;
      activeRunConflict: true;
      paymentRecords: [];
    }
  | {
      canProceed: false;
      activeRunConflict: false;
      reason: "insufficient_credits";
      freeTrialRemaining: number;
      creditBalance: number;
    };

function toSqlTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

function getBatchRows<T>(results: D1Result[], index: number): T[] {
  return (results[index]?.results ?? []) as T[];
}

function nullableTimestampValue(
  value: Date | string | number | null | undefined,
) {
  if (value == null) return null;
  if (value instanceof Date) return toSqlTimestamp(value);
  if (typeof value === "number") return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : toSqlTimestamp(parsed);
}

async function readCreditBalanceSnapshot(
  client: D1Database,
  userId: string,
): Promise<CreditBalanceSnapshot> {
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
    .first<{
      balance: number;
      reservedBalance: number;
      freeTrialUsed: number;
    }>();

  if (!row) {
    return {
      exists: false,
      balance: 0,
      reservedBalance: 0,
      freeTrialUsed: 0,
    };
  }

  return {
    exists: true,
    balance: Number(row.balance),
    reservedBalance: Number(row.reservedBalance),
    freeTrialUsed: Number(row.freeTrialUsed),
  };
}

function planChildPayments(
  childPlans: RunAllPaymentChildPlan[],
  freeTrialRemaining: number,
  creditBalance: number,
): PlannedChildPayment[] | null {
  let remainingFreeTrial = freeTrialRemaining;
  let remainingCredits = creditBalance;
  const planned: PlannedChildPayment[] = [];

  for (const childPlan of childPlans) {
    const creditsRequired = childPlan.creditsRequired ?? CREDITS_PER_ANALYSIS;
    const reservationTransactionId = `${childPlan.paymentRecordId}:reservation`;

    if (remainingFreeTrial >= creditsRequired) {
      remainingFreeTrial -= creditsRequired;
      planned.push({
        ...childPlan,
        creditsRequired,
        paymentStatus: "free_trial",
        transactionType: "free_trial",
        reservationTransactionId,
        balanceAfter: remainingCredits,
      });
      continue;
    }

    if (remainingCredits >= creditsRequired) {
      remainingCredits -= creditsRequired;
      planned.push({
        ...childPlan,
        creditsRequired,
        paymentStatus: "reserved",
        transactionType: "reservation",
        reservationTransactionId,
        balanceAfter: remainingCredits,
      });
      continue;
    }

    return null;
  }

  return planned;
}

function toPaymentRecords(
  planned: PlannedChildPayment[],
): SuccessfulBatchResult["paymentRecords"] {
  return planned.map((payment) => ({
    childId: payment.childId,
    paymentRecordId: payment.paymentRecordId,
    jobId: payment.jobId,
    serviceType: payment.serviceType,
    paymentStatus: payment.paymentStatus,
    reservationTransactionId: payment.reservationTransactionId,
    creditsCharged: payment.creditsRequired,
  }));
}

function buildAdminPaymentRecordStatement(input: {
  client: D1Database;
  userId: string;
  childPlan: RunAllPaymentChildPlan;
  timestamp: number;
}): D1PreparedStatement {
  return input.client
    .prepare(`
      insert into job_payment_records (
        id,
        user_id,
        service_type,
        job_id,
        payment_status,
        reservation_transaction_id,
        credits_charged,
        metadata,
        created_at,
        updated_at
      )
      values (?, ?, ?, ?, 'free_admin', null, 0, ?, ?, ?)
    `)
    .bind(
      input.childPlan.paymentRecordId,
      input.userId,
      input.childPlan.serviceType,
      input.childPlan.jobId,
      JSON.stringify({ runAllChildId: input.childPlan.childId }),
      input.timestamp,
      input.timestamp,
    );
}

function buildCreditBalanceInsertStatement(input: {
  client: D1Database;
  userId: string;
  timestamp: number;
}): D1PreparedStatement {
  return input.client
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
      )
      values (?, 0, 0, 0, 0, 0, ?, ?)
      on conflict(user_id) do nothing
    `)
    .bind(input.userId, input.timestamp, input.timestamp);
}

function buildGateCreditTransactionStatement(input: {
  client: D1Database;
  userId: string;
  payment: PlannedChildPayment;
  snapshot: CreditBalanceSnapshot;
  freeTrialCreditsToUse: number;
  paidCreditsToReserve: number;
  freeTrialLimit: number;
  timestamp: number;
}): D1PreparedStatement {
  return input.client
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
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?
      from credit_balances
      where user_id = ?
        and free_trial_used = ?
        and balance = ?
        and reserved_balance = ?
        and free_trial_used <= ?
        and balance >= ?
    `)
    .bind(
      input.payment.reservationTransactionId,
      input.userId,
      input.payment.transactionType,
      -input.payment.creditsRequired,
      input.payment.balanceAfter,
      input.payment.serviceType,
      input.payment.jobId,
      getReservationDescription(input.payment),
      JSON.stringify({ runAllChildId: input.payment.childId }),
      input.timestamp,
      input.userId,
      input.snapshot.freeTrialUsed,
      input.snapshot.balance,
      input.snapshot.reservedBalance,
      input.freeTrialLimit - input.freeTrialCreditsToUse,
      input.paidCreditsToReserve,
    );
}

function buildGuardedBalanceUpdateStatement(input: {
  client: D1Database;
  userId: string;
  snapshot: CreditBalanceSnapshot;
  freeTrialCreditsToUse: number;
  paidCreditsToReserve: number;
  freeTrialLimit: number;
  gateTransactionId: string;
  timestamp: number;
}): D1PreparedStatement {
  return input.client
    .prepare(`
      update credit_balances
      set
        free_trial_used = free_trial_used + ?,
        balance = balance - ?,
        reserved_balance = reserved_balance + ?,
        updated_at = ?
      where user_id = ?
        and free_trial_used = ?
        and balance = ?
        and reserved_balance = ?
        and free_trial_used <= ?
        and balance >= ?
        and exists (
          select 1
          from credit_transactions
          where id = ?
        )
      returning user_id
    `)
    .bind(
      input.freeTrialCreditsToUse,
      input.paidCreditsToReserve,
      input.paidCreditsToReserve,
      input.timestamp,
      input.userId,
      input.snapshot.freeTrialUsed,
      input.snapshot.balance,
      input.snapshot.reservedBalance,
      input.freeTrialLimit - input.freeTrialCreditsToUse,
      input.paidCreditsToReserve,
      input.gateTransactionId,
    );
}

function buildDependentCreditTransactionStatement(input: {
  client: D1Database;
  userId: string;
  payment: PlannedChildPayment;
  gateTransactionId: string;
  finalBalance: number;
  finalReservedBalance: number;
  finalFreeTrialUsed: number;
  timestamp: number;
}): D1PreparedStatement {
  return input.client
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
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?
      from credit_balances
      where user_id = ?
        and balance = ?
        and reserved_balance = ?
        and free_trial_used = ?
        and exists (
          select 1
          from credit_transactions
          where id = ?
        )
    `)
    .bind(
      input.payment.reservationTransactionId,
      input.userId,
      input.payment.transactionType,
      -input.payment.creditsRequired,
      input.payment.balanceAfter,
      input.payment.serviceType,
      input.payment.jobId,
      getReservationDescription(input.payment),
      JSON.stringify({ runAllChildId: input.payment.childId }),
      input.timestamp,
      input.userId,
      input.finalBalance,
      input.finalReservedBalance,
      input.finalFreeTrialUsed,
      input.gateTransactionId,
    );
}

function buildPaymentRecordStatement(input: {
  client: D1Database;
  userId: string;
  payment: PlannedChildPayment;
  gateTransactionId: string;
  finalBalance: number;
  finalReservedBalance: number;
  finalFreeTrialUsed: number;
  timestamp: number;
}): D1PreparedStatement {
  return input.client
    .prepare(`
      insert into job_payment_records (
        id,
        user_id,
        service_type,
        job_id,
        payment_status,
        reservation_transaction_id,
        credits_charged,
        metadata,
        created_at,
        updated_at
      )
      select
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?,
        ?
      from credit_balances
      where user_id = ?
        and balance = ?
        and reserved_balance = ?
        and free_trial_used = ?
        and exists (
          select 1
          from credit_transactions
          where id = ?
        )
    `)
    .bind(
      input.payment.paymentRecordId,
      input.userId,
      input.payment.serviceType,
      input.payment.jobId,
      input.payment.paymentStatus,
      input.payment.reservationTransactionId,
      input.payment.creditsRequired,
      JSON.stringify({ runAllChildId: input.payment.childId }),
      input.timestamp,
      input.timestamp,
      input.userId,
      input.finalBalance,
      input.finalReservedBalance,
      input.finalFreeTrialUsed,
      input.gateTransactionId,
    );
}

function getReservationDescription(payment: PlannedChildPayment): string {
  return payment.paymentStatus === "free_trial"
    ? `Free trial credit used for ${payment.serviceType}`
    : `Credit reserved for ${payment.serviceType}`;
}

export async function createRunAllPaymentReservationBatchPlan(input: {
  client: D1Database;
  userId: string;
  userRole: string;
  childPlans: RunAllPaymentChildPlan[];
  now?: Date;
}): Promise<RunAllPaymentReservationPlanResult> {
  if (input.childPlans.length === 0) {
    return {
      canProceed: true,
      batchPlan: {
        statements: [],
        paymentRecords: [],
        guardedUpdateIndex: null,
        userId: input.userId,
        freeTrialLimit: null,
      },
    };
  }

  const now = input.now ?? new Date();
  const timestamp = toSqlTimestamp(now);

  if (isAdminRole(input.userRole)) {
    return {
      canProceed: true,
      batchPlan: {
        statements: input.childPlans.map((childPlan) =>
          buildAdminPaymentRecordStatement({
            client: input.client,
            userId: input.userId,
            childPlan,
            timestamp,
          }),
        ),
        paymentRecords: input.childPlans.map((childPlan) => ({
          childId: childPlan.childId,
          paymentRecordId: childPlan.paymentRecordId,
          jobId: childPlan.jobId,
          serviceType: childPlan.serviceType,
          paymentStatus: "free_admin",
          reservationTransactionId: null,
          creditsCharged: 0,
        })),
        guardedUpdateIndex: null,
        userId: input.userId,
        freeTrialLimit: null,
      },
    };
  }

  const freeTrialLimit = getFreeTrialCreditsLimit();
  const snapshot = await readCreditBalanceSnapshot(input.client, input.userId);
  const freeTrialRemaining = Math.max(
    0,
    freeTrialLimit - snapshot.freeTrialUsed,
  );
  const plannedPayments = planChildPayments(
    input.childPlans,
    freeTrialRemaining,
    snapshot.balance,
  );

  if (!plannedPayments) {
    return {
      canProceed: false,
      reason: "insufficient_credits",
      freeTrialRemaining,
      creditBalance: snapshot.balance,
    };
  }

  const freeTrialCreditsToUse = plannedPayments
    .filter((payment) => payment.paymentStatus === "free_trial")
    .reduce((total, payment) => total + payment.creditsRequired, 0);
  const paidCreditsToReserve = plannedPayments
    .filter((payment) => payment.paymentStatus === "reserved")
    .reduce((total, payment) => total + payment.creditsRequired, 0);
  const finalBalance = snapshot.balance - paidCreditsToReserve;
  const finalReservedBalance = snapshot.reservedBalance + paidCreditsToReserve;
  const finalFreeTrialUsed = snapshot.freeTrialUsed + freeTrialCreditsToUse;
  const [gatePayment, ...dependentPayments] = plannedPayments;

  if (!gatePayment) {
    throw new Error("run_all_payment_gate_missing");
  }

  const statements: D1PreparedStatement[] = [];
  if (!snapshot.exists) {
    statements.push(
      buildCreditBalanceInsertStatement({
        client: input.client,
        userId: input.userId,
        timestamp,
      }),
    );
  }

  statements.push(
    buildGateCreditTransactionStatement({
      client: input.client,
      userId: input.userId,
      payment: gatePayment,
      snapshot,
      freeTrialCreditsToUse,
      paidCreditsToReserve,
      freeTrialLimit,
      timestamp,
    }),
  );

  const guardedUpdateIndex = statements.length;
  statements.push(
    buildGuardedBalanceUpdateStatement({
      client: input.client,
      userId: input.userId,
      snapshot,
      freeTrialCreditsToUse,
      paidCreditsToReserve,
      freeTrialLimit,
      gateTransactionId: gatePayment.reservationTransactionId,
      timestamp,
    }),
  );

  for (const payment of dependentPayments) {
    statements.push(
      buildDependentCreditTransactionStatement({
        client: input.client,
        userId: input.userId,
        payment,
        gateTransactionId: gatePayment.reservationTransactionId,
        finalBalance,
        finalReservedBalance,
        finalFreeTrialUsed,
        timestamp,
      }),
    );
  }

  for (const payment of plannedPayments) {
    statements.push(
      buildPaymentRecordStatement({
        client: input.client,
        userId: input.userId,
        payment,
        gateTransactionId: gatePayment.reservationTransactionId,
        finalBalance,
        finalReservedBalance,
        finalFreeTrialUsed,
        timestamp,
      }),
    );
  }

  return {
    canProceed: true,
    batchPlan: {
      statements,
      paymentRecords: toPaymentRecords(plannedPayments),
      guardedUpdateIndex,
      userId: input.userId,
      freeTrialLimit,
    },
  };
}

export async function resolveRunAllPaymentReservationBatchResult(input: {
  client: D1Database;
  batchPlan: RunAllPaymentReservationBatchPlan;
  results: D1Result[];
}): Promise<RunAllPaymentBatchResult> {
  if (input.batchPlan.guardedUpdateIndex == null) {
    return {
      canProceed: true,
      paymentRecords: input.batchPlan.paymentRecords,
    };
  }

  const balanceUpdateRows = getBatchRows<{ user_id: string }>(
    input.results,
    input.batchPlan.guardedUpdateIndex,
  );

  if (balanceUpdateRows.length === 0) {
    const currentSnapshot = await readCreditBalanceSnapshot(
      input.client,
      input.batchPlan.userId,
    );
    const freeTrialLimit = input.batchPlan.freeTrialLimit ?? 0;
    return {
      canProceed: false,
      reason: "insufficient_credits",
      freeTrialRemaining: Math.max(
        0,
        freeTrialLimit - currentSnapshot.freeTrialUsed,
      ),
      creditBalance: currentSnapshot.balance,
    };
  }

  return {
    canProceed: true,
    paymentRecords: input.batchPlan.paymentRecords,
  };
}

export async function reserveRunAllPaymentsBatch(input: {
  userId: string;
  userRole: string;
  childPlans: RunAllPaymentChildPlan[];
  now?: Date;
}): Promise<RunAllPaymentBatchResult> {
  const client = getDatabaseBinding();
  const planResult = await createRunAllPaymentReservationBatchPlan({
    client,
    userId: input.userId,
    userRole: input.userRole,
    childPlans: input.childPlans,
    now: input.now,
  });

  if (!planResult.canProceed) {
    return planResult;
  }

  if (planResult.batchPlan.statements.length === 0) {
    return {
      canProceed: true,
      paymentRecords: planResult.batchPlan.paymentRecords,
    };
  }

  const results = await client.batch(planResult.batchPlan.statements);
  return resolveRunAllPaymentReservationBatchResult({
    client,
    batchPlan: planResult.batchPlan,
    results,
  });
}

function toPaymentChildPlans(
  childPlans: Array<typeof runAllChildJobs.$inferInsert>,
): RunAllPaymentChildPlan[] {
  return childPlans
    .filter((childPlan) => childPlan.requiresPayment !== false)
    .map((childPlan) => {
      if (!childPlan.serviceType) {
        throw new Error("run_all_child_service_type_missing");
      }
      if (!childPlan.paymentRecordId) {
        throw new Error("run_all_child_payment_record_missing");
      }
      return {
        childId: childPlan.id,
        paymentRecordId: childPlan.paymentRecordId,
        jobId: childPlan.jobId,
        serviceType: childPlan.serviceType,
        creditsRequired: childPlan.creditsRequired,
      };
    });
}

function buildRunInsertStatement(input: {
  client: D1Database;
  run: typeof runAllRuns.$inferInsert;
  gateTransactionId: string | null;
}): D1PreparedStatement {
  const values = [
    input.run.id,
    input.run.patientId,
    input.run.requestedBy,
    input.run.billingUserId,
    input.run.audience ?? "caregiver",
    input.run.language ?? "en",
    input.run.recommendedGuidelineId ?? null,
    input.run.status ?? "planning",
    input.run.traceId ?? null,
    input.run.lastError ?? null,
    nullableTimestampValue(input.run.startedAt),
    nullableTimestampValue(input.run.completedAt),
    nullableTimestampValue(input.run.createdAt),
    nullableTimestampValue(input.run.updatedAt),
  ] as const;

  if (!input.gateTransactionId) {
    return input.client
      .prepare(`
        insert into run_all_runs (
          id,
          patient_id,
          requested_by,
          billing_user_id,
          audience,
          language,
          recommended_guideline_id,
          status,
          trace_id,
          last_error,
          started_at,
          completed_at,
          created_at,
          updated_at
        )
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(...values);
  }

  return input.client
    .prepare(`
      insert into run_all_runs (
        id,
        patient_id,
        requested_by,
        billing_user_id,
        audience,
        language,
        recommended_guideline_id,
        status,
        trace_id,
        last_error,
        started_at,
        completed_at,
        created_at,
        updated_at
      )
      select ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      where exists (
        select 1
        from credit_transactions
        where id = ?
      )
    `)
    .bind(...values, input.gateTransactionId);
}

function buildChildInsertStatement(input: {
  client: D1Database;
  childPlan: typeof runAllChildJobs.$inferInsert;
}): D1PreparedStatement {
  return input.client
    .prepare(`
      insert into run_all_child_jobs (
        id,
        run_id,
        tool,
        service_type,
        job_id,
        status,
        requires_payment,
        payment_record_id,
        credits_required,
        dependency_tool,
        payload,
        dispatch_attempts,
        max_dispatch_attempts,
        next_attempt_at,
        last_error,
        dispatched_at,
        completed_at,
        created_at,
        updated_at
      )
      select ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      where exists (
        select 1
        from run_all_runs
        where id = ?
      )
    `)
    .bind(
      input.childPlan.id,
      input.childPlan.runId,
      input.childPlan.tool,
      input.childPlan.serviceType ?? null,
      input.childPlan.jobId,
      input.childPlan.status ?? "planned",
      input.childPlan.requiresPayment === false ? 0 : 1,
      input.childPlan.paymentRecordId ?? null,
      input.childPlan.creditsRequired ?? CREDITS_PER_ANALYSIS,
      input.childPlan.dependencyTool ?? null,
      input.childPlan.payload ?? null,
      input.childPlan.dispatchAttempts ?? 0,
      input.childPlan.maxDispatchAttempts ?? 5,
      nullableTimestampValue(input.childPlan.nextAttemptAt),
      input.childPlan.lastError ?? null,
      nullableTimestampValue(input.childPlan.dispatchedAt),
      nullableTimestampValue(input.childPlan.completedAt),
      nullableTimestampValue(input.childPlan.createdAt),
      nullableTimestampValue(input.childPlan.updatedAt),
      input.childPlan.runId,
    );
}

function isRunAllActiveRunConflict(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.message} ${String((error as { cause?: unknown }).cause ?? "")}`
      : String(error);
  return (
    /run_all_runs_active_patient_unique/i.test(message) ||
    /UNIQUE constraint failed: run_all_runs\.patient_id/i.test(message)
  );
}

export async function createRunAllPlanWithPaymentsBatch(input: {
  run: typeof runAllRuns.$inferInsert;
  userId: string;
  userRole: string;
  childPlans: Array<typeof runAllChildJobs.$inferInsert>;
  now: Date;
}): Promise<CreateRunAllPlanBatchResult> {
  const client = getDatabaseBinding();
  const planResult = await createRunAllPaymentReservationBatchPlan({
    client,
    userId: input.userId,
    userRole: input.userRole,
    childPlans: toPaymentChildPlans(input.childPlans),
    now: input.now,
  });

  if (!planResult.canProceed) {
    return {
      ...planResult,
      activeRunConflict: false,
    };
  }

  const gateTransactionId =
    planResult.batchPlan.guardedUpdateIndex == null
      ? null
      : (planResult.batchPlan.paymentRecords[0]?.reservationTransactionId ??
        null);
  const statements = [
    ...planResult.batchPlan.statements,
    buildRunInsertStatement({
      client,
      run: input.run,
      gateTransactionId,
    }),
    ...input.childPlans.map((childPlan) =>
      buildChildInsertStatement({
        client,
        childPlan,
      }),
    ),
  ];

  try {
    const results = statements.length > 0 ? await client.batch(statements) : [];
    const paymentResult = await resolveRunAllPaymentReservationBatchResult({
      client,
      batchPlan: planResult.batchPlan,
      results,
    });

    if (!paymentResult.canProceed) {
      return {
        ...paymentResult,
        activeRunConflict: false,
      };
    }

    return {
      canProceed: true,
      activeRunConflict: false,
      paymentRecords: paymentResult.paymentRecords,
    };
  } catch (error) {
    if (isRunAllActiveRunConflict(error)) {
      return {
        canProceed: true,
        activeRunConflict: true,
        paymentRecords: [],
      };
    }
    throw error;
  }
}
