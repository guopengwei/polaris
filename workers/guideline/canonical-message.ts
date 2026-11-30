import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import {
  createGuidelineQueueMessage,
  type GuidelineQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import type { llmJobs } from "~/lib/database/schema";
import { normalizeGuidelineAudience } from "./utils";
export function hydrateGuidelineMessageFromCanonicalJob(
  job: typeof llmJobs.$inferSelect,
): GuidelineQueueMessage {
  // Older canonical jobs derive optional context from their owner row.
  const payload = job.payload ? safeParseObject(job.payload) : {};
  const type = job.jobType;
  if (
    !payload ||
    (type !== "recommendation" && type !== "analysis") ||
    (payload.type !== undefined && payload.type !== type)
  ) {
    throw new Error("Invalid canonical guideline job payload");
  }

  const guidelineId =
    typeof payload.guidelineId === "string" ? payload.guidelineId : undefined;
  const contextHash =
    typeof payload.contextHash === "string" ? payload.contextHash : undefined;
  const limit =
    typeof payload.limit === "number" ? Math.trunc(payload.limit) : undefined;
  const force = typeof payload.force === "boolean" ? payload.force : undefined;
  const recommendationContractVersion =
    payload.recommendationContractVersion === 2 ? 2 : undefined;
  const condition =
    payload.condition && typeof payload.condition === "object"
      ? (payload.condition as GuidelineQueueMessage["condition"])
      : undefined;
  const conditionFingerprint =
    typeof payload.conditionFingerprint === "string"
      ? payload.conditionFingerprint
      : undefined;
  const conditionCandidates = Array.isArray(payload.conditionCandidates)
    ? (payload.conditionCandidates as GuidelineQueueMessage["conditionCandidates"])
    : undefined;
  const language =
    typeof payload.language === "string"
      ? payload.language
      : normalizeQueueLanguage(null);
  const audience = normalizeGuidelineAudience(payload.audience);

  const rawMetadata =
    payload.metadata && typeof payload.metadata === "object"
      ? (payload.metadata as Record<string, unknown>)
      : undefined;

  return createGuidelineQueueMessage({
    jobId: job.id,
    type,
    patientId: job.patientId,
    audience,
    guidelineId,
    contextHash,
    limit,
    force,
    recommendationContractVersion,
    condition,
    conditionFingerprint,
    conditionCandidates,
    language,
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
    traceId: job.traceId ?? crypto.randomUUID(),
    queuedAt: Date.now(),
    metadata: rawMetadata,
  });
}
