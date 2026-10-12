import {
  extractGuidelineRecommendations,
  inspectGuidelineRecommendationPayload,
} from "@workers/guideline/recommendations";
import { and, desc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { guidelineJobs, userGuidelineSelections } from "~/lib/database/schema";
import { chooseAutomaticGuideline } from "~/lib/guidelines/automatic-selection";
import {
  NCCN_GUIDELINE_IDS,
  resolveCanonicalNccnGuidelineId,
} from "~/lib/guidelines/nccn-data.server";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";

type Database = DrizzleD1Database<typeof schema>;
export type GuidelineSelection = {
  guidelineId: string | null;
  state: "selected" | "pending" | "review_required" | "unavailable";
  source?: "manual" | "automatic";
  recommendationJobId?: string;
  confidence?: number;
};

/** Manual decisions remain explicit; automatic choices are derived from current evidence. */
export async function resolvePatientGuidelineSelection(
  db: Database,
  patientId: string,
  language: string,
  snapshotHash?: string,
): Promise<GuidelineSelection> {
  const manual = await db.query.userGuidelineSelections.findFirst({
    where: eq(userGuidelineSelections.patientId, patientId),
  });
  const manualId = manual?.selectedGuidelineId
    ? resolveCanonicalNccnGuidelineId(manual.selectedGuidelineId)
    : null;
  if (manualId)
    return { guidelineId: manualId, state: "selected", source: "manual" };
  const hash =
    snapshotHash ?? (await getLatestPatientSnapshot(db, patientId))?.inputHash;
  if (!hash) return { guidelineId: null, state: "unavailable" as const };
  const job = await db.query.guidelineJobs.findFirst({
    where: and(
      eq(guidelineJobs.patientId, patientId),
      eq(guidelineJobs.type, "recommendation"),
      eq(guidelineJobs.contextHash, hash),
      eq(guidelineJobs.language, language),
    ),
    orderBy: [desc(guidelineJobs.createdAt), desc(guidelineJobs.id)],
  });
  if (!job || job.status === "failed")
    return { guidelineId: null, state: "unavailable" as const };
  if (job.status !== "completed")
    return { guidelineId: null, state: "pending" as const };
  let result: unknown;
  try {
    result = JSON.parse(job.result ?? "null");
  } catch {
    return { guidelineId: null, state: "unavailable" as const };
  }
  const inspected = inspectGuidelineRecommendationPayload(result);
  if (
    !inspected.recognized ||
    inspected.candidates.some((candidate) => {
      if (!candidate || typeof candidate !== "object") return true;
      const value = candidate as Record<string, unknown>;
      return (
        typeof value.confidence !== "number" ||
        !Number.isFinite(value.confidence) ||
        value.confidence < 0 ||
        value.confidence > 1 ||
        typeof value.rationale !== "string" ||
        !value.rationale.trim()
      );
    })
  )
    return { guidelineId: null, state: "unavailable" };
  const candidates = extractGuidelineRecommendations(
    result,
    NCCN_GUIDELINE_IDS,
    5,
  );
  const guidelineId = chooseAutomaticGuideline(candidates);
  return {
    guidelineId,
    state: guidelineId ? "selected" : "review_required",
    source: "automatic",
    recommendationJobId: job.id,
    confidence: candidates.find(
      (candidate) => candidate.guidelineId === guidelineId,
    )?.confidence,
  };
}
