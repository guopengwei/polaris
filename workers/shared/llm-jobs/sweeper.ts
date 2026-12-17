import type { MetricsDispatcher } from "@workers/shared/metrics";
import { and, eq, isNull, lt, lte, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { llmJobs } from "~/lib/database/schema";
import {
  applyLlmJobTransition,
  type LlmJobMachineSnapshot,
} from "~/lib/llm-jobs/fsm";
import { createLogger } from "~/lib/observability/logger";
import { consumesClaimAttempt } from "./attempt-policy";
import { dispatchLlmJob, recoverPendingLlmJobDispatches } from "./dispatch";
import {
  type LlmJobOwnerTerminalizer,
  terminalizeLlmJob,
} from "./terminalizer";
import type { LlmJobWorker } from "./types";

// Paid D1: reserve 24 calls per terminal sync (owner proof, ledger, CAS,
// recovery write), 4 per dispatch, two scans and >400 for sibling work.
// Updated/due ordering is the durable continuation, including failed sends.
const RECOVERY_CALL_BUDGET = 560;
const DISPATCH_PAGE = 20;
const SWEEP_PAGE = Math.floor((RECOVERY_CALL_BUDGET - 4 * DISPATCH_PAGE) / 24);

const diagnostics = createLogger("llm-job-sweeper");

export const MAX_LLM_QUEUED_STALENESS_MS = 5 * 60_000;
export const MAX_LLM_PROCESSING_STALENESS_MS = 10 * 60_000;
export const MAX_LLM_SWEEP_ATTEMPTS = 3;

export const STALE_LLM_JOB_ERROR =
  "LLM job marked as failed by stuck-job sweeper";

type SweepOptions = {
  readonly worker: LlmJobWorker;
  readonly jobType?: string;
  readonly ownerTerminalizer: LlmJobOwnerTerminalizer;
  readonly nowMs?: number;
  readonly maxQueuedStalenessMs?: number;
  readonly maxProcessingStalenessMs?: number;
  readonly maxSweepAttempts?: number;
  readonly metrics?: Pick<MetricsDispatcher, "record">;
  readonly requestId?: string;
  readonly traceId?: string;
};

function recordSweepMetric(
  options: SweepOptions,
  input: {
    readonly name: "llm_job.swept" | "llm_job.requeued" | "llm_job.failed";
    readonly worker: string;
    readonly jobType: string;
    readonly phase: string;
    readonly status: string;
    readonly values?: Record<string, number>;
    readonly dims?: Record<string, string>;
    readonly error?: string;
  },
): void {
  const metrics = options.metrics;
  if (!metrics) {
    return;
  }

  metrics.record(input.name, {
    dims: {
      worker: input.worker || "unknown",
      jobType: input.jobType || "unknown",
      phase: input.phase || "default",
      status: input.status || "unknown",
      ...(input.dims ?? {}),
    },
    values: {
      count: 1,
      ...(input.values ?? {}),
    },
    requestId: options.requestId,
    traceId: options.traceId,
    error: input.error,
  });
}

function createSweepSnapshot(input: {
  readonly status: LlmJobMachineSnapshot["status"];
  readonly phase: string;
  readonly attempt: number;
  readonly maxAttempts: number;
  readonly sweepAttempts: number;
  readonly traceId: string | null;
  readonly availableAt: Date | null;
  readonly queuedAt: Date | null;
  readonly claimedAt: Date | null;
  readonly leaseExpiresAt: Date | null;
  readonly completedAt: Date | null;
  readonly resultRef: string | null;
  readonly lastError: string | null;
  readonly updatedAt: Date | null;
}): LlmJobMachineSnapshot {
  return {
    status: input.status,
    phase: input.phase,
    attempt: input.attempt,
    maxAttempts: input.maxAttempts,
    sweepAttempts: input.sweepAttempts,
    traceId: input.traceId,
    availableAt: input.availableAt,
    queuedAt: input.queuedAt,
    claimedAt: input.claimedAt,
    leaseExpiresAt: input.leaseExpiresAt,
    completedAt: input.completedAt,
    resultRef: input.resultRef,
    lastError: input.lastError,
    updatedAt: input.updatedAt,
  };
}

export async function sweepStuckLlmJobs(
  db: DrizzleD1Database<typeof schema>,
  queue: Queue,
  options: SweepOptions,
): Promise<{
  requeued: number;
  markedFailed: number;
}> {
  const nowMs = options.nowMs ?? Date.now();
  const now = new Date(nowMs);
  const maxQueuedStalenessMs =
    options.maxQueuedStalenessMs ?? MAX_LLM_QUEUED_STALENESS_MS;
  const maxProcessingStalenessMs =
    options.maxProcessingStalenessMs ?? MAX_LLM_PROCESSING_STALENESS_MS;
  const maxSweepAttempts = options.maxSweepAttempts ?? MAX_LLM_SWEEP_ATTEMPTS;
  const staleQueuedThreshold = new Date(nowMs - maxQueuedStalenessMs);
  const staleProcessingThreshold = new Date(nowMs - maxProcessingStalenessMs);

  const staleJobs = await db
    .select({
      id: llmJobs.id,
      dispatchGeneration: llmJobs.dispatchGeneration,
      terminalOutcome: llmJobs.terminalOutcome,
      worker: llmJobs.worker,
      jobType: llmJobs.jobType,
      phase: llmJobs.phase,
      status: llmJobs.status,
      attempt: llmJobs.attempt,
      maxAttempts: llmJobs.maxAttempts,
      sweepAttempts: llmJobs.sweepAttempts,
      traceId: llmJobs.traceId,
      availableAt: llmJobs.availableAt,
      queuedAt: llmJobs.queuedAt,
      claimedAt: llmJobs.claimedAt,
      leaseExpiresAt: llmJobs.leaseExpiresAt,
      completedAt: llmJobs.completedAt,
      resultRef: llmJobs.resultRef,
      lastError: llmJobs.lastError,
      updatedAt: llmJobs.updatedAt,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.worker, options.worker),
        options.jobType ? eq(llmJobs.jobType, options.jobType) : undefined,
        lte(llmJobs.availableAt, now),
        or(
          and(
            eq(llmJobs.status, "queued"),
            lt(llmJobs.queuedAt, staleQueuedThreshold),
          ),
          and(
            eq(llmJobs.status, "processing"),
            or(
              and(
                isNull(llmJobs.leaseExpiresAt),
                lt(llmJobs.claimedAt, staleProcessingThreshold),
              ),
              and(
                isNull(llmJobs.claimedAt),
                isNull(llmJobs.leaseExpiresAt),
                lt(llmJobs.queuedAt, staleProcessingThreshold),
              ),
              lt(llmJobs.leaseExpiresAt, now),
            ),
          ),
        ),
      ),
    )
    .orderBy(llmJobs.updatedAt, llmJobs.id)
    .limit(SWEEP_PAGE);

  let requeued = 0;
  let markedFailed = 0;

  for (const job of staleJobs) {
    try {
      if (job.terminalOutcome) {
        const outcome = JSON.parse(job.terminalOutcome) as Parameters<
          typeof terminalizeLlmJob
        >[1]["outcome"];
        await terminalizeLlmJob(
          db,
          {
            jobId: job.id,
            expected: job,
            owner: options.ownerTerminalizer,
            outcome,
            attempt: job.attempt,
            traceId: job.traceId,
            nowMs,
          },
          options,
        );
        continue;
      }
      const exhausted =
        consumesClaimAttempt(job) && job.attempt >= job.maxAttempts;
      if (exhausted || job.sweepAttempts >= maxSweepAttempts) {
        const failed = await terminalizeLlmJob(
          db,
          {
            jobId: job.id,
            expected: job,
            owner: options.ownerTerminalizer,
            outcome: {
              status: "failed",
              code: exhausted
                ? "attempt_budget_exhausted"
                : `${STALE_LLM_JOB_ERROR} (exceeded sweep retry cap)`,
            },
            attempt: job.attempt,
            traceId: job.traceId,
            nowMs,
          },
          options,
        );

        if (failed) {
          markedFailed += 1;
          recordSweepMetric(options, {
            name: "llm_job.failed",
            worker: job.worker,
            jobType: job.jobType,
            phase: job.phase,
            status: "failed",
            values: {
              attempt: job.attempt,
              sweepAttempts: job.sweepAttempts,
            },
            dims: {
              reason: exhausted
                ? "attempt_budget_exhausted"
                : "sweep_retry_cap",
            },
          });
        }
        continue;
      }

      const next = applyLlmJobTransition(createSweepSnapshot(job), {
        type: "sweep_requeue",
        now,
        sweepAttempts: job.sweepAttempts + 1,
      });

      const reclaimed = await db
        .update(llmJobs)
        .set({
          status: next.status,
          sweepAttempts: next.sweepAttempts,
          traceId: next.traceId,
          claimedAt: next.claimedAt,
          leaseExpiresAt: next.leaseExpiresAt,
          completedAt: next.completedAt,
          lastError: next.lastError,
          dispatchGeneration: sql`${llmJobs.dispatchGeneration} + 1`,
          dispatchAttempts: 0,
          dispatchPendingAt: now,
          queueEnqueuedAt: null,
          lastDispatchError: null,
          updatedAt: next.updatedAt,
        })
        .where(
          and(
            eq(llmJobs.id, job.id),
            eq(llmJobs.status, job.status),
            eq(llmJobs.updatedAt, job.updatedAt),
            eq(llmJobs.dispatchGeneration, job.dispatchGeneration),
            job.leaseExpiresAt
              ? eq(llmJobs.leaseExpiresAt, job.leaseExpiresAt)
              : isNull(llmJobs.leaseExpiresAt),
            isNull(llmJobs.terminalOutcome),
          ),
        )
        .returning({ id: llmJobs.id });

      if (reclaimed.length === 0) {
        continue;
      }

      recordSweepMetric(options, {
        name: "llm_job.swept",
        worker: job.worker,
        jobType: job.jobType,
        phase: job.phase,
        status: "reclaimed",
        values: {
          attempt: job.attempt,
          sweepAttempts: next.sweepAttempts,
        },
      });

      const dispatch = await dispatchLlmJob(
        db,
        queue,
        { jobId: job.id, worker: options.worker },
        {
          nowMs,
          metrics: options.metrics,
          requestId: options.requestId,
          traceId: options.traceId,
        },
      );
      if (dispatch.disposition === "enqueued") {
        requeued += 1;
        recordSweepMetric(options, {
          name: "llm_job.requeued",
          worker: job.worker,
          jobType: job.jobType,
          phase: job.phase,
          status: "queued",
          values: {
            attempt: job.attempt,
            sweepAttempts: next.sweepAttempts,
          },
          dims: {
            reason: "sweeper",
          },
        });
      } else if (dispatch.disposition === "pending_recovery") {
        recordSweepMetric(options, {
          name: "llm_job.swept",
          worker: job.worker,
          jobType: job.jobType,
          phase: job.phase,
          status: "requeue_send_failed",
          values: {
            attempt: job.attempt,
            sweepAttempts: next.sweepAttempts,
          },
          error: "queue_send_failed",
        });
      }
    } catch (error) {
      diagnostics.error(
        "LLM job recovery deferred",
        {
          jobId: job.id,
          worker: options.worker,
        },
        error,
      );
      await db
        .update(llmJobs)
        .set({
          lastError: "terminal_reconciliation_failed",
          availableAt: new Date(nowMs + 5 * 60_000),
          updatedAt: now,
        })
        .where(
          and(
            eq(llmJobs.id, job.id),
            eq(llmJobs.attempt, job.attempt),
            eq(llmJobs.status, job.status),
            eq(llmJobs.dispatchGeneration, job.dispatchGeneration),
            eq(llmJobs.updatedAt, job.updatedAt),
            job.traceId === null
              ? isNull(llmJobs.traceId)
              : eq(llmJobs.traceId, job.traceId),
          ),
        );
    }
  }

  recordSweepMetric(options, {
    name: "llm_job.swept",
    worker: options.worker,
    jobType: "*",
    phase: "*",
    status: "completed",
    values: {
      scanned: staleJobs.length,
      requeued,
      markedFailed,
    },
  });

  return { requeued, markedFailed };
}

export async function recoverAndSweepLlmJobs(
  db: DrizzleD1Database<typeof schema>,
  queue: Queue,
  options: SweepOptions,
): Promise<{ requeued: number; markedFailed: number }> {
  const recovered = await recoverPendingLlmJobDispatches(db, queue, {
    limit: DISPATCH_PAGE,
    worker: options.worker,
    jobType: options.jobType,
    nowMs: options.nowMs,
    metrics: options.metrics,
    requestId: options.requestId,
    traceId: options.traceId,
  });
  const swept = await sweepStuckLlmJobs(db, queue, options);
  return {
    requeued: swept.requeued + recovered.enqueued,
    markedFailed: swept.markedFailed,
  };
}
