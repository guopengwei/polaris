import { getR2Binding } from "@workers/shared/bindings";
import { and, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { documents } from "~/lib/database/schema";
import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import {
  getTumorBoardSources,
  loadLatestDocumentInsights,
  type TumorBoardSourceDocument,
  type TumorBoardSources,
  toIsoString,
} from "~/lib/services/molecular-tumor-board.server";

async function resolveTumorBoardSourceDocumentById(
  patientId: string,
  documentId: string,
): Promise<TumorBoardSourceDocument | null> {
  const [doc] = await db.query.documents.findMany({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
      eq(documents.status, "ready"),
    ),
    limit: 1,
  });
  if (!doc) return null;

  const insights = await loadLatestDocumentInsights([doc.id]);
  const insight = insights.get(doc.id);
  if (!insight) return null;

  const r2 = getR2Binding();
  const text = await readInsightTextArtifacts({ r2, insight });
  const extractedText = (text.markdown ?? text.extractedText ?? "").trim();
  if (!extractedText) return null;

  return {
    documentId: doc.id,
    documentInsightId: insight.documentInsightId,
    sourceJobId: insight.documentInsightId,
    title: doc.title,
    documentType: doc.documentType,
    uploadedAt: toIsoString(doc.uploadedAt),
    updatedAt: toIsoString(insight.updatedAt) ?? toIsoString(doc.updatedAt),
    extractedText,
  };
}

/**
 * Resolves the two source documents directly by id, skipping the
 * full candidate scan and classification pass in getTumorBoardSources.
 * Callers must have already established (e.g. via a prior
 * getTumorBoardSources call) that these ids are the correct pathology
 * and genomics documents for this patient.
 */
export async function getTumorBoardSourcesByIds(
  patientId: string,
  ids: { pathologyDocumentId: string; genomicsDocumentId: string },
): Promise<TumorBoardSources> {
  const [pathologyReport, genomicsReport] = await Promise.all([
    resolveTumorBoardSourceDocumentById(patientId, ids.pathologyDocumentId),
    resolveTumorBoardSourceDocumentById(patientId, ids.genomicsDocumentId),
  ]);

  return { pathologyReport, genomicsReport };
}

/**
 * Resolves the sources needed to start a task from a "start" form
 * submission. When the client already resolved source document ids
 * (from a prior getTumorBoardSources call in the loader), this avoids
 * re-scanning and re-classifying every ready document. Falls back to
 * the full scan when ids are missing or no longer resolve, so stale
 * or tampered form data can't break starting a report.
 */
export async function resolveTumorBoardStartSources(
  patientId: string,
  formData: FormData,
): Promise<TumorBoardSources> {
  const pathologyDocumentId = formData.get("pathologyDocumentId");
  const genomicsDocumentId = formData.get("genomicsDocumentId");

  if (
    typeof pathologyDocumentId === "string" &&
    pathologyDocumentId.trim().length > 0 &&
    typeof genomicsDocumentId === "string" &&
    genomicsDocumentId.trim().length > 0
  ) {
    const sources = await getTumorBoardSourcesByIds(patientId, {
      pathologyDocumentId: pathologyDocumentId.trim(),
      genomicsDocumentId: genomicsDocumentId.trim(),
    });
    if (sources.pathologyReport && sources.genomicsReport) {
      return sources;
    }
  }

  return getTumorBoardSources(patientId);
}
