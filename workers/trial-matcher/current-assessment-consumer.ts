import { getR2Binding, type Env as WorkerEnv } from "@workers/shared/bindings";
import type { getWorkerDb } from "@workers/shared/database";
import { consumeLlmJobDelivery } from "@workers/shared/llm-jobs/delivery";
import { createTrialMatcherOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import type { LlmJobQueueMessage } from "@workers/shared/queues";
import { getGovernedRetryDelaySeconds } from "@workers/shared/retry-policy";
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
    await consumeLlmJobDelivery(
      db,
      message,
      canonicalMessage,
      {
        worker: "trial-matcher",
        owner,
        leaseMs: LEASE_MS,
        retryDelaySeconds: getGovernedRetryDelaySeconds(message.attempts),
        async execute(job) {
          try {
            const payload = safeParseObject(job.payload) ?? {};
            const expectedSnapshotId =
              typeof payload.expectedSnapshotId === "string"
                ? payload.expectedSnapshotId
                : "";
            const expectedAdmissionId =
              typeof payload.admissionId === "string"
                ? payload.admissionId
                : "";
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
                assessmentId: job.id,
                patientId: job.patientId,
                expectedSnapshotId,
                expectedAdmissionId,
                expectedAdmissionEvidenceDigest,
                assessmentLimit:
                  typeof payload.assessmentLimit === "number"
                    ? payload.assessmentLimit
                    : undefined,
                createdAt: job.createdAt,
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
              values: { durationMs: Date.now() - job.createdAt.getTime() },
              traceId: job.traceId,
              requestId,
            });
            return { status: "completed", resultRef: job.id };
          } catch (error) {
            const failure =
              error instanceof Error ? error : new Error(String(error));
            const terminal =
              /snapshot|admission|contract|invalid-payload|generation-denied|suspended/i.test(
                failure.message,
              );
            if (!terminal && job.attempt < job.maxAttempts) {
              return {
                status: "retry",
                code: "current-trial-assessment-transient-failure",
                delaySeconds: getGovernedRetryDelaySeconds(
                  job.attempt,
                  failure,
                ),
              };
            }
            return {
              status: "failed",
              code: terminal
                ? "current-trial-assessment-contract-failure"
                : "current-trial-assessment-retry-exhausted",
            };
          }
        },
      },
      { metrics, requestId },
    );
  } catch (error) {
    message.retry({
      delaySeconds: getGovernedRetryDelaySeconds(
        message.attempts,
        error instanceof Error ? error : undefined,
      ),
    });
  }
}
