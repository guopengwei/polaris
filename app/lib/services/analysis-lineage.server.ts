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

type ImpactedAnalysisRun = {
  patientId: string;
  contextHash: string;
  analysisType: typeof analysisLineage.$inferSelect.analysisType;
  analysisRunId: string;
  documentId: string;
  documentInsightId: string;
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
