import type { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq, inArray } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { documentInsights, documents } from "~/lib/database/schema";
import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import { classifyMolecularTumorBoardSource } from "~/lib/services/molecular-tumor-board-source-classifier";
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
    ...new Set(
      [
        sourceDocuments.pathologyDocumentId,
        sourceDocuments.genomicsDocumentId,
      ].filter(Boolean),
    ),
  ];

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
    expectedRole: "pathology" | "genomics",
  ): Promise<TumorBoardSourceDocument | null> => {
    const doc = docsById.get(documentId);
    if (!doc) return null;
    const insight = insights.get(documentId);
    if (!insight) return null;
    const text = await readInsightTextArtifacts({ r2, insight });
    const extractedText = text.markdown ?? text.extractedText ?? null;
    if (!extractedText) return null;
    const classification = classifyMolecularTumorBoardSource({
      title: doc.title,
      documentType: doc.documentType,
      extractedText,
    });
    if (!classification[expectedRole]) return null;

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
    pathologyReport: await resolveDoc(
      sourceDocuments.pathologyDocumentId,
      "pathology",
    ),
    genomicsReport: await resolveDoc(
      sourceDocuments.genomicsDocumentId,
      "genomics",
    ),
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
        const candidates = await db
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
          );
        const row = candidates.find(hasInsightTextReference);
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

function hasInsightTextReference(insight: {
  extractedText: string | null;
  markdown: string | null;
  extractedTextStorageKey: string | null;
  markdownStorageKey: string | null;
}): boolean {
  return Boolean(
    insight.markdown?.trim() ||
      insight.extractedText?.trim() ||
      insight.markdownStorageKey ||
      insight.extractedTextStorageKey,
  );
}

/** Reads the immutable source artifact created before task dispatch. */
export async function loadPinnedTumorBoardSources(
  r2: Pick<R2Bucket, "get">,
  patientId: string,
  payload: MolecularTumorBoardPayload,
  inputHash: string | null,
): Promise<TumorBoardSources> {
  const ref = payload.sourcePackage;
  if (
    !ref ||
    ref.inputHash !== inputHash ||
    !ref.key.startsWith(`molecular-tumor-board/sources/${patientId}/`)
  )
    throw new Error("MTB_SOURCE_UNAVAILABLE");
  const object = await r2.get(ref.key);
  if (!object) throw new Error("MTB_SOURCE_UNAVAILABLE");
  const text = await object.text();
  if ((await sha256Hex(text)) !== ref.digest)
    throw new Error("MTB_SOURCE_DIGEST_MISMATCH");
  const value = JSON.parse(text) as TumorBoardSources & {
    patientId: string;
    inputHash: string;
  };
  if (value.patientId !== patientId || value.inputHash !== inputHash)
    throw new Error("MTB_SOURCE_DIGEST_MISMATCH");
  for (const [source, id] of [
    [value.pathologyReport, payload.sourceDocuments.pathologyDocumentId],
    [value.genomicsReport, payload.sourceDocuments.genomicsDocumentId],
  ] as const) {
    if (!source || source.documentId !== id || !source.extractedText?.trim())
      throw new Error("MTB_SOURCE_UNAVAILABLE");
    if (!source.documentInsightId || !source.sourceJobId)
      throw new Error("MTB_SOURCE_UNAVAILABLE");
  }
  return value;
}
