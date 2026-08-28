import { getWorkerDb } from "@workers/shared/database";
import type { SnapshotRecord } from "@workers/shared/patient-snapshot";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import { and, desc, eq, inArray } from "drizzle-orm";
import { guidelineJobs } from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { resolveCanonicalNccnGuidelineId } from "~/lib/guidelines/nccn-data.server";
import type { GuidelineJobRow } from "./persistence";
import type { GuidelineRouteContext } from "./shared";
import { DEFAULT_RECOMMENDATION_LIMIT } from "./utils";

export const RECOMMENDATION_CONTRACT_VERSION = 2 as const;

export function recommendationContext(snapshot: SnapshotRecord) {
  const metadata = parsePatientSnapshotMetadata(snapshot.metadata);
  const condition = metadata?.condition;
  if (
    metadata?.schemaVersion !== 3 ||
    condition?.resolverVersion !== 3 ||
    !condition.conditionFingerprint
  ) {
    return null;
  }
  const canonicalGuidelineId =
    condition.canonicalGuidelineId ??
    resolveCanonicalNccnGuidelineId(condition.label) ??
    undefined;
  return {
    condition: {
      label: condition.label,
      ...(canonicalGuidelineId ? { canonicalGuidelineId } : {}),
      selectionRule: condition.selectionRule,
      resolverVersion: condition.resolverVersion,
      sourceDocumentIds: condition.sourceDocumentIds ?? [],
      sourceJobIds: condition.sourceJobIds ?? [],
    },
    conditionFingerprint: condition.conditionFingerprint,
    conditionCandidates: metadata.conditionCandidates ?? [],
  };
}

function matchesContract(
  record: GuidelineJobRow,
  limit: number,
  conditionFingerprint: string,
) {
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(record.payload ?? "{}") as Record<string, unknown>;
  } catch {
    return false;
  }
  const jobLimit = Math.max(
    1,
    Math.min(
      typeof payload.limit === "number"
        ? payload.limit
        : DEFAULT_RECOMMENDATION_LIMIT,
      DEFAULT_RECOMMENDATION_LIMIT,
    ),
  );
  return (
    jobLimit === Math.max(1, Math.min(limit, DEFAULT_RECOMMENDATION_LIMIT)) &&
    payload.recommendationContractVersion === RECOMMENDATION_CONTRACT_VERSION &&
    payload.conditionFingerprint === conditionFingerprint
  );
}

export async function loadLatestRecommendationJob(
  context: GuidelineRouteContext,
  patientId: string,
  contextHash: string,
  limit: number,
  language: string | undefined,
  conditionFingerprint: string,
): Promise<(GuidelineJobRow & { result: unknown | null }) | null> {
  const records = await getWorkerDb(context.env)
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.contextHash, contextHash),
        eq(guidelineJobs.type, "recommendation"),
        eq(guidelineJobs.language, normalizeQueueLanguage(language)),
        eq(guidelineJobs.status, "completed"),
      ),
    )
    .orderBy(desc(guidelineJobs.completedAt))
    .limit(10);
  const job = records.find((record) =>
    matchesContract(record, limit, conditionFingerprint),
  );
  if (!job) return null;
  let result: unknown | null = null;
  try {
    result = job.result ? JSON.parse(job.result) : null;
  } catch {
    result = null;
  }
  return { ...job, result } as GuidelineJobRow & { result: unknown | null };
}

export async function loadLatestInFlightRecommendationJob(
  context: GuidelineRouteContext,
  patientId: string,
  contextHash: string,
  limit: number,
  language: string | undefined,
  conditionFingerprint: string,
): Promise<GuidelineJobRow | null> {
  const records = await getWorkerDb(context.env)
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.contextHash, contextHash),
        eq(guidelineJobs.type, "recommendation"),
        eq(guidelineJobs.language, normalizeQueueLanguage(language)),
        inArray(guidelineJobs.status, ["queued", "processing"]),
      ),
    )
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(10);
  return (
    records.find(
      (record) =>
        matchesContract(record, limit, conditionFingerprint) &&
        Date.now() - record.queuedAt.getTime() <= 2 * 60 * 1000,
    ) ?? null
  );
}
