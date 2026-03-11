import type { MetricsDispatcher } from "@workers/shared/metrics";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { and, eq, isNull, lt, or } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { llmJobs } from "~/lib/database/schema";

import type { LlmJobWorker } from "./types";

export const MAX_LLM_QUEUED_STALENESS_MS = 5 * 60_000;
export const MAX_LLM_PROCESSING_STALENESS_MS = 10 * 60_000;
export const MAX_LLM_SWEEP_ATTEMPTS = 3;

export const STALE_LLM_JOB_ERROR =
  "LLM job marked as failed by stuck-job sweeper";

type SweepOptions = {
  readonly worker: LlmJobWorker;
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
      worker: llmJobs.worker,
      jobType: llmJobs.jobType,
      phase: llmJobs.phase,
      status: llmJobs.status,
      attempt: llmJobs.attempt,
      sweepAttempts: llmJobs.sweepAttempts,
      updatedAt: llmJobs.updatedAt,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.worker, options.worker),
        or(
          and(
            eq(llmJobs.status, "queued"),
            lt(llmJobs.queuedAt, staleQueuedThreshold),
          ),
          and(
            eq(llmJobs.status, "processing"),
            or(
              lt(llmJobs.claimedAt, staleProcessingThreshold),
              and(
                isNull(llmJobs.claimedAt),
                lt(llmJobs.queuedAt, staleProcessingThreshold),
              ),
            ),
          ),
        ),
      ),
    );

  let requeued = 0;
  let markedFailed = 0;

  for (const job of staleJobs) {
    if (job.sweepAttempts >= maxSweepAttempts) {
      const failed = await db
        .update(llmJobs)
        .set({
          status: "failed",
          lastError: `${STALE_LLM_JOB_ERROR} (exceeded sweep retry cap)`,
          completedAt: now,
          traceId: null,
          claimedAt: null,
          leaseExpiresAt: null,
          updatedAt: now,
        })
        .where(
          and(
            eq(llmJobs.id, job.id),
            eq(llmJobs.status, job.status),
            eq(llmJobs.updatedAt, job.updatedAt),
          ),
        )
        .returning({ id: llmJobs.id });

      if (failed.length > 0) {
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
            reason: "sweep_retry_cap",
          },
        });
      }
      continue;
    }

    const reclaimed = await db
      .update(llmJobs)
      .set({
        status: "queued",
        sweepAttempts: job.sweepAttempts + 1,
        traceId: null,
        claimedAt: null,
        leaseExpiresAt: null,
        completedAt: null,
        lastError: null,
        updatedAt: job.updatedAt,
      })
      .where(
        and(
          eq(llmJobs.id, job.id),
          eq(llmJobs.status, job.status),
          eq(llmJobs.updatedAt, job.updatedAt),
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
        sweepAttempts: job.sweepAttempts + 1,
      },
    });

    const message = createLlmJobQueueMessage({
      jobId: job.id,
      worker: options.worker,
      jobType: job.jobType,
      phase: job.phase,
      attempt: job.attempt,
      enqueuedAt: nowMs,
    });

    try {
      await queue.send(message);
      await db
        .update(llmJobs)
        .set({
          queuedAt: now,
          availableAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(llmJobs.id, job.id),
            eq(llmJobs.status, "queued"),
            eq(llmJobs.sweepAttempts, job.sweepAttempts + 1),
            eq(llmJobs.updatedAt, job.updatedAt),
          ),
        )
        .run();
      requeued += 1;
      recordSweepMetric(options, {
        name: "llm_job.requeued",
        worker: job.worker,
        jobType: job.jobType,
        phase: job.phase,
        status: "queued",
        values: {
          attempt: job.attempt,
          sweepAttempts: job.sweepAttempts + 1,
        },
        dims: {
          reason: "sweeper",
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("Failed to re-enqueue swept llm job", {
        jobId: job.id,
        worker: options.worker,
        error: message,
      });
      recordSweepMetric(options, {
        name: "llm_job.swept",
        worker: job.worker,
        jobType: job.jobType,
        phase: job.phase,
        status: "requeue_send_failed",
        values: {
          attempt: job.attempt,
          sweepAttempts: job.sweepAttempts + 1,
        },
        error: message,
      });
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
