import { and, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { z } from "zod";
import type * as schema from "~/lib/database/schema";
import {
  analysisLineage,
  llmJobs,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { createLogger } from "~/lib/observability/logger";

type WorkerDb = DrizzleD1Database<typeof schema>;
export type AnalysisLineageType =
  (typeof schema.ANALYSIS_LINEAGE_TYPES)[number];
const id = z.string().trim().min(1);
const source = z.object({
  documentId: id,
  documentInsightId: id,
  sourceJobId: id,
});
const pinSchema = z.object({
  patientId: id,
  contextHash: id,
  sources: z.array(source).refine((sources) => {
    // Different jobs for one insight cannot both identify its execution.
    const references = new Map<string, string>();
    for (const row of sources) {
      const identity = JSON.stringify([row.documentId, row.sourceJobId]);
      const prior = references.get(row.documentInsightId);
      if (prior !== undefined && prior !== identity) return false;
      references.set(row.documentInsightId, identity);
    }

    return true;
  }, "Conflicting insight source identity"),
});
export type LineagePin = z.infer<typeof pinSchema>;
export type AnalysisLineageSourceInsight = z.infer<typeof source>;
const logger = createLogger("analysis-lineage");

export function snapshotPin(
  patientId: string,
  inputHash: string,
  metadata: string | null,
) {
  const pin = pinSchema.safeParse({
    patientId,
    contextHash: inputHash,
    sources: parsePatientSnapshotMetadata(metadata)?.sourceInsights,
  });
  return pin.success ? pin.data : null;
}

export function requireSnapshotLineage(
  patientId: string,
  snapshot: { inputHash: string; metadata: string | null },
) {
  const pin = snapshotPin(patientId, snapshot.inputHash, snapshot.metadata);
  if (!pin) throw new Error("analysis_source_manifest_required");
  return pin;
}

export function assertCanonicalLineagePayload(
  worker: string,
  jobType: string,
  patientId: string,
  payload: unknown,
) {
  if (
    !(
      (worker === "guideline" && jobType === "analysis") ||
      worker === "second-opinion" ||
      worker === "deep-search" ||
      (worker === "trial-matcher" && jobType === "trial-matching")
    )
  )
    return;
  const record =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};
  const pin = pinSchema.safeParse(record.analysisLineage);
  if (
    !pin.success ||
    pin.data.patientId !== patientId ||
    (typeof record.contextHash === "string" &&
      pin.data.contextHash !== record.contextHash)
  )
    throw new Error("analysis_source_manifest_required");
}

export async function recordExecutionAnalysisLineage(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  analysisType: AnalysisLineageType;
  analysisRunId: string;
  executionId?: string;
  completedRedelivery?: boolean;
}) {
  const row = input.executionId
    ? await input.db.query.llmJobs.findFirst({
        columns: { payload: true },
        where: and(
          eq(llmJobs.id, input.executionId),
          eq(llmJobs.patientId, input.patientId),
        ),
      })
    : undefined;
  let pin: LineagePin | null = null;
  let hasPin = false;
  if (row?.payload) {
    try {
      const stored = JSON.parse(row.payload)?.analysisLineage;
      if (stored !== undefined) {
        hasPin = true;
        const parsed = pinSchema.safeParse(stored);
        if (parsed.success) pin = parsed.data;
      }
    } catch {
      hasPin = true;
    }
  }
  if (!hasPin && !input.completedRedelivery) {
    const snapshot = await input.db.query.patientContextSnapshots.findFirst({
      columns: { metadata: true },
      where: and(
        eq(patientContextSnapshots.patientId, input.patientId),
        eq(patientContextSnapshots.inputHash, input.contextHash),
        eq(patientContextSnapshots.snapshotLevel, "patient"),
      ),
    });
    if (snapshot)
      pin = snapshotPin(input.patientId, input.contextHash, snapshot.metadata);
  }
  if (
    !pin ||
    pin.patientId !== input.patientId ||
    pin.contextHash !== input.contextHash
  ) {
    logger.warn("Analysis source manifest unavailable", {
      analysisType: input.analysisType,
    });
    return { status: "unknown" as const, inserted: 0 };
  }
  const result = await recordAnalysisLineageForInsights({
    ...input,
    insights: pin.sources,
  });
  return { status: "exact" as const, ...result };
}

export async function recordAnalysisLineageForInsights(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  analysisType: AnalysisLineageType;
  analysisRunId: string;
  insights: AnalysisLineageSourceInsight[];
}) {
  const insights = uniqueSourceInsights(input.insights);
  if (insights.length === 0) return { inserted: 0 };

  const now = new Date();
  let inserted = 0;

  for (const insight of insights) {
    const result = await input.db
      .insert(analysisLineage)
      .values({
        id: crypto.randomUUID(),
        patientId: input.patientId,
        analysisType: input.analysisType,
        analysisRunId: input.analysisRunId,
        contextHash: input.contextHash,
        documentId: insight.documentId,
        documentInsightId: insight.documentInsightId,
        sourceJobId: insight.sourceJobId,
        createdAt: now,
      })
      .onConflictDoNothing()
      .run();

    inserted += result.meta.changes;
  }

  return { inserted };
}

function uniqueSourceInsights(
  insights: AnalysisLineageSourceInsight[],
): AnalysisLineageSourceInsight[] {
  const seen = new Set<string>();
  const unique: AnalysisLineageSourceInsight[] = [];

  for (const insight of insights) {
    const documentId = insight.documentId.trim();
    const documentInsightId = insight.documentInsightId.trim();
    const sourceJobId = insight.sourceJobId.trim();
    if (!documentId || !documentInsightId || !sourceJobId) continue;
    if (seen.has(documentInsightId)) continue;
    seen.add(documentInsightId);
    unique.push({ documentId, documentInsightId, sourceJobId });
  }

  return unique;
}
