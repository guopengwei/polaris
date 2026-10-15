import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import {
  createSecondOpinionQueueMessage,
  type SecondOpinionQueueMessage,
} from "@workers/shared/queues";
import type { llmJobs } from "~/lib/database/schema";

export const DEFAULT_SECOND_OPINION_HASH = "default-no-questions";

export function hydrateSecondOpinionMessageFromCanonicalJob(
  job: typeof llmJobs.$inferSelect,
): SecondOpinionQueueMessage {
  const payload = safeParseObject(job.payload) ?? {};
  if (job.jobType !== "second-opinion") {
    throw new Error(
      `Unsupported canonical second-opinion job type: ${job.jobType}`,
    );
  }

  const guidelineId = payload.guidelineId;
  const analysisRunId = payload.analysisRunId;
  const contextHash = payload.contextHash;
  const questionHash = payload.questionHash;
  if (
    typeof guidelineId !== "string" ||
    typeof contextHash !== "string" ||
    typeof questionHash !== "string"
  ) {
    throw new Error("Canonical second-opinion job payload missing identifiers");
  }

  const questions = Array.isArray(payload.questions)
    ? payload.questions.filter(
        (question): question is string =>
          typeof question === "string" && question.length > 0,
      )
    : undefined;
  const force = typeof payload.force === "boolean" ? payload.force : undefined;
  const language =
    typeof payload.language === "string" ? payload.language : "en";
  const pinnedAnalysisRunId =
    typeof analysisRunId === "string" ? analysisRunId : undefined;

  return createSecondOpinionQueueMessage({
    jobId: job.id,
    patientId: job.patientId,
    guidelineId,
    analysisRunId: pinnedAnalysisRunId,
    analysisVersions:
      typeof payload.analysisVersions === "object" &&
      payload.analysisVersions !== null
        ? (payload.analysisVersions as {
            promptVersion: number;
            schemaVersion: number;
          })
        : undefined,
    snapshotId:
      typeof payload.snapshotId === "string" ? payload.snapshotId : undefined,
    releaseSetId:
      typeof payload.releaseSetId === "string"
        ? payload.releaseSetId
        : undefined,
    policyVersion:
      typeof payload.policyVersion === "string"
        ? payload.policyVersion
        : undefined,
    contextHash,
    questionHash,
    questions,
    force,
    language,
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
    traceId: job.traceId ?? crypto.randomUUID(),
    queuedAt: Date.now(),
  });
}
