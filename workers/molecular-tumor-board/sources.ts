import type { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq, inArray } from "drizzle-orm";
import type { PhiAnonymizer } from "~/lib/anonymization/phi-anonymization";
import { documentInsights, documents } from "~/lib/database/schema";
import type {
  MolecularTumorBoardPayload,
  TumorBoardSourceDocument,
  TumorBoardSources,
} from "./types";
import { toIsoString } from "./utils";

export async function getTumorBoardSourcesById(
  db: ReturnType<typeof getWorkerDb>,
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

  const insights = await loadLatestDocumentInsights(db, documentIds);
  const docsById = new Map(candidateDocs.map((doc) => [doc.id, doc]));
  const resolveDoc = (documentId: string): TumorBoardSourceDocument | null => {
    const doc = docsById.get(documentId);
    if (!doc) return null;
    const insight = insights.get(documentId);
    const extractedText = insight?.markdown ?? insight?.extractedText ?? null;
    if (!extractedText) return null;

    return {
      documentId: doc.id,
      title: doc.title,
      documentType: doc.documentType,
      uploadedAt: toIsoString(doc.uploadedAt),
      updatedAt: toIsoString(insight?.updatedAt) ?? toIsoString(doc.updatedAt),
      extractedText,
    };
  };

  return {
    pathologyReport: resolveDoc(sourceDocuments.pathologyDocumentId),
    genomicsReport: resolveDoc(sourceDocuments.genomicsDocumentId),
  };
}

async function loadLatestDocumentInsights(
  db: ReturnType<typeof getWorkerDb>,
  documentIds: readonly string[],
): Promise<
  Map<
    string,
    {
      extractedText: string | null;
      markdown: string | null;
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
            extractedText: documentInsights.extractedText,
            markdown: documentInsights.markdown,
            updatedAt: documentInsights.updatedAt,
          })
          .from(documentInsights)
          .where(eq(documentInsights.documentId, documentId))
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
        extractedText: row.extractedText,
        markdown: row.markdown,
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
