import type { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq, inArray } from "drizzle-orm";
import type { PhiAnonymizer } from "~/lib/anonymization/phi-anonymization";
import { documentInsights, documents } from "~/lib/database/schema";
import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import type {
  MolecularTumorBoardPayload,
  TumorBoardSourceDocument,
  TumorBoardSources,
} from "./types";
import { toIsoString } from "./utils";

export async function getTumorBoardSourcesById(
  db: ReturnType<typeof getWorkerDb>,
  r2: Pick<R2Bucket, "get">,
  patientId: string,
  sourceDocuments: MolecularTumorBoardPayload["sourceDocuments"],
): Promise<TumorBoardSources> {
  const documentIds = [
    sourceDocuments.pathologyDocumentId,
    sourceDocuments.genomicsDocumentId,
  ].filter(Boolean);

  if (documentIds.length === 0) {
    return { pathologyReport: null, genomicsReport: null };
  }

  const candidateDocs = await db.query.documents.findMany({
    where: and(
      eq(documents.patientId, patientId),
      eq(documents.status, "ready"),
      inArray(documents.id, documentIds),
    ),
    limit: documentIds.length,
  });

  if (candidateDocs.length === 0) {
    return { pathologyReport: null, genomicsReport: null };
  }

  const insights = await loadLatestDocumentInsights(db, patientId, documentIds);
  const docsById = new Map(candidateDocs.map((doc) => [doc.id, doc]));
  const resolveDoc = async (
    documentId: string,
  ): Promise<TumorBoardSourceDocument | null> => {
    const doc = docsById.get(documentId);
    if (!doc) return null;
    const insight = insights.get(documentId);
    if (!insight) return null;
    const text = await readInsightTextArtifacts({ r2, insight });
    const extractedText = text.markdown ?? text.extractedText ?? null;
    if (!extractedText) return null;

    return {
      documentId: doc.id,
      documentInsightId: insight.documentInsightId,
      sourceJobId: insight.sourceJobId,
      title: doc.title,
      documentType: doc.documentType,
      uploadedAt: toIsoString(doc.uploadedAt),
      updatedAt: toIsoString(insight?.updatedAt) ?? toIsoString(doc.updatedAt),
      extractedText,
    };
  };

  return {
    pathologyReport: await resolveDoc(sourceDocuments.pathologyDocumentId),
    genomicsReport: await resolveDoc(sourceDocuments.genomicsDocumentId),
  };
}

async function loadLatestDocumentInsights(
  db: ReturnType<typeof getWorkerDb>,
  patientId: string,
  documentIds: readonly string[],
): Promise<
  Map<
    string,
    {
      documentInsightId: string;
      sourceJobId: string;
      extractedText: string | null;
      markdown: string | null;
      extractedTextStorageKey: string | null;
      markdownStorageKey: string | null;
      updatedAt: number | Date | string | null;
    }
  >
> {
  if (documentIds.length === 0) return new Map();
  const rows = (
    await Promise.all(
      documentIds.map(async (documentId) => {
        const [row] = await db
          .select({
            documentId: documentInsights.documentId,
            documentInsightId: documentInsights.jobId,
            sourceJobId: documentInsights.jobId,
            extractedText: documentInsights.extractedText,
            markdown: documentInsights.markdown,
            extractedTextStorageKey: documentInsights.extractedTextStorageKey,
            markdownStorageKey: documentInsights.markdownStorageKey,
            updatedAt: documentInsights.updatedAt,
          })
          .from(documentInsights)
          .where(
            and(
              eq(documentInsights.patientId, patientId),
              eq(documentInsights.documentId, documentId),
            ),
          )
          .orderBy(
            desc(documentInsights.updatedAt),
            desc(documentInsights.createdAt),
            desc(documentInsights.jobId),
          )
          .limit(1);
        return row ?? null;
      }),
    )
  ).filter((row): row is NonNullable<typeof row> => row !== null);

  return new Map(
    rows.map((row) => [
      row.documentId,
      {
        documentInsightId: row.documentInsightId,
        sourceJobId: row.sourceJobId,
        extractedText: row.extractedText,
        markdown: row.markdown,
        extractedTextStorageKey: row.extractedTextStorageKey,
        markdownStorageKey: row.markdownStorageKey,
        updatedAt: row.updatedAt,
      },
    ]),
  );
}

export function anonymizeTumorBoardDocument(
  document: TumorBoardSourceDocument,
  anonymizer: PhiAnonymizer,
): TumorBoardSourceDocument {
  const anonymizeField = (value: string | null) =>
    value ? anonymizer.anonymize(value, { removeAllDates: true }) : value;

  return {
    ...document,
    title: anonymizeField(document.title),
    documentType: anonymizeField(document.documentType),
    uploadedAt: null,
    updatedAt: null,
    extractedText: anonymizer.anonymize(document.extractedText, {
      removeAllDates: true,
    }),
  };
}
