import type { MetricsDispatcher } from "@workers/shared/metrics";
import { and, eq, lte, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { llmJobs } from "~/lib/database/schema";
import { resolveNewLlmJobContract } from "~/lib/llm-jobs/definitions";
import {
  applyLlmJobTransition,
  isTerminalLlmJobState,
  type LlmJobMachineSnapshot,
  type LlmJobMachineStatus,
} from "~/lib/llm-jobs/fsm";
import {
  invokeLlmJobMirrorHook,
  type LlmJobMirror,
  type LlmJobMirrorErrorMode,
  type LlmJobRow,
} from "./mirror";
import { publishOrchestrationTransition } from "./orchestration-events";
import {
  cancelSupersededPendingJob,
  eligibleCaseRefreshExecution,
} from "./supersession";
import {
  type LlmJobOwnerTerminalizer,
  terminalizeLlmJob,
} from "./terminalizer";
import type {
  LlmJobDeliveryOutcome,
  LlmJobMessage,
  LlmJobPriority,
  LlmJobStatus,
  LlmJobWorker,
  LlmJobWriteGuard,
} from "./types";

export {
  type LlmJobOwnerTerminalizer,
  type LlmJobOwnerTerminalizerResult,
  type TerminalizeLlmJobInput,
  terminalizeLlmJob,
} from "./terminalizer";
export { sanitizeTransitionError } from "./transition-errors";

type RuntimeOptions = {
  readonly mirror?: LlmJobMirror;
  readonly mirrorErrorMode?: LlmJobMirrorErrorMode;
  readonly logger?: Pick<Console, "error" | "warn">;
  readonly metrics?: Pick<MetricsDispatcher, "record">;
  readonly requestId?: string;
  readonly traceId?: string;
};

export type CreateLlmJobInput = {
  readonly id: string;
  readonly worker: LlmJobWorker;
  readonly jobType: string;
  readonly patientId: string;
  readonly requestedBy?: string | null;
  readonly status?: LlmJobStatus;
  readonly phase?: string;
  readonly priority?: LlmJobPriority;
  readonly attempt?: number;
  readonly maxAttempts?: number;
  readonly sweepAttempts?: number;
  readonly dispatchGeneration?: number;
  readonly dispatchAttempts?: number;
  readonly dispatchPendingAt?: Date | null;
  readonly queueEnqueuedAt?: Date | null;
  readonly lastDispatchError?: string | null;
  readonly traceId?: string | null;
  readonly idempotencyKey?: string | null;
  readonly requestKey?: string | null;
  readonly payload?: unknown;
  readonly promptVersion?: number;
  readonly schemaVersion?: number;
  readonly refreshItemId?: string | null;
  readonly ownerKind?: "patient" | "initiating_actor" | "system" | null;
  readonly ownerId?: string | null;
  readonly releaseSetId?: string | null;
  readonly policyVersion?: string | null;
  readonly resultRef?: string | null;
  readonly lastError?: string | null;
  readonly availableAt?: Date;
  readonly queuedAt?: Date;
  readonly claimedAt?: Date | null;
  readonly leaseExpiresAt?: Date | null;
  readonly completedAt?: Date | null;
  readonly legacyTable?: string | null;
  readonly legacyJobId?: string | null;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;
};

export type EnsureClaimableLlmJobResult = {
  readonly job: LlmJobRow;
  readonly shouldEnqueue: boolean;
};

export class LlmJobEarlyDeliveryError extends Error {
  readonly retryDelaySeconds: number;

  constructor(retryDelaySeconds: number) {
    super("llm_job_not_available_yet");
    this.name = "LlmJobEarlyDeliveryError";
    this.retryDelaySeconds = retryDelaySeconds;
  }
}

export type ClaimLlmJobInput = {
  readonly jobId: string;
  readonly worker: LlmJobWorker;
  readonly traceId: string;
  readonly dispatchGeneration?: number;
  readonly leaseMs: number;
  readonly consumeAttempt?: boolean;
  readonly nowMs?: number;
  readonly ownerTerminalizer?: LlmJobOwnerTerminalizer;
};

export type ClaimLlmJobResult =
  | { readonly kind: "claimed"; readonly job: LlmJobRow }
  | { readonly kind: "exhausted"; readonly job: LlmJobRow }
  | { readonly kind: "not-claimable"; readonly job: LlmJobRow };

export type CompleteLlmJobInput = LlmJobWriteGuard & {
  readonly resultRef?: string | null;
  readonly nowMs?: number;
};

export type FailLlmJobInput = LlmJobWriteGuard & {
  readonly error: string;
  readonly nowMs?: number;
};

export type RescheduleLlmJobInput = LlmJobWriteGuard & {
  readonly availableAt: Date;
  readonly error?: string | null;
  readonly incrementAttempt?: boolean;
  readonly nowMs?: number;
};

export type CancelLlmJobInput = LlmJobWriteGuard & {
  readonly reason?: string | null;
  readonly nowMs?: number;
};

export type AdvanceLlmJobPhaseInput = LlmJobWriteGuard & {
  readonly phase: string;
  readonly nowMs?: number;
};

export type RenewLlmJobLeaseInput = LlmJobWriteGuard & {
  readonly leaseMs: number;
  readonly nowMs?: number;
};

type LlmJobMetricName =
  | "llm_job.created"
  | "llm_job.claimed"
  | "llm_job.completed"
  | "llm_job.failed"
  | "llm_job.canceled"
  | "llm_job.phase_advanced"
  | "llm_job.requeued"
  | "llm_job.terminalized"
  | "llm_job.terminal_sync_failed"
  | "llm_job.owner_state_repaired"
  | "llm_job.stale_write_skipped"
  | "llm_job.legacy_mirror_failed";

type LlmJobMetricContext = {
  readonly worker: string;
  readonly jobType: string;
  readonly phase: string;
  readonly status: string;
  readonly traceId?: string | null;
};

function withDefaultMetricContext(
  context: LlmJobMetricContext,
): LlmJobMetricContext {
  return {
    worker: context.worker ?? "unknown",
    jobType: context.jobType ?? "unknown",
    phase: context.phase ?? "default",
    status: context.status ?? "unknown",
    traceId: context.traceId ?? null,
  };
}

function recordLlmJobMetric(
  options: RuntimeOptions,
  input: {
    readonly name: LlmJobMetricName;
    readonly context: LlmJobMetricContext;
    readonly values?: Record<string, number>;
    readonly dims?: Record<string, string>;
    readonly error?: string;
  },
): void {
  const metrics = options.metrics;
  if (!metrics) {
    return;
  }

  const context = withDefaultMetricContext(input.context);
  metrics.record(input.name, {
    dims: {
      worker: context.worker,
      jobType: context.jobType,
      phase: context.phase,
      status: context.status,
      ...(input.dims ?? {}),
    },
    values: {
      count: 1,
      ...(input.values ?? {}),
    },
    traceId: context.traceId ?? options.traceId,
    requestId: options.requestId,
    error: input.error,
  });
}

async function readMetricContext(
  db: DrizzleD1Database<typeof schema>,
  jobId: string,
): Promise<LlmJobMetricContext | null> {
  const [row] = await db
    .select({
      worker: llmJobs.worker,
      jobType: llmJobs.jobType,
      phase: llmJobs.phase,
      status: llmJobs.status,
      traceId: llmJobs.traceId,
    })
    .from(llmJobs)
    .where(eq(llmJobs.id, jobId))
    .limit(1);

  if (!row) {
    return null;
  }

  return {
    worker: row.worker,
    jobType: row.jobType,
    phase: row.phase,
    status: row.status,
    traceId: row.traceId,
  };
}

async function recordStaleWriteMetric(
  db: DrizzleD1Database<typeof schema>,
  options: RuntimeOptions,
  input: {
    readonly jobId: string;
    readonly traceId: string;
  },
): Promise<void> {
  const context = await readMetricContext(db, input.jobId);
  recordLlmJobMetric(options, {
    name: "llm_job.stale_write_skipped",
    context: context ?? {
      worker: "unknown",
      jobType: "unknown",
      phase: "default",
      status: "stale_guard",
      traceId: input.traceId,
    },
  });
}

function serializePayload(payload: unknown): string | null {
  if (payload == null) {
    return null;
  }

  if (typeof payload === "string") {
    return payload;
  }

  const serialized = JSON.stringify(payload);
  return serialized ?? null;
}

function createMachineSnapshot(
  input: Partial<LlmJobMachineSnapshot> & {
    readonly status: LlmJobMachineStatus;
  },
): LlmJobMachineSnapshot {
  return {
    status: input.status,
    phase: input.phase ?? "default",
    attempt: input.attempt ?? 0,
    maxAttempts: input.maxAttempts ?? 5,
    sweepAttempts: input.sweepAttempts ?? 0,
    traceId: input.traceId ?? null,
    availableAt: input.availableAt ?? null,
    queuedAt: input.queuedAt ?? null,
    claimedAt: input.claimedAt ?? null,
    leaseExpiresAt: input.leaseExpiresAt ?? null,
    completedAt: input.completedAt ?? null,
    resultRef: input.resultRef ?? null,
    lastError: input.lastError ?? null,
    updatedAt: input.updatedAt ?? null,
  };
}

async function runMirrorHook(
  options: RuntimeOptions,
  hookName: keyof LlmJobMirror,
  job: LlmJobRow,
): Promise<void> {
  await invokeLlmJobMirrorHook(
    options.mirror,
    hookName,
    { job },
    {
      mode: options.mirrorErrorMode,
      logger: options.logger,
      onError: ({ hookName: failedHook, error }) => {
        const message = error instanceof Error ? error.message : String(error);
        recordLlmJobMetric(options, {
          name: "llm_job.legacy_mirror_failed",
          context: {
            worker: job.worker,
            jobType: job.jobType,
            phase: job.phase,
            status: job.status,
            traceId: job.traceId,
          },
          dims: {
            hook: String(failedHook),
          },
          error: message,
        });
      },
    },
  );
}

function guardedProcessingWrite(input: LlmJobWriteGuard) {
  return and(
    eq(llmJobs.id, input.jobId),
    eq(llmJobs.status, "processing"),
    eq(llmJobs.attempt, input.attempt),
    eq(llmJobs.traceId, input.traceId),
  );
}

async function readLlmJob(
  db: DrizzleD1Database<typeof schema>,
  jobId: string,
): Promise<LlmJobRow | null> {
  const [row] = await db
    .select()
    .from(llmJobs)
    .where(eq(llmJobs.id, jobId))
    .limit(1);
  return row ?? null;
}

function isLlmJobIdConflictError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.message} ${String(error.cause ?? "")}`
      : String(error);
  return (
    /unique constraint failed/i.test(message) &&
    /llm_jobs(?:\.id)?/i.test(message)
  );
}

export function createNewLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: Omit<CreateLlmJobInput, "maxAttempts">,
  options: RuntimeOptions = {},
): Promise<LlmJobRow> {
  const contract = resolveNewLlmJobContract(
    input.worker,
    input.jobType,
    input.phase,
  );
  return createLlmJob(db, { ...input, ...contract }, options);
}

// Also used to reconstruct already accepted owner records, which may have historical phases.
export async function createLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: CreateLlmJobInput,
  options: RuntimeOptions = {},
): Promise<LlmJobRow> {
  const now = new Date();
  const availableAt = input.availableAt ?? now;
  const queuedAt = input.queuedAt ?? availableAt;
  const createdAt = input.createdAt ?? now;
  const updatedAt = input.updatedAt ?? createdAt;
  const payload = serializePayload(input.payload);
  const status = input.status ?? "queued";

  const [inserted] = await db
    .insert(llmJobs)
    .values({
      id: input.id,
      worker: input.worker,
      jobType: input.jobType,
      patientId: input.patientId,
      requestedBy: input.requestedBy ?? null,
      status,
      phase: input.phase ?? "default",
      priority: input.priority ?? "interactive",
      attempt: input.attempt ?? 0,
      maxAttempts: input.maxAttempts ?? 5,
      sweepAttempts: input.sweepAttempts ?? 0,
      dispatchGeneration: input.dispatchGeneration ?? 1,
      dispatchAttempts: input.dispatchAttempts ?? 0,
      dispatchPendingAt:
        input.dispatchPendingAt ?? (status === "queued" ? queuedAt : null),
      queueEnqueuedAt: input.queueEnqueuedAt ?? null,
      lastDispatchError: input.lastDispatchError ?? null,
      traceId: input.traceId ?? null,
      idempotencyKey: input.idempotencyKey ?? null,
      requestKey: input.requestKey ?? null,
      payload,
      promptVersion: input.promptVersion ?? 1,
      schemaVersion: input.schemaVersion ?? 1,
      refreshItemId: input.refreshItemId ?? null,
      ownerKind: input.ownerKind ?? null,
      ownerId: input.ownerId ?? null,
      releaseSetId: input.releaseSetId ?? null,
      policyVersion: input.policyVersion ?? null,
      resultRef: input.resultRef ?? null,
      lastError: input.lastError ?? null,
      availableAt,
      queuedAt,
      claimedAt: input.claimedAt ?? null,
      leaseExpiresAt: input.leaseExpiresAt ?? null,
      completedAt: input.completedAt ?? null,
      legacyTable: input.legacyTable ?? null,
      legacyJobId: input.legacyJobId ?? null,
      createdAt,
      updatedAt,
    })
    .returning();

  if (!inserted) {
    throw new Error(`Failed to create llm_jobs row for id=${input.id}`);
  }

  await runMirrorHook(options, "onCreated", inserted);
  recordLlmJobMetric(options, {
    name: "llm_job.created",
    context: {
      worker: inserted.worker,
      jobType: inserted.jobType,
      phase: inserted.phase,
      status: inserted.status,
      traceId: inserted.traceId,
    },
    values: {
      attempt: inserted.attempt,
      sweepAttempts: inserted.sweepAttempts,
    },
  });
  return inserted;
}

export async function ensureClaimableLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: CreateLlmJobInput,
  options: RuntimeOptions = {},
): Promise<EnsureClaimableLlmJobResult> {
  const existing = await readLlmJob(db, input.id);

  if (!existing) {
    try {
      const created = await createLlmJob(db, input, options);
      return { job: created, shouldEnqueue: true };
    } catch (error) {
      if (!isLlmJobIdConflictError(error)) {
        throw error;
      }
      const conflicted = await readLlmJob(db, input.id);
      if (!conflicted) {
        throw error;
      }
      return ensureExistingLlmJobIsClaimable(db, conflicted, input, options);
    }
  }

  return ensureExistingLlmJobIsClaimable(db, existing, input, options);
}

async function ensureExistingLlmJobIsClaimable(
  db: DrizzleD1Database<typeof schema>,
  existing: LlmJobRow,
  input: CreateLlmJobInput,
  options: RuntimeOptions,
): Promise<EnsureClaimableLlmJobResult> {
  let current = existing;

  for (let refreshAttempt = 0; refreshAttempt < 2; refreshAttempt += 1) {
    if (current.worker !== input.worker) {
      throw new Error(
        `llm_jobs row ${input.id} belongs to worker ${current.worker}, not ${input.worker}`,
      );
    }
    if (
      (input.promptVersion != null &&
        current.promptVersion !== input.promptVersion) ||
      (input.schemaVersion != null &&
        current.schemaVersion !== input.schemaVersion)
    ) {
      throw new Error(
        `llm_jobs row ${input.id} belongs to another prompt or schema version`,
      );
    }

    if (
      current.status === "processing" ||
      isTerminalLlmJobState(current.status)
    ) {
      return { job: current, shouldEnqueue: false };
    }

    if (current.status !== "queued") {
      return { job: current, shouldEnqueue: false };
    }

    const now = new Date();
    if (current.availableAt > now) {
      return { job: current, shouldEnqueue: false };
    }

    const availableAt = input.availableAt ?? current.availableAt;
    const queuedAt = input.queuedAt ?? current.queuedAt;
    const payload = serializePayload(input.payload);
    const [updated] = await db
      .update(llmJobs)
      .set({
        worker: input.worker,
        jobType: input.jobType,
        patientId: input.patientId,
        requestedBy: input.requestedBy ?? current.requestedBy,
        status: "queued",
        phase: input.phase ?? "default",
        priority: input.priority ?? current.priority,
        attempt: input.attempt ?? current.attempt,
        maxAttempts: input.maxAttempts ?? current.maxAttempts,
        sweepAttempts: input.sweepAttempts ?? current.sweepAttempts,
        dispatchGeneration: sql`${llmJobs.dispatchGeneration} + 1`,
        dispatchAttempts: 0,
        dispatchPendingAt: now,
        queueEnqueuedAt: null,
        lastDispatchError: null,
        traceId: input.traceId ?? current.traceId,
        idempotencyKey: input.idempotencyKey ?? current.idempotencyKey,
        requestKey: input.requestKey ?? current.requestKey,
        payload,
        promptVersion: input.promptVersion ?? current.promptVersion,
        schemaVersion: input.schemaVersion ?? current.schemaVersion,
        resultRef: input.resultRef ?? null,
        lastError: input.lastError ?? current.lastError,
        availableAt,
        queuedAt,
        claimedAt: null,
        leaseExpiresAt: null,
        completedAt: null,
        legacyTable: input.legacyTable ?? current.legacyTable,
        legacyJobId: input.legacyJobId ?? current.legacyJobId,
        updatedAt: now,
      })
      .where(
        and(
          eq(llmJobs.id, input.id),
          eq(llmJobs.status, "queued"),
          eq(llmJobs.attempt, current.attempt),
          eq(llmJobs.sweepAttempts, current.sweepAttempts),
          eq(llmJobs.availableAt, current.availableAt),
          lte(llmJobs.availableAt, now),
        ),
      )
      .returning();

    if (updated) {
      recordLlmJobMetric(options, {
        name: "llm_job.requeued",
        context: {
          worker: updated.worker,
          jobType: updated.jobType,
          phase: updated.phase,
          status: updated.status,
          traceId: updated.traceId,
        },
        values: {
          attempt: updated.attempt,
          sweepAttempts: updated.sweepAttempts,
        },
        dims: {
          reason: "ensure_claimable",
        },
      });

      return { job: updated, shouldEnqueue: true };
    }

    const refreshed = await readLlmJob(db, input.id);
    if (!refreshed) {
      throw new Error(`Failed to refresh llm_jobs row for id=${input.id}`);
    }
    if (
      refreshed.status === "queued" &&
      refreshed.sweepAttempts !== current.sweepAttempts
    ) {
      return { job: refreshed, shouldEnqueue: false };
    }
    current = refreshed;
  }

  if (current.worker !== input.worker) {
    throw new Error(
      `llm_jobs row ${input.id} belongs to worker ${current.worker}, not ${input.worker}`,
    );
  }

  return {
    job: current,
    shouldEnqueue:
      current.status === "queued" && current.availableAt <= new Date(),
  };
}

export async function claimLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: ClaimLlmJobInput,
  options: RuntimeOptions = {},
): Promise<ClaimLlmJobResult | null> {
  const nowMs = input.nowMs ?? Date.now();
  const now = new Date(nowMs);
  await cancelSupersededPendingJob(db, input.jobId);
  const consumeAttempt = input.consumeAttempt !== false;
  const leaseExpiresAt = new Date(nowMs + input.leaseMs);
  const next = applyLlmJobTransition(
    createMachineSnapshot({ status: "queued" }),
    {
      type: "claim",
      traceId: input.traceId,
      now,
      leaseExpiresAt,
    },
  );

  const [claimed] = await db
    .update(llmJobs)
    .set({
      status: next.status,
      ...(consumeAttempt ? { attempt: sql`${llmJobs.attempt} + 1` } : {}),
      traceId: next.traceId,
      claimedAt: next.claimedAt,
      leaseExpiresAt: next.leaseExpiresAt,
      completedAt: next.completedAt,
      lastError: next.lastError,
      queueEnqueuedAt: sql<Date>`coalesce(${llmJobs.queueEnqueuedAt}, unixepoch(${now.toISOString()}))`,
      dispatchPendingAt: null,
      lastDispatchError: null,
      updatedAt: next.updatedAt,
    })
    .where(
      and(
        eq(llmJobs.id, input.jobId),
        eq(llmJobs.worker, input.worker),
        eq(llmJobs.status, "queued"),
        eligibleCaseRefreshExecution,
        consumeAttempt
          ? sql`${llmJobs.attempt} < ${llmJobs.maxAttempts}`
          : sql`${llmJobs.attempt} <= ${llmJobs.maxAttempts}`,
        lte(llmJobs.availableAt, now),
        input.dispatchGeneration == null
          ? undefined
          : eq(llmJobs.dispatchGeneration, input.dispatchGeneration),
      ),
    )
    .returning();

  if (!claimed) {
    const current = await readLlmJob(db, input.jobId);
    if (current?.status === "queued" && current.availableAt > now) {
      throw new LlmJobEarlyDeliveryError(
        Math.max(1, Math.ceil((current.availableAt.getTime() - nowMs) / 1000)),
      );
    }
    if (
      current?.worker === input.worker &&
      current.status === "queued" &&
      consumeAttempt &&
      current.attempt >= current.maxAttempts
    ) {
      if (input.ownerTerminalizer) {
        await terminalizeLlmJob(
          db,
          {
            jobId: current.id,
            owner: input.ownerTerminalizer,
            outcome: { status: "failed", code: "attempt_budget_exhausted" },
            attempt: current.attempt,
            traceId: current.traceId,
            nowMs,
          },
          options,
        );
      }
      return { kind: "exhausted", job: current };
    }
    return current ? { kind: "not-claimable", job: current } : null;
  }

  await runMirrorHook(options, "onClaimed", claimed);
  recordLlmJobMetric(options, {
    name: "llm_job.claimed",
    context: {
      worker: claimed.worker,
      jobType: claimed.jobType,
      phase: claimed.phase,
      status: claimed.status,
      traceId: claimed.traceId,
    },
    values: {
      attempt: claimed.attempt,
      sweepAttempts: claimed.sweepAttempts,
    },
  });
  await publishOrchestrationTransition(claimed, "running");
  return { kind: "claimed", job: claimed };
}

/** Consume one decoded canonical delivery. Crashes during settlement leave the
 * durable terminal intent or expired processing lease available to the sweeper. */
export async function consumeLlmJobDelivery(
  db: DrizzleD1Database<typeof schema>,
  delivery: Pick<Message, "ack" | "retry">,
  message: LlmJobMessage,
  input: {
    worker: LlmJobWorker;
    leaseMs: number;
    retryDelaySeconds: number;
    owner: LlmJobOwnerTerminalizer;
    execute(
      job: LlmJobRow,
      guard: LlmJobWriteGuard,
    ): Promise<LlmJobDeliveryOutcome>;
  },
  options: RuntimeOptions = {},
): Promise<void> {
  if (message.worker !== input.worker) {
    options.logger?.warn("Ignoring misrouted canonical message", {
      worker: message.worker,
      jobId: message.jobId,
    });
    delivery.ack();
    return;
  }
  let claimed: ClaimLlmJobResult | null;
  try {
    claimed = await claimLlmJob(
      db,
      {
        jobId: message.jobId,
        worker: input.worker,
        traceId: message.traceId,
        dispatchGeneration: message.dispatchGeneration,
        leaseMs: input.leaseMs,
        ownerTerminalizer: input.owner,
      },
      options,
    );
  } catch (error) {
    const early = error instanceof LlmJobEarlyDeliveryError;
    options.logger?.warn("Retrying canonical claim", {
      failureCode: early ? "early_delivery" : "canonical_claim_failed",
      traceId: message.traceId,
    });
    delivery.retry({
      delaySeconds: early ? error.retryDelaySeconds : input.retryDelaySeconds,
    });
    return;
  }
  if (claimed?.kind !== "claimed" || !claimed.job.traceId) {
    recordLlmJobMetric(options, {
      name: "llm_job.stale_write_skipped",
      context: {
        worker: input.worker,
        jobType: message.jobType,
        phase: message.phase,
        status: "claim_conflict",
        traceId: message.traceId,
      },
      values: { count: 1 },
    });
    delivery.ack();
    return;
  }
  const guard = {
    jobId: claimed.job.id,
    attempt: claimed.job.attempt,
    traceId: claimed.job.traceId,
  };
  let renewing: Promise<void> | undefined;
  const heartbeat = setInterval(
    () => {
      if (renewing) return;
      renewing = renewLlmJobLease(db, { ...guard, leaseMs: input.leaseMs })
        .then(() => {})
        .catch(() =>
          options.logger?.warn("Canonical lease renewal failed", {
            jobId: guard.jobId,
          }),
        )
        .finally(() => {
          renewing = undefined;
        });
    },
    Math.max(1, Math.floor(input.leaseMs / 2)),
  );
  try {
    const outcome = await input.execute(claimed.job, guard);
    const delaySeconds =
      outcome.status === "retry"
        ? (outcome.delaySeconds ?? input.retryDelaySeconds)
        : 0;
    const applied =
      outcome.status === "retry"
        ? await rescheduleLlmJob(
            db,
            {
              ...guard,
              availableAt: new Date(Date.now() + delaySeconds * 1000),
              error: outcome.code,
            },
            options,
          )
        : await terminalizeLlmJob(
            db,
            {
              ...guard,
              owner: input.owner,
              outcome:
                outcome.status === "completed"
                  ? { status: "completed" }
                  : { status: "failed", code: outcome.code },
            },
            { ...options, requireNewTransition: true },
          );
    if (!applied) {
      options.logger?.warn("Skipped stale canonical settlement", guard);
      delivery.ack();
      return;
    }
    await outcome.afterCommit?.();
    if (outcome.status === "retry") delivery.retry({ delaySeconds });
    else delivery.ack();
  } finally {
    clearInterval(heartbeat);
    await renewing;
  }
}

export async function advanceLlmJobPhase(
  db: DrizzleD1Database<typeof schema>,
  input: AdvanceLlmJobPhaseInput,
  options: RuntimeOptions = {},
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const next = applyLlmJobTransition(
    createMachineSnapshot({
      status: "processing",
      phase: "default",
      attempt: input.attempt,
      traceId: input.traceId,
    }),
    {
      type: "advance_phase",
      phase: input.phase,
      now,
    },
  );

  const [advanced] = await db
    .update(llmJobs)
    .set({
      phase: next.phase,
      updatedAt: next.updatedAt,
    })
    .where(guardedProcessingWrite(input))
    .returning();

  if (!advanced) {
    await recordStaleWriteMetric(db, options, {
      jobId: input.jobId,
      traceId: input.traceId,
    });
    return false;
  }

  recordLlmJobMetric(options, {
    name: "llm_job.phase_advanced",
    context: {
      worker: advanced.worker,
      jobType: advanced.jobType,
      phase: advanced.phase,
      status: advanced.status,
      traceId: advanced.traceId,
    },
    values: {
      attempt: advanced.attempt,
      sweepAttempts: advanced.sweepAttempts,
    },
  });
  return true;
}

export async function renewLlmJobLease(
  db: DrizzleD1Database<typeof schema>,
  input: RenewLlmJobLeaseInput,
): Promise<boolean> {
  const nowMs = input.nowMs ?? Date.now();
  const now = new Date(nowMs);
  const [renewed] = await db
    .update(llmJobs)
    .set({
      leaseExpiresAt: new Date(nowMs + input.leaseMs),
      updatedAt: now,
    })
    .where(guardedProcessingWrite(input))
    .returning({ id: llmJobs.id });

  return Boolean(renewed);
}

export async function completeLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: CompleteLlmJobInput,
  options: RuntimeOptions = {},
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const next = applyLlmJobTransition(
    createMachineSnapshot({
      status: "processing",
      attempt: input.attempt,
      traceId: input.traceId,
    }),
    {
      type: "complete",
      resultRef: input.resultRef,
      now,
    },
  );
  const [completed] = await db
    .update(llmJobs)
    .set({
      status: next.status,
      resultRef: next.resultRef,
      completedAt: next.completedAt,
      leaseExpiresAt: next.leaseExpiresAt,
      lastError: next.lastError,
      updatedAt: next.updatedAt,
    })
    .where(guardedProcessingWrite(input))
    .returning();

  if (!completed) {
    await recordStaleWriteMetric(db, options, {
      jobId: input.jobId,
      traceId: input.traceId,
    });
    return false;
  }

  await runMirrorHook(options, "onCompleted", completed);
  recordLlmJobMetric(options, {
    name: "llm_job.completed",
    context: {
      worker: completed.worker,
      jobType: completed.jobType,
      phase: completed.phase,
      status: completed.status,
      traceId: completed.traceId,
    },
    values: {
      attempt: completed.attempt,
      sweepAttempts: completed.sweepAttempts,
    },
  });
  await publishOrchestrationTransition(completed, "completed");
  return true;
}

export async function failLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: FailLlmJobInput,
  options: RuntimeOptions = {},
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const next = applyLlmJobTransition(
    createMachineSnapshot({
      status: "processing",
      attempt: input.attempt,
      traceId: input.traceId,
    }),
    {
      type: "fail",
      error: input.error,
      now,
    },
  );
  const [failed] = await db
    .update(llmJobs)
    .set({
      status: next.status,
      lastError: next.lastError,
      completedAt: next.completedAt,
      leaseExpiresAt: next.leaseExpiresAt,
      updatedAt: next.updatedAt,
    })
    .where(guardedProcessingWrite(input))
    .returning();

  if (!failed) {
    await recordStaleWriteMetric(db, options, {
      jobId: input.jobId,
      traceId: input.traceId,
    });
    return false;
  }

  await runMirrorHook(options, "onFailed", failed);
  recordLlmJobMetric(options, {
    name: "llm_job.failed",
    context: {
      worker: failed.worker,
      jobType: failed.jobType,
      phase: failed.phase,
      status: failed.status,
      traceId: failed.traceId,
    },
    values: {
      attempt: failed.attempt,
      sweepAttempts: failed.sweepAttempts,
    },
  });
  await publishOrchestrationTransition(failed, "failed");
  return true;
}

export async function rescheduleLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: RescheduleLlmJobInput,
  options: RuntimeOptions = {},
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const next = applyLlmJobTransition(
    createMachineSnapshot({
      status: "processing",
      attempt: input.attempt,
      traceId: input.traceId,
    }),
    {
      type: "reschedule",
      availableAt: input.availableAt,
      error: input.error,
      now,
    },
  );
  const [rescheduled] = await db
    .update(llmJobs)
    .set({
      status: next.status,
      ...(input.incrementAttempt
        ? { attempt: sql`${llmJobs.attempt} + 1` }
        : {}),
      availableAt: next.availableAt ?? input.availableAt,
      queuedAt: next.queuedAt ?? now,
      traceId: next.traceId,
      claimedAt: next.claimedAt,
      leaseExpiresAt: next.leaseExpiresAt,
      completedAt: next.completedAt,
      lastError: next.lastError,
      resultRef: next.resultRef,
      updatedAt: next.updatedAt,
    })
    .where(
      input.incrementAttempt
        ? and(
            guardedProcessingWrite(input),
            sql`${llmJobs.attempt} < ${llmJobs.maxAttempts}`,
          )
        : guardedProcessingWrite(input),
    )
    .returning();

  if (!rescheduled) {
    await recordStaleWriteMetric(db, options, {
      jobId: input.jobId,
      traceId: input.traceId,
    });
    return false;
  }

  await runMirrorHook(options, "onRescheduled", rescheduled);
  recordLlmJobMetric(options, {
    name: "llm_job.requeued",
    context: {
      worker: rescheduled.worker,
      jobType: rescheduled.jobType,
      phase: rescheduled.phase,
      status: rescheduled.status,
      traceId: rescheduled.traceId,
    },
    values: {
      attempt: rescheduled.attempt,
      sweepAttempts: rescheduled.sweepAttempts,
    },
    dims: {
      reason: "reschedule",
    },
  });
  await publishOrchestrationTransition(rescheduled, "retrying");
  return true;
}

export async function cancelLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: CancelLlmJobInput,
  options: RuntimeOptions = {},
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const next = applyLlmJobTransition(
    createMachineSnapshot({
      status: "processing",
      attempt: input.attempt,
      traceId: input.traceId,
    }),
    {
      type: "cancel",
      reason: input.reason,
      now,
    },
  );
  const [canceled] = await db
    .update(llmJobs)
    .set({
      status: next.status,
      lastError: next.lastError,
      completedAt: next.completedAt,
      traceId: next.traceId,
      claimedAt: next.claimedAt,
      leaseExpiresAt: next.leaseExpiresAt,
      updatedAt: next.updatedAt,
    })
    .where(guardedProcessingWrite(input))
    .returning();

  if (!canceled) {
    await recordStaleWriteMetric(db, options, {
      jobId: input.jobId,
      traceId: input.traceId,
    });
    return false;
  }

  await runMirrorHook(options, "onCanceled", canceled);
  recordLlmJobMetric(options, {
    name: "llm_job.canceled",
    context: {
      worker: canceled.worker,
      jobType: canceled.jobType,
      phase: canceled.phase,
      status: canceled.status,
      traceId: canceled.traceId,
    },
    values: {
      attempt: canceled.attempt,
      sweepAttempts: canceled.sweepAttempts,
    },
  });
  await publishOrchestrationTransition(canceled, "canceled");
  return true;
}
