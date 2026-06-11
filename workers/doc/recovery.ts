import { getR2Binding, type Env as WorkerEnv } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  type DocumentRecoveryQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { asc, eq, sql } from "drizzle-orm";
import {
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
} from "~/lib/database/schema";
import {
  type ChunkManifestEntry,
  createChunkManifest,
} from "~/lib/documents/chunking";
import { createManualReviewMetadata } from "~/lib/documents/manual-review";
import {
  extractStructuredInsights,
  type StructuredExtractionResult,
} from "~/lib/documents/structured-extraction";
import {
  persistStructuredData,
  StructuredPersistenceError,
} from "~/lib/services/document-structured-data.server";
import { recoverMultipageReportMarkdown } from "./recovery-gemini";
import { writeLatestDocumentStatus } from "./status";

export type DocumentWorkerEnv = WorkerEnv & {
  AI_QUEUE?: Queue;
};

type QueueLogger = {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
  child?(meta: Record<string, unknown>): QueueLogger;
};

type RecoveryIngestion = {
  summary: string;
  markdown: string;
  chunkManifest: ChunkManifestEntry[];
  tokenCount: number;
  extractionMetadata: Record<string, unknown>;
  documentType: string | null;
  warnings: string[];
};

export async function processDocumentRecoveryMessage(
  env: DocumentWorkerEnv,
  message: DocumentRecoveryQueueMessage,
  logger: QueueLogger,
  metrics: MetricsDispatcher,
): Promise<void> {
  const db = getWorkerDb(env);
  const now = new Date();
  const jobLogger =
    logger.child?.({
      jobId: message.jobId,
      batchId: message.batchId,
      documentId: message.recoveredDocumentId,
      traceId: message.traceId,
    }) ?? logger;

  jobLogger.info("Starting multipage document recovery", {
    pageCount: message.pageCount,
    priority: message.priority,
  });

  await db
    .update(documentProcessingJobs)
    .set({
      status: "processing",
      currentStage: "content_ingestion",
      startedAt: now,
      updatedAt: now,
      attempts: sql`${documentProcessingJobs.attempts} + 1`,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));

  await writeLatestDocumentStatus(db, {
    documentId: message.recoveredDocumentId,
    jobId: message.jobId,
    status: "processing",
    now,
  });

  await db
    .update(documentRecoveryBatches)
    .set({ status: "processing", startedAt: now, updatedAt: now })
    .where(eq(documentRecoveryBatches.id, message.batchId));

  const [job] = await db
    .select({ attempts: documentProcessingJobs.attempts })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.id, message.jobId))
    .limit(1);

  try {
    const [batch, document] = await Promise.all([
      db.query.documentRecoveryBatches.findFirst({
        where: eq(documentRecoveryBatches.id, message.batchId),
      }),
      db.query.documents.findFirst({
        where: eq(documents.id, message.recoveredDocumentId),
      }),
    ]);

    if (!batch) {
      throw new HttpError(404, "Recovery batch not found", {
        code: "recovery_batch_missing",
      });
    }
    if (!document) {
      throw new HttpError(404, "Recovered document not found", {
        code: "recovered_document_missing",
      });
    }

    const pageRows = await db
      .select()
      .from(documentRecoveryPages)
      .where(eq(documentRecoveryPages.batchId, message.batchId))
      .orderBy(asc(documentRecoveryPages.pageNumber));

    if (pageRows.length !== message.pageCount) {
      throw new HttpError(422, "Recovery page count mismatch", {
        code: "recovery_page_count_mismatch",
      });
    }

    const r2 = getR2Binding(env);
    const pages = await Promise.all(
      pageRows.map(async (page) => {
        const object = await r2.get(page.storageKey);
        if (!object) {
          throw new HttpError(404, "Recovery source page missing from R2", {
            code: "recovery_page_missing",
          });
        }
        return {
          pageNumber: page.pageNumber,
          mimeType: page.contentType,
          buffer: await object.arrayBuffer(),
        };
      }),
    );

    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new HttpError(503, "Gemini API key is not configured", {
        code: "gemini_api_key_missing",
        expose: false,
      });
    }

    const language = normalizeQueueLanguage(message.language);
    const recovered = await recoverMultipageReportMarkdown({
      apiKey,
      pages,
      title: document.title ?? null,
      language,
    });

    const ingestion = await buildRecoveryIngestion(
      message,
      recovered.markdown,
      {
        summary: recovered.summary,
        model: recovered.model,
        latencyMs: recovered.latencyMs,
        warnings: recovered.warnings,
        documentType: recovered.documentType,
      },
    );

    const structured = await extractStructuredInsights({
      apiKey,
      documentTitle: document.title ?? null,
      documentText: ingestion.markdown,
      language,
      fallbackDate: document.uploadedAt?.toISOString().slice(0, 10) ?? null,
    });

    await upsertRecoveredInsight(env, message, ingestion, structured);

    await db
      .update(documentProcessingJobs)
      .set({
        currentStage: "entity_persistence",
        updatedAt: new Date(),
      })
      .where(eq(documentProcessingJobs.id, message.jobId));

    try {
      await persistStructuredData({
        db,
        documentId: message.recoveredDocumentId,
        patientId: message.patientId,
        jobId: message.jobId,
        structured,
        logger: jobLogger,
      });
    } catch (error) {
      if (error instanceof StructuredPersistenceError) {
        throw new HttpError(error.status ?? 500, error.message, {
          code: error.code ?? "structured_data_persistence_failed",
          cause: error,
        });
      }
      throw error;
    }

    if (ingestion.documentType) {
      await db
        .update(documents)
        .set({
          documentType: ingestion.documentType,
          updatedAt: new Date(),
        })
        .where(eq(documents.id, message.recoveredDocumentId));
    }

    const completedAt = new Date();
    const needsManualReview = ingestion.warnings.length > 0;
    await writeLatestDocumentStatus(db, {
      documentId: message.recoveredDocumentId,
      jobId: message.jobId,
      status: needsManualReview ? "manual_review" : "ready",
      now: completedAt,
    });

    await db
      .update(documentProcessingJobs)
      .set({
        status: needsManualReview ? "needs_manual_review" : "completed",
        currentStage: "completed",
        attempts: job?.attempts ?? 1,
        lastError: needsManualReview ? ingestion.warnings.join("; ") : null,
        completedAt,
        updatedAt: completedAt,
      })
      .where(eq(documentProcessingJobs.id, message.jobId));

    await db
      .update(documentRecoveryBatches)
      .set({
        status: needsManualReview ? "needs_manual_review" : "completed",
        lastError: needsManualReview ? ingestion.warnings.join("; ") : null,
        recoveryMetadata: JSON.stringify({
          ...(batch.recoveryMetadata
            ? safeJsonObject(batch.recoveryMetadata)
            : {}),
          warnings: ingestion.warnings,
          model: ingestion.extractionMetadata.model,
          latencyMs: ingestion.extractionMetadata.latencyMs,
        }),
        completedAt,
        updatedAt: completedAt,
      })
      .where(eq(documentRecoveryBatches.id, message.batchId));

    await finalizeJobPayment(db, message.jobId, "document_ingestion", true);
    metrics.record("doc.recovery", {
      dims: {
        status: needsManualReview ? "manual_review" : "success",
        priority: message.priority,
      },
      values: {
        pageCount: message.pageCount,
        chunkCount: ingestion.chunkManifest.length,
      },
      traceId: message.traceId,
      requestId: message.jobId,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    await markRecoveryFailed(env, message, failure);
    metrics.record("doc.recovery", {
      dims: {
        status: "failed",
        priority: message.priority,
      },
      values: {
        pageCount: message.pageCount,
      },
      traceId: message.traceId,
      requestId: message.jobId,
      error: failure.message,
    });
    jobLogger.error("Multipage document recovery failed", {
      error: failure.message,
    });
    throw failure;
  }
}

