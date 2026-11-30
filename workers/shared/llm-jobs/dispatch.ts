import type { MetricsDispatcher } from "@workers/shared/metrics";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { and, eq, isNull, lt, lte, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { llmJobs } from "~/lib/database/schema";

import type { LlmJobRow } from "./mirror";
import type { LlmJobWorker } from "./types";

export const MAX_LLM_DISPATCH_PENDING_MS = 30_000;
export const DEFAULT_LLM_DISPATCH_RECOVERY_LIMIT = 50;

type DispatchOptions = {
  readonly nowMs?: number;
  readonly metrics?: Pick<MetricsDispatcher, "record">;
  readonly logger?: Pick<Console, "warn">;
  readonly requestId?: string;
  readonly traceId?: string;
};

export type LlmJobDispatchResult = {
  readonly disposition:
    | "enqueued"
    | "pending_recovery"
    | "already_enqueued"
    | "not_dispatchable";
  readonly job: LlmJobRow;
};

function recordDispatchMetric(
  options: DispatchOptions,
  name:
    | "llm_job.dispatch_enqueued"
    | "llm_job.dispatch_pending"
    | "llm_job.dispatch_skipped",
  job: LlmJobRow,
  status: string,
): void {
  options.metrics?.record(name, {
    dims: {
      worker: job.worker,
      jobType: job.jobType,
      phase: job.phase,
      status,
    },
    values: {
      count: 1,
      dispatchAttempts: job.dispatchAttempts,
      dispatchGeneration: job.dispatchGeneration,
    },
    requestId: options.requestId,
    traceId: job.traceId ?? options.traceId,
  });
}

async function readDispatchJob(
  db: DrizzleD1Database<typeof schema>,
  input: { readonly jobId: string; readonly worker: LlmJobWorker },
): Promise<LlmJobRow> {
  const [job] = await db
    .select()
    .from(llmJobs)
    .where(and(eq(llmJobs.id, input.jobId), eq(llmJobs.worker, input.worker)))
    .limit(1);
  if (!job) {
    throw new Error("llm_job_dispatch_target_missing");
  }
  return job;
}

export async function prepareLlmJobDispatch(
  db: DrizzleD1Database<typeof schema>,
  input: { readonly jobId: string; readonly worker: LlmJobWorker },
  options: Pick<DispatchOptions, "nowMs"> = {},
): Promise<LlmJobRow | null> {
  const now = new Date(options.nowMs ?? Date.now());
  const [prepared] = await db
    .update(llmJobs)
    .set({
      dispatchGeneration: sql`${llmJobs.dispatchGeneration} + 1`,
      dispatchAttempts: 0,
      dispatchPendingAt: now,
      queueEnqueuedAt: null,
      lastDispatchError: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(llmJobs.id, input.jobId),
        eq(llmJobs.worker, input.worker),
        eq(llmJobs.status, "queued"),
      ),
    )
    .returning();
  return prepared ?? null;
}

export async function dispatchLlmJob(
  db: DrizzleD1Database<typeof schema>,
  queue: Queue,
  input: { readonly jobId: string; readonly worker: LlmJobWorker },
  options: DispatchOptions = {},
): Promise<LlmJobDispatchResult> {
  const now = new Date(options.nowMs ?? Date.now());
  const current = await readDispatchJob(db, input);
  if (current.status !== "queued" || current.availableAt > now) {
    recordDispatchMetric(options, "llm_job.dispatch_skipped", current, "state");
    return { disposition: "not_dispatchable", job: current };
  }
  if (current.queueEnqueuedAt) {
    recordDispatchMetric(
      options,
      "llm_job.dispatch_skipped",
      current,
      "already_enqueued",
    );
    return { disposition: "already_enqueued", job: current };
  }

  const [attempted] = await db
    .update(llmJobs)
    .set({
      dispatchAttempts: sql`${llmJobs.dispatchAttempts} + 1`,
      lastDispatchError: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(llmJobs.id, current.id),
        eq(llmJobs.worker, input.worker),
        eq(llmJobs.status, "queued"),
        eq(llmJobs.dispatchGeneration, current.dispatchGeneration),
        isNull(llmJobs.queueEnqueuedAt),
        lte(llmJobs.availableAt, now),
      ),
    )
    .returning();

  if (!attempted) {
    const refreshed = await readDispatchJob(db, input);
    return {
      disposition: refreshed.queueEnqueuedAt
        ? "already_enqueued"
        : "not_dispatchable",
      job: refreshed,
    };
  }

  const message = createLlmJobQueueMessage({
    jobId: attempted.id,
    worker: input.worker,
    jobType: attempted.jobType,
    phase: attempted.phase,
    attempt: attempted.attempt,
    dispatchGeneration: attempted.dispatchGeneration,
    traceId: attempted.traceId ?? options.traceId,
    enqueuedAt: now.getTime(),
  });

  try {
    await queue.send(message);
  } catch {
    const [pending] = await db
      .update(llmJobs)
      .set({
        dispatchPendingAt: now,
        lastDispatchError: "queue_send_failed",
        updatedAt: now,
      })
      .where(
        and(
          eq(llmJobs.id, attempted.id),
          eq(llmJobs.status, "queued"),
          eq(llmJobs.dispatchGeneration, attempted.dispatchGeneration),
          isNull(llmJobs.queueEnqueuedAt),
        ),
      )
      .returning();
    const job = pending ?? (await readDispatchJob(db, input));
    options.logger?.warn("LLM job queue dispatch pending recovery", {
      jobId: job.id,
      worker: job.worker,
      jobType: job.jobType,
      phase: job.phase,
      dispatchGeneration: job.dispatchGeneration,
    });
    recordDispatchMetric(
      options,
      "llm_job.dispatch_pending",
      job,
      "queue_send_failed",
    );
    return { disposition: "pending_recovery", job };
  }

  try {
    const [enqueued] = await db
      .update(llmJobs)
      .set({
        queuedAt: now,
        queueEnqueuedAt: now,
        dispatchPendingAt: null,
        lastDispatchError: null,
        updatedAt: now,
      })
      .where(
        and(
          eq(llmJobs.id, attempted.id),
          eq(llmJobs.status, "queued"),
          eq(llmJobs.dispatchGeneration, attempted.dispatchGeneration),
        ),
      )
      .returning();
    const job = enqueued ?? (await readDispatchJob(db, input));
    recordDispatchMetric(options, "llm_job.dispatch_enqueued", job, "enqueued");
    return { disposition: "enqueued", job };
  } catch {
    options.logger?.warn("LLM job dispatch acknowledgement was not persisted", {
      jobId: attempted.id,
      worker: attempted.worker,
      jobType: attempted.jobType,
      phase: attempted.phase,
      dispatchGeneration: attempted.dispatchGeneration,
    });
    recordDispatchMetric(
      options,
      "llm_job.dispatch_enqueued",
      attempted,
      "acknowledgement_pending",
    );
    return { disposition: "enqueued", job: attempted };
  }
}

export async function recoverPendingLlmJobDispatches(
  db: DrizzleD1Database<typeof schema>,
  queue: Queue,
  options: DispatchOptions & {
    readonly worker: LlmJobWorker;
    readonly jobType?: string;
    readonly maxPendingMs?: number;
    readonly limit?: number;
  },
): Promise<{ scanned: number; enqueued: number; pending: number }> {
  const nowMs = options.nowMs ?? Date.now();
  const now = new Date(nowMs);
  const staleAt = new Date(
    nowMs - (options.maxPendingMs ?? MAX_LLM_DISPATCH_PENDING_MS),
  );
  const jobs = await db
    .select({ id: llmJobs.id })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.worker, options.worker),
        options.jobType ? eq(llmJobs.jobType, options.jobType) : undefined,
        eq(llmJobs.status, "queued"),
        isNull(llmJobs.queueEnqueuedAt),
        lte(llmJobs.availableAt, now),
        or(
          lt(llmJobs.dispatchPendingAt, staleAt),
          and(isNull(llmJobs.dispatchPendingAt), lt(llmJobs.queuedAt, staleAt)),
        ),
      ),
    )
    .limit(options.limit ?? DEFAULT_LLM_DISPATCH_RECOVERY_LIMIT);

  let enqueued = 0;
  let pending = 0;
  for (const job of jobs) {
    const result = await dispatchLlmJob(
      db,
      queue,
      { jobId: job.id, worker: options.worker },
      options,
    );
    if (result.disposition === "enqueued") {
      enqueued += 1;
    } else if (result.disposition === "pending_recovery") {
      pending += 1;
    }
  }

  return { scanned: jobs.length, enqueued, pending };
}
