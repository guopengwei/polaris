import {
  extractGuidelineRecommendations,
  inspectGuidelineRecommendationPayload,
} from "@workers/guideline/recommendations";
import { and, desc, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { guidelineJobs, userGuidelineSelections } from "~/lib/database/schema";
import { chooseAutomaticGuideline } from "~/lib/guidelines/automatic-selection";
import {
  NCCN_GUIDELINE_IDS,
  resolveCanonicalNccnGuidelineId,
} from "~/lib/guidelines/nccn-ids";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";

type Database = DrizzleD1Database<typeof schema>;
export async function readCaseRecommendationJob(
  db: Database,
  itemId: string,
): Promise<{ mode: "legacy" } | { mode: "pinned"; jobId: string | null }> {
  const matches = await db.all<{
    plan: string | null;
    edge: string | null;
    owner: string | null;
  }>(sql`
    SELECT r.planning_command AS plan, e.id AS edge,
      CASE WHEN j.status = 'completed' AND j.legacy_table = 'guideline_jobs'
        AND j.patient_id = r.patient_id THEN j.legacy_job_id END AS owner
    FROM case_refresh_items i JOIN case_refreshes r ON r.id = i.refresh_id
    LEFT JOIN case_refresh_dependencies e ON e.item_id = i.id AND e.refresh_id = r.id
    LEFT JOIN case_refresh_items p ON p.id = e.prerequisite_item_id AND p.refresh_id = r.id
      AND p.work_type = 'guideline_recommendation' AND p.status = 'completed'
    LEFT JOIN llm_jobs j ON j.id = p.canonical_job_id AND j.refresh_item_id = p.id
      AND j.release_set_id = r.release_set_id
    WHERE i.id = ${itemId}
    LIMIT 2
  `);
  const match = matches.length === 1 ? matches[0] : null;
  return match && !match.plan && !match.edge
    ? { mode: "legacy" }
    : { mode: "pinned", jobId: match?.owner ?? null };
}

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
  prerequisite?: Awaited<ReturnType<typeof readCaseRecommendationJob>>,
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
  if (prerequisite?.mode === "pinned" && !prerequisite.jobId)
    return { guidelineId: null, state: "unavailable" };
  const jobs = await db.query.guidelineJobs.findMany({
    where: and(
      prerequisite?.mode === "pinned" && prerequisite.jobId
        ? eq(guidelineJobs.id, prerequisite.jobId)
        : undefined,
      eq(guidelineJobs.patientId, patientId),
      eq(guidelineJobs.type, "recommendation"),
      eq(guidelineJobs.contextHash, hash),
      eq(guidelineJobs.language, language),
    ),
    orderBy: [desc(guidelineJobs.createdAt), desc(guidelineJobs.id)],
    limit: prerequisite?.mode === "legacy" ? 2 : 1,
  });
  const job = jobs.length === 1 ? jobs[0] : undefined;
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