async function buildRecoveryIngestion(
  message: DocumentRecoveryQueueMessage,
  markdown: string,
  metadata: {
    summary: string;
    model: string;
    latencyMs: number;
    warnings: string[];
    documentType: string | null;
  },
): Promise<RecoveryIngestion> {
  const normalizedMarkdown = markdown.replace(/\r\n/gu, "\n").trim();
  const chunkManifest = await createChunkManifest(
    message.recoveredDocumentId,
    normalizedMarkdown,
  );
  const tokenCount = chunkManifest.reduce(
    (total, chunk) => total + chunk.tokenEstimate,
    0,
  );

  return {
    summary: metadata.summary,
    markdown: normalizedMarkdown,
    chunkManifest,
    tokenCount,
    extractionMetadata: {
      batchId: message.batchId,
      pageCount: message.pageCount,
      warnings: metadata.warnings,
      model: metadata.model,
      latencyMs: metadata.latencyMs,
      ingestStrategy: "multipage_recovery",
    },
    documentType: metadata.documentType,
    warnings: metadata.warnings,
  };
}

async function upsertRecoveredInsight(
  env: DocumentWorkerEnv,
  message: DocumentRecoveryQueueMessage,
  ingestion: RecoveryIngestion,
  structured: StructuredExtractionResult,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  const insight = {
    jobId: message.jobId,
    documentId: message.recoveredDocumentId,
    patientId: message.patientId,
    summary: ingestion.summary,
    clinicalImplications:
      structured.clinicalImplications?.trim()?.slice(0, 10_000) ?? null,
    highlights: null,
    extractedText: ingestion.markdown,
    markdown: ingestion.markdown,
    extractionMethod: "gemini_image",
    extractionMetadata: JSON.stringify(ingestion.extractionMetadata),
    insightMetadata: JSON.stringify({
      batchId: message.batchId,
      pageCount: message.pageCount,
      needsManualReview: ingestion.warnings.length > 0,
      ...(ingestion.warnings.length > 0
        ? createManualReviewMetadata(
            "extraction_error",
            ingestion.warnings.join("; "),
          )
        : {}),
      warnings: ingestion.warnings,
      chunkCount: ingestion.chunkManifest.length,
      chunkManifest: ingestion.chunkManifest,
      structuredExtraction: {
        diagnoses: structured.entities.diagnoses.length,
        treatments: structured.entities.treatments.length,
        medications: structured.entities.medications.length,
        biomarkers: structured.biomarkers.length,
        timelineEvents: structured.timelineEvents.length,
      },
    }),
    tokenCount: ingestion.tokenCount,
    createdAt: now,
    updatedAt: now,
  };

  await db
    .insert(documentInsights)
    .values(insight)
    .onConflictDoUpdate({
      target: [documentInsights.jobId],
      set: {
        summary: insight.summary,
        clinicalImplications: insight.clinicalImplications,
        extractedText: insight.extractedText,
        markdown: insight.markdown,
        extractionMethod: insight.extractionMethod,
        extractionMetadata: insight.extractionMetadata,
        insightMetadata: insight.insightMetadata,
        tokenCount: insight.tokenCount,
        updatedAt: now,
      },
    });
}

async function markRecoveryFailed(
  env: DocumentWorkerEnv,
  message: DocumentRecoveryQueueMessage,
  failure: Error,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await Promise.all([
    db
      .update(documentProcessingJobs)
      .set({
        status: "failed",
        lastError: failure.message,
        updatedAt: now,
      })
      .where(eq(documentProcessingJobs.id, message.jobId)),
    writeLatestDocumentStatus(db, {
      documentId: message.recoveredDocumentId,
      jobId: message.jobId,
      status: "failed",
      now,
    }),
    db
      .update(documentRecoveryBatches)
      .set({
        status: "failed",
        lastError: failure.message,
        updatedAt: now,
      })
      .where(eq(documentRecoveryBatches.id, message.batchId)),
  ]);
}

function safeJsonObject(value: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
