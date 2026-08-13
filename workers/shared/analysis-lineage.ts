import { and, desc, eq, inArray } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";

import {
  analysisLineage,
  documentInsights,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";

type WorkerDb = DrizzleD1Database<typeof schema>;

export type AnalysisLineageType =
  (typeof schema.ANALYSIS_LINEAGE_TYPES)[number];

export type AnalysisLineageSourceInsight = {
  documentId: string;
  documentInsightId: string;
  sourceJobId: string;
};

type LatestInsight = AnalysisLineageSourceInsight & {
  updatedAt: Date;
};

export function parseSnapshotDocumentIds(
  legacyDocumentIds: string | null | undefined,
  metadata?: unknown,
): string[] {
  const structuredDocumentIds = resolveMetadataDocumentIds(metadata);
  if (structuredDocumentIds && structuredDocumentIds.length > 0) {
    return uniqueNonEmptyStrings(structuredDocumentIds);
  }

  if (!legacyDocumentIds) return [];

  try {
    const parsed = JSON.parse(legacyDocumentIds) as unknown;
    if (Array.isArray(parsed)) {
      return uniqueNonEmptyStrings(parsed);
    }
  } catch {
    // Legacy snapshots may be comma-separated text.
  }

  return uniqueNonEmptyStrings(legacyDocumentIds.split(","));
}

export async function resolveLatestInsightIdsForContext(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
}): Promise<LatestInsight[]> {
  const [snapshot] = await input.db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, input.patientId),
        eq(patientContextSnapshots.inputHash, input.contextHash),
      ),
    )
    .limit(1);

  if (!snapshot) return [];

  const snapshotMetadata = parsePatientSnapshotMetadata(snapshot.metadata);
  if (snapshotMetadata?.sourceInsights?.length) {
    return snapshotMetadata.sourceInsights.map((insight) => ({
      ...insight,
      updatedAt: snapshot.generatedAt,
    }));
  }

  const documentIds = parseSnapshotDocumentIds(
    snapshot.documentIds,
    snapshot.metadata,
  );
  if (documentIds.length === 0) return [];

  const rows = await input.db
    .select({
      documentId: documentInsights.documentId,
      documentInsightId: documentInsights.jobId,
      sourceJobId: documentInsights.jobId,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(
      and(
        eq(documentInsights.patientId, input.patientId),
        inArray(documentInsights.documentId, documentIds),
      ),
    )
    .orderBy(
      desc(documentInsights.updatedAt),
      desc(documentInsights.createdAt),
      desc(documentInsights.jobId),
    );

  const latestByDocument = new Map<string, LatestInsight>();
  for (const row of rows) {
    if (!latestByDocument.has(row.documentId)) {
      latestByDocument.set(row.documentId, row);
    }
  }

  return documentIds.flatMap((documentId) => {
    const insight = latestByDocument.get(documentId);
    return insight ? [insight] : [];
  });
}

export async function resolveLatestInsightIdsForDocuments(input: {
  db: WorkerDb;
  patientId: string;
  documentIds: string[];
}): Promise<LatestInsight[]> {
  const documentIds = uniqueNonEmptyStrings(input.documentIds);
  if (documentIds.length === 0) return [];

  const rows = await input.db
    .select({
      documentId: documentInsights.documentId,
      documentInsightId: documentInsights.jobId,
      sourceJobId: documentInsights.jobId,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(
      and(
        eq(documentInsights.patientId, input.patientId),
        inArray(documentInsights.documentId, documentIds),
      ),
    )
    .orderBy(
      desc(documentInsights.updatedAt),
      desc(documentInsights.createdAt),
      desc(documentInsights.jobId),
    );

  const latestByDocument = new Map<string, LatestInsight>();
  for (const row of rows) {
    if (!latestByDocument.has(row.documentId)) {
      latestByDocument.set(row.documentId, row);
    }
  }

  return documentIds.flatMap((documentId) => {
    const insight = latestByDocument.get(documentId);
    return insight ? [insight] : [];
  });
}

export async function recordAnalysisLineage(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  analysisType: AnalysisLineageType;
  analysisRunId: string;
}) {
  const insights = await resolveLatestInsightIdsForContext(input);
  return insertAnalysisLineageRows({ ...input, insights });
}

export async function recordAnalysisLineageForDocuments(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  analysisType: AnalysisLineageType;
  analysisRunId: string;
  documentIds: string[];
}) {
  const insights = await resolveLatestInsightIdsForDocuments(input);
  return insertAnalysisLineageRows({ ...input, insights });
}

export async function recordAnalysisLineageForInsights(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  analysisType: AnalysisLineageType;
  analysisRunId: string;
  insights: AnalysisLineageSourceInsight[];
}) {
  return insertAnalysisLineageRows(input);
}

async function insertAnalysisLineageRows(input: {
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

function uniqueNonEmptyStrings(values: unknown[]): string[] {
  return [
    ...new Set(
      values
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ];
}

function resolveMetadataDocumentIds(metadata: unknown): unknown[] | null {
  if (!metadata) return null;

  if (typeof metadata === "string") {
    return parsePatientSnapshotMetadata(metadata)?.documentIds ?? null;
  }

  if (
    typeof metadata === "object" &&
    Array.isArray((metadata as { documentIds?: unknown }).documentIds)
  ) {
    return (metadata as { documentIds: unknown[] }).documentIds;
  }

  return null;
}
