import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import type { LlmJobRow } from "./mirror";
import {
  type ClaimLlmJobResult,
  claimLlmJob,
  LlmJobEarlyDeliveryError,
  type RuntimeOptions,
  recordLlmJobMetric,
  renewLlmJobLease,
  rescheduleLlmJob,
} from "./runtime";
import {
  type LlmJobOwnerTerminalizer,
  terminalizeLlmJob,
} from "./terminalizer";
import type {
  LlmJobDeliveryOutcome,
  LlmJobMessage,
  LlmJobWorker,
  LlmJobWriteGuard,
} from "./types";

/** Consume one decoded canonical delivery. Crashes during settlement leave the
 * durable terminal intent or expired processing lease available to the sweeper. */
export async function consumeLlmJobDelivery(
  db: DrizzleD1Database<typeof schema>,
  delivery: Pick<Message, "ack" | "retry">,
  message: LlmJobMessage,
  input: {
    worker: LlmJobWorker;
    leaseMs: number;
    requireLiveLease?: boolean;
    consumeAttempt?: boolean;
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
        jobType: message.jobType,
        phase: message.phase,
        leaseMs: input.leaseMs,
        consumeAttempt: input.consumeAttempt,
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
    ...(input.requireLiveLease ? { requireLiveLease: true } : {}),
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
    // A phased owner released its lease only after recording its continuation.
    if (outcome.status === "continued") {
      delivery.ack();
      return;
    }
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
              incrementAttempt: outcome.incrementAttempt,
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
                  ? { status: "completed", resultRef: outcome.resultRef }
                  : { status: "failed", code: outcome.code },
            },
            {
              ...options,
              requireNewTransition: true,
              requireLiveLease: input.requireLiveLease,
            },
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
