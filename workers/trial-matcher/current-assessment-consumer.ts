import { getR2Binding, type Env as WorkerEnv } from "@workers/shared/bindings";
import type { getWorkerDb } from "@workers/shared/database";
import { createTrialMatcherOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import {
  claimLlmJob,
  rescheduleLlmJob,
  terminalizeLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import type { LlmJobQueueMessage } from "@workers/shared/queues";
import { getGovernedRetryDelaySeconds } from "@workers/shared/retry-policy";
import { eq } from "drizzle-orm";
import { llmJobs } from "~/lib/database/schema";
import { generateCurrentTrialCandidateAssessmentForPatient } from "~/lib/services/trial-candidate-assessment-request.server";

type Database = ReturnType<typeof getWorkerDb>;
type ConsumerEnv = WorkerEnv & {
  TRIAL_MATCHING_QUEUE?: Queue;
};

const LEASE_MS = 15 * 60_000;

function readRuntime(value: unknown) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return safeParseObject(typeof value === "string" ? value : null);
}

function runtimeFlag(runtime: Record<string, unknown>, key: string) {
  return typeof runtime[key] === "string" ? String(runtime[key]) : undefined;
}

export async function consumeCurrentTrialCandidateAssessment(input: {
  db: Database;
  env: ConsumerEnv;
  message: Message<unknown>;
  canonicalMessage: LlmJobQueueMessage;
  metrics: Pick<MetricsDispatcher, "record">;
  requestId: string;
}): Promise<void> {
  const { db, env, message, canonicalMessage, metrics, requestId } = input;
  const owner = createTrialMatcherOwnerTerminalizer(db);
  try {
    const claimed = await claimLlmJob(db, {
      jobId: canonicalMessage.jobId,
      worker: "trial-matcher",
      traceId: canonicalMessage.traceId,
      dispatchGeneration: canonicalMessage.dispatchGeneration,
      leaseMs: LEASE_MS,
      ownerTerminalizer: owner,
    });
    if (!claimed || claimed.kind !== "claimed" || !claimed.job.traceId) {
      message.ack();
      return;
    }
    const payload = safeParseObject(claimed.job.payload) ?? {};
    const expectedSnapshotId =
      typeof payload.expectedSnapshotId === "string"
        ? payload.expectedSnapshotId
        : "";
    const expectedAdmissionId =
      typeof payload.admissionId === "string" ? payload.admissionId : "";
    const expectedAdmissionEvidenceDigest =
      typeof payload.admissionEvidenceDigest === "string"
        ? payload.admissionEvidenceDigest
        : "";
    const runtime = readRuntime(payload.runtime);
    if (
      !expectedSnapshotId ||
      !expectedAdmissionId ||
      !expectedAdmissionEvidenceDigest ||
      !runtime
    ) {
      throw new Error("current-trial-assessment-invalid-payload");
    }
    await generateCurrentTrialCandidateAssessmentForPatient(
      db,
      {
        assessmentId: claimed.job.id,
        patientId: claimed.job.patientId,
        expectedSnapshotId,
        expectedAdmissionId,
        expectedAdmissionEvidenceDigest,
        createdAt: claimed.job.createdAt,
        runtime: {
          environment: runtimeFlag(runtime, "environment"),
          v2Flag: runtimeFlag(runtime, "v2Flag"),
          v3Flag: runtimeFlag(runtime, "v3Flag"),
          v4Flag: runtimeFlag(runtime, "v4Flag"),
          v5Flag: runtimeFlag(runtime, "v5Flag"),
        },
      },
      { artifacts: getR2Binding(env) },
    );
    metrics.record("trial_performance", {
      dims: { stage: "current_assessment_complete" },
      values: { durationMs: Date.now() - claimed.job.createdAt.getTime() },
      traceId: claimed.job.traceId,
      requestId,
    });
    const terminalized = await terminalizeLlmJob(
      db,
      {
        jobId: claimed.job.id,
        attempt: claimed.job.attempt,
        traceId: claimed.job.traceId,
        owner,
        outcome: { status: "completed", resultRef: claimed.job.id },
      },
      { metrics, requestId },
    );
    if (terminalized) message.ack();
    else message.retry();
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    const terminal =
      /snapshot|admission|contract|invalid-payload|generation-denied|suspended/i.test(
        failure.message,
      );
    const current = await db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, canonicalMessage.jobId),
    });
    if (current?.status !== "processing" || !current.traceId) {
      message.retry();
      return;
    }
    if (!terminal && current.attempt < current.maxAttempts) {
      const delaySeconds = getGovernedRetryDelaySeconds(
        current.attempt,
        failure,
      );
      await rescheduleLlmJob(db, {
        jobId: current.id,
        attempt: current.attempt,
        traceId: current.traceId,
        availableAt: new Date(Date.now() + delaySeconds * 1000),
        error: "current-trial-assessment-transient-failure",
      });
      message.retry({ delaySeconds });
      return;
    }
    try {
      await terminalizeLlmJob(db, {
        jobId: current.id,
        attempt: current.attempt,
        traceId: current.traceId,
        owner,
        outcome: {
          status: "failed",
          code: terminal
            ? "current-trial-assessment-contract-failure"
            : "current-trial-assessment-retry-exhausted",
        },
      });
      message.ack();
    } catch {
      message.retry();
    }
  }
}
