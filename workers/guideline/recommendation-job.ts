import { createGeminiClient } from "@workers/shared/gemini";
import { loadSnapshotByHash } from "@workers/shared/patient-snapshot";
import type { GuidelineQueueMessage } from "@workers/shared/queues";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";

import type { GuidelineJobRow } from "./persistence";
import { createGuidelineRecommendations } from "./prompts";
import type { GuidelineRouteContext } from "./shared";
import { DEFAULT_RECOMMENDATION_LIMIT } from "./utils";

export async function runGuidelineRecommendationJob(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  payload: GuidelineQueueMessage,
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
) {
  if (!job.contextHash) {
    throw new Error("Guideline job missing context hash");
  }
  const snapshot = await loadSnapshotByHash(
    context,
    job.patientId,
    job.contextHash,
  );
  if (!snapshot) {
    throw new Error("No context snapshot available for recommendations");
  }
  const metadata = parsePatientSnapshotMetadata(snapshot.metadata);
  if (
    payload.recommendationContractVersion !== 2 ||
    !payload.condition ||
    !payload.conditionFingerprint ||
    metadata?.schemaVersion !== 3 ||
    metadata.condition?.conditionFingerprint !== payload.conditionFingerprint
  ) {
    throw new Error("guideline_recommendation_contract_mismatch");
  }
  const recommendations = await createGuidelineRecommendations(
    createGeminiClient(context),
    snapshot.summary,
    payload.limit ?? DEFAULT_RECOMMENDATION_LIMIT,
    logger,
    payload.language,
    payload.condition,
    context.deadlineAt,
  );
  logger.info("Generated guideline recommendations", {
    count: recommendations.length,
  });
  return {
    patientId: job.patientId,
    contextHash: snapshot.inputHash,
    recommendations,
  };
}
