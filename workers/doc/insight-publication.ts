import { type Env, getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import type { DocumentQueueMessage } from "@workers/shared/queues";
import { eq, sql } from "drizzle-orm";
import { fenceDatabaseWrites } from "~/lib/database/fenced-writes";
import { documentInsights } from "~/lib/database/schema";
import type { ChunkManifestEntry } from "~/lib/documents/chunking";
import type { GeminiIngestStrategy } from "~/lib/documents/ingest-strategy";
import {
  deleteInsightTextArtifacts,
  writeInsightTextArtifacts,
} from "~/lib/documents/insight-artifacts";
import {
  createManualReviewMetadata,
  type ManualReviewReason,
} from "~/lib/documents/manual-review";
import {
  serializeExtractionMetadata,
  serializeInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import type { StructuredExtractionResult } from "~/lib/documents/structured-extraction";
import { type DocumentAttempt, documentAttemptFence } from "./attempt";

export type DocumentIngestionResult = {
  summary: string;
  /** Source-order text for structured extraction; never a narrative summary. */
  structuredSourceText?: string | null;
  extractedText: string | null;
  markdown: string | null;
  chunkManifest: ChunkManifestEntry[];
  tokenCount: number;
  extractionMethod: GeminiIngestStrategy | null;
  extractionMetadata: Record<string, unknown> | null;
  needsManualReview: boolean;
  documentType?: string | null;
  documentTypeSource?: string | null;
  documentTypeModel?: string | null;
  manualReviewReason?: ManualReviewReason | null;
  manualReviewDetail?: string | null;
  errorMessage?: string;
};

/** Only the current claim can publish pointers. Prior artifact bytes are retained. */
export async function publishDocumentInsight(
  env: Env,
  owner: DocumentAttempt,
  content: Omit<
    typeof documentInsights.$inferInsert,
    "jobId" | "documentId" | "patientId" | "createdAt" | "updatedAt"
  >,
): Promise<boolean> {
  const db = fenceDatabaseWrites(
    getWorkerDb(env),
    sql`${documentAttemptFence(owner)} AND EXISTS (SELECT 1 FROM document_processing_jobs owner WHERE owner.id = ${owner.jobId} AND owner.status = 'processing')`,
  );
  const now = new Date();
  const r2 = getR2Binding(env);
  const artifactReferences = await writeInsightTextArtifacts({
    r2,
    patientId: owner.patientId,
    documentId: owner.documentId,
    jobId: owner.jobId,
    revisionId: `attempt-${owner.expectedAttempt}-${crypto.randomUUID()}`,
    markdown: content.markdown,
    extractedText: content.extractedText,
  });
  const insight = {
    ...content,
    reviewedAt: null,
    reviewedBy: null,
    jobId: owner.jobId,
    documentId: owner.documentId,
    patientId: owner.patientId,
    markdown: null,
    extractedText: null,
    ...artifactReferences,
    artifactMetadata: JSON.stringify({
      schemaVersion: 1,
      storage: "r2",
      attempt: owner.expectedAttempt,
      writtenAt: now.toISOString(),
      publicationId: crypto.randomUUID(),
    }),
    createdAt: now,
    updatedAt: now,
  };
  // The SELECT fence protects initial inserts and upsert conflicts in one SQL
  // statement. On an ambiguous database error keep the new bytes: the pointer
  // may have committed. Retention/garbage collection is a separate workflow.
  const rows = await db
    .insert(documentInsights)
    .values(insight)
    .onConflictDoUpdate({
      target: [documentInsights.jobId],
      set: { ...insight, createdAt: undefined },
    })
    .returning({ jobId: documentInsights.jobId })
    .catch(async (error: unknown) => {
      const current = await db.query.documentInsights.findFirst({
        where: eq(documentInsights.jobId, owner.jobId),
        columns: {
          artifactMetadata: true,
          markdownStorageKey: true,
          extractedTextStorageKey: true,
        },
      });
      if (
        current?.artifactMetadata === insight.artifactMetadata &&
        current.markdownStorageKey === artifactReferences.markdownStorageKey &&
        current.extractedTextStorageKey ===
          artifactReferences.extractedTextStorageKey
      )
        return [{ jobId: owner.jobId }];
      throw error;
    });
  if (!rows.length) {
    await deleteInsightTextArtifacts({
      r2,
      references: artifactReferences,
    }).catch(() => undefined);
    return false;
  }
  return true;
}

export async function upsertDocumentInsight(
  env: Env,
  message: DocumentQueueMessage,
  owner: DocumentAttempt,
  ingestion: DocumentIngestionResult,
  structured?: StructuredExtractionResult | null,
): Promise<boolean> {
  const insightMetadata: Record<string, unknown> = {
    checksum: message.checksum,
    storageKey: message.storageKey,
    priority: message.priority,
    chunkCount: ingestion.chunkManifest.length,
    chunkManifest: ingestion.chunkManifest,
    contentType: message.contentType,
    textual: Boolean(ingestion.markdown),
    ingestStrategy: message.ingestStrategy,
    needsManualReview: ingestion.needsManualReview,
    ...(ingestion.needsManualReview && ingestion.manualReviewReason
      ? createManualReviewMetadata(
          ingestion.manualReviewReason,
          ingestion.manualReviewDetail ?? ingestion.errorMessage,
        )
      : {}),
  };
  if (ingestion.documentType) {
    insightMetadata.documentType = {
      value: ingestion.documentType,
      source: ingestion.documentTypeSource ?? "inferred",
      model: ingestion.documentTypeModel ?? null,
    };
  }
  if (structured) {
    insightMetadata.structuredExtraction = {
      diagnoses: structured.entities.diagnoses.length,
      treatments: structured.entities.treatments.length,
      medications: structured.entities.medications.length,
      biomarkers: structured.biomarkers.length,
      timelineEvents: structured.timelineEvents.length,
    };
    if (structured.clinicalImplications) {
      insightMetadata.clinicalImplications =
        structured.clinicalImplications.slice(0, 10_000);
    }
  }

  return publishDocumentInsight(env, owner, {
    summary: ingestion.summary,
    clinicalImplications:
      structured?.clinicalImplications?.trim()?.slice(0, 10_000) ?? null,
    highlights: null,
    extractedText: ingestion.extractedText,
    markdown: ingestion.markdown,
    extractionMethod: ingestion.extractionMethod,
    extractionMetadata: ingestion.extractionMetadata
      ? serializeExtractionMetadata(ingestion.extractionMetadata)
      : null,
    insightMetadata: serializeInsightMetadata(insightMetadata),
    tokenCount: ingestion.tokenCount,
  });
}
