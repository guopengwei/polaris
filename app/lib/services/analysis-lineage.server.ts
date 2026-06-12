import { eq, inArray } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { analysisLineage } from "~/lib/database/schema";

const impactedAnalysisSelection = {
  patientId: analysisLineage.patientId,
  contextHash: analysisLineage.contextHash,
  analysisType: analysisLineage.analysisType,
  analysisRunId: analysisLineage.analysisRunId,
  documentId: analysisLineage.documentId,
  documentInsightId: analysisLineage.documentInsightId,
};

export type ImpactedAnalysisRun = {
  patientId: string;
  contextHash: string;
  analysisType: typeof analysisLineage.$inferSelect.analysisType;
  analysisRunId: string;
  documentId: string;
  documentInsightId: string;
};

export type ImpactedAnalysisRunSummary = {
  patientId: string;
  contextHash: string;
  analysisType: ImpactedAnalysisRun["analysisType"];
  analysisRunId: string;
  documentIds: string[];
  documentInsightIds: string[];
};

const D1_IN_FILTER_CHUNK_SIZE = 90;

export async function listAnalysisRunsImpactedByInsights(
  documentInsightIds: string[],
): Promise<ImpactedAnalysisRun[]> {
  const uniqueInsightIds = [...new Set(documentInsightIds.filter(Boolean))];
  if (uniqueInsightIds.length === 0) return [];

  const rows: ImpactedAnalysisRun[] = [];
  for (
    let index = 0;
    index < uniqueInsightIds.length;
    index += D1_IN_FILTER_CHUNK_SIZE
  ) {
    const chunk = uniqueInsightIds.slice(
      index,
      index + D1_IN_FILTER_CHUNK_SIZE,
    );
    rows.push(
      ...(await db
        .select(impactedAnalysisSelection)
        .from(analysisLineage)
        .where(inArray(analysisLineage.documentInsightId, chunk))),
    );
  }

  return rows;
}

export async function listAnalysisRunsImpactedByDocument(
  documentId: string,
): Promise<ImpactedAnalysisRun[]> {
  return db
    .select(impactedAnalysisSelection)
    .from(analysisLineage)
    .where(eq(analysisLineage.documentId, documentId));
}

export function summarizeImpactedAnalysisRuns(
  rows: readonly ImpactedAnalysisRun[],
): ImpactedAnalysisRunSummary[] {
  const grouped = new Map<
    string,
    ImpactedAnalysisRunSummary & {
      documentIdSet: Set<string>;
      documentInsightIdSet: Set<string>;
    }
  >();

  for (const row of rows) {
    const key = [
      row.patientId,
      row.contextHash,
      row.analysisType,
      row.analysisRunId,
    ].join("\u001f");
    const existing = grouped.get(key);
    if (existing) {
      if (!existing.documentIdSet.has(row.documentId)) {
        existing.documentIds.push(row.documentId);
        existing.documentIdSet.add(row.documentId);
      }
      if (!existing.documentInsightIdSet.has(row.documentInsightId)) {
        existing.documentInsightIds.push(row.documentInsightId);
        existing.documentInsightIdSet.add(row.documentInsightId);
      }
      continue;
    }

    grouped.set(key, {
      patientId: row.patientId,
      contextHash: row.contextHash,
      analysisType: row.analysisType,
      analysisRunId: row.analysisRunId,
      documentIds: [row.documentId],
      documentInsightIds: [row.documentInsightId],
      documentIdSet: new Set([row.documentId]),
      documentInsightIdSet: new Set([row.documentInsightId]),
    });
  }

  return [...grouped.values()].map(
    ({ documentIdSet, documentInsightIdSet, ...summary }) => summary,
  );
}
