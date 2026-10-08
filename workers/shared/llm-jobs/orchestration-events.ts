import { getRuntimeBindings } from "@workers/shared/bindings";
import type { JobTransitionEventV1 } from "~/lib/services/condition-analysis-orchestrator";
import type { LlmJobRow } from "./mirror";
import { sanitizeTransitionError } from "./transition-errors";

export async function publishOrchestrationTransition(
  job: LlmJobRow,
  state: JobTransitionEventV1["state"],
): Promise<void> {
  try {
    const queue = getRuntimeBindings().queues.analysisOrchestrationEvents;
    if (queue) {
      await queue.send({
        eventId: crypto.randomUUID(),
        jobId: job.id,
        worker: job.worker,
        state,
        phase: job.phase,
        attempt: Math.max(1, job.attempt),
        maximumAttempts: job.maxAttempts,
        nextRetryAt:
          state === "retrying"
            ? (job.availableAt?.toISOString() ?? null)
            : null,
        resultReference: state === "completed" ? job.resultRef : null,
        sanitizedErrorCode: sanitizeTransitionError(job.lastError),
        occurredAt: (job.updatedAt ?? new Date()).toISOString(),
      } satisfies JobTransitionEventV1);
    }
  } catch (error) {
    console.error("Analysis orchestration transition delivery failed", {
      jobId: job.id,
      worker: job.worker,
      state,
      error: error instanceof Error ? error.message : String(error),
    });
  }
  if (!job.refreshItemId) return;
  try {
    await getRuntimeBindings().queues.caseRefresh?.send({
      version: 2,
      type: "canonical_job_transition",
      eventId: crypto.randomUUID(),
      refreshItemId: job.refreshItemId,
      canonicalJobId: job.id,
      state,
      resultArtifactId:
        state === "completed" ? (job.resultRef ?? undefined) : undefined,
      failureCode:
        state === "failed"
          ? (job.failureCode ?? "orchestration_failure")
          : undefined,
      occurredAt: (job.updatedAt ?? new Date()).getTime(),
    });
  } catch {
    // D1 remains authoritative; the Case Refresh reconciler repairs delivery.
    console.error("Case Refresh transition delivery failed", {
      worker: job.worker,
      state,
    });
  }
}
