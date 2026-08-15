import { getR2Binding, type Env as WorkerEnv } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  type DocumentRecoveryQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { asc, eq } from "drizzle-orm";
import {
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
  timelineEvents,
} from "~/lib/database/schema";
import {
  type ChunkManifestEntry,
  createChunkManifest,
} from "~/lib/documents/chunking";
import {
  deleteInsightTextArtifacts,
  deleteReplacedInsightTextArtifacts,
  writeInsightTextArtifacts,
} from "~/lib/documents/insight-artifacts";
import { createManualReviewMetadata } from "~/lib/documents/manual-review";
import {
  serializeExtractionMetadata,
  serializeInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import {
  extractStructuredInsights,
  resolveStructuredDateFallback,
  type StructuredExtractionResult,
} from "~/lib/documents/structured-extraction";
import {
  persistStructuredData,
  StructuredPersistenceError,
} from "~/lib/services/document-structured-data.server";
import { claimDocumentJobForProcessing } from "./job-claim";
import {
  isPhiAiProcessingApproved,
  PHI_AI_PROCESSING_BLOCKED_DETAIL,
} from "./phi-processing";
import { recoverMultipageReportMarkdown } from "./recovery-gemini";
import { refreshPatientSnapshotAfterExtraction } from "./snapshot-refresh";
import {
  getLatestDocumentJobId,
  writeLatestDocumentStatus,
  writeLatestDocumentType,
} from "./status";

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
  deliveryAttempts: number,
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

  const claim = await claimDocumentJobForProcessing(
    db,
    message,
    deliveryAttempts,
    now,
    jobLogger,
  );
  if (!claim.claimed) {
    return;
  }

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

    if (!isPhiAiProcessingApproved(env)) {
      const completedAt = new Date();
      await writeLatestDocumentStatus(db, {
        documentId: message.recoveredDocumentId,
        jobId: message.jobId,
        status: "manual_review",
        now: completedAt,
      });
      await db
        .update(documentProcessingJobs)
        .set({
          status: "needs_manual_review",
          currentStage: "completed",
          attempts: claim.attempts,
          lastError: PHI_AI_PROCESSING_BLOCKED_DETAIL,
          completedAt,
          updatedAt: completedAt,
        })
        .where(eq(documentProcessingJobs.id, message.jobId));
      await db
        .update(documentRecoveryBatches)
        .set({
          status: "needs_manual_review",
          lastError: PHI_AI_PROCESSING_BLOCKED_DETAIL,
          recoveryMetadata: JSON.stringify({
            capability: "external_phi_processing",
            status: "not_approved",
          }),
          completedAt,
          updatedAt: completedAt,
        })
        .where(eq(documentRecoveryBatches.id, message.batchId));
      await finalizeJobPayment(db, message.jobId, "document_ingestion", false);
      metrics.record("doc.recovery", {
        dims: {
          status: "manual_review",
          priority: message.priority,
        },
        values: { pageCount: message.pageCount },
        traceId: message.traceId,
        requestId: message.jobId,
      });
      jobLogger.warn(
        "External PHI processing is not approved; manual review required",
      );
      return;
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
      fallbackDate: resolveStructuredDateFallback({
        documentTitle: document.title ?? null,
        uploadDate: null,
      }),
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

    const completedAt = new Date();
    const needsManualReview = ingestion.warnings.length > 0;
    const statusUpdated = await writeLatestDocumentStatus(db, {
      documentId: message.recoveredDocumentId,
      jobId: message.jobId,
      status: needsManualReview ? "manual_review" : "ready",
      now: completedAt,
    });
    if (!statusUpdated) {
      const latestJobId =
        (await getLatestDocumentJobId(db, message.recoveredDocumentId)) ??
        "unknown";
      await cleanupStaleRecoveryArtifacts(env, message);
      await markRecoverySuperseded(env, message, latestJobId, completedAt);
      await finalizeJobPayment(db, message.jobId, "document_ingestion", false);
      metrics.record("doc.recovery", {
        dims: {
          status: "superseded",
          priority: message.priority,
        },
        values: {
          pageCount: message.pageCount,
          chunkCount: ingestion.chunkManifest.length,
        },
        traceId: message.traceId,
        requestId: message.jobId,
      });
      return;
    }
    await writeRecoveredDocumentType(
      db,
      message,
      ingestion.documentType,
      jobLogger,
    );

    await db
      .update(documentProcessingJobs)
      .set({
        status: needsManualReview ? "needs_manual_review" : "completed",
        currentStage: "completed",
        attempts: claim.attempts,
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

    if (!needsManualReview) {
      await refreshPatientSnapshotAfterExtraction({
        db,
        patientId: message.patientId,
        jobId: message.jobId,
        language,
        logger: jobLogger,
      });
    }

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
  const latestJobId = await getLatestDocumentJobId(
    db,
    message.recoveredDocumentId,
  );
  if (latestJobId && latestJobId !== message.jobId) {
    return;
  }

  const [previousArtifactReferences] = await db
    .select({
      markdownStorageKey: documentInsights.markdownStorageKey,
      extractedTextStorageKey: documentInsights.extractedTextStorageKey,
    })
    .from(documentInsights)
    .where(eq(documentInsights.jobId, message.jobId))
    .limit(1);
  const r2 = getR2Binding(env);
  const artifactReferences = await writeInsightTextArtifacts({
    r2,
    patientId: message.patientId,
    documentId: message.recoveredDocumentId,
    jobId: message.jobId,
    markdown: ingestion.markdown,
    extractedText: ingestion.markdown,
  });
  const artifactMetadata = JSON.stringify({
    schemaVersion: 1,
    storage: "r2",
    writtenAt: now.toISOString(),
  });

  const insight = {
    jobId: message.jobId,
    documentId: message.recoveredDocumentId,
    patientId: message.patientId,
    summary: ingestion.summary,
    clinicalImplications:
      structured.clinicalImplications?.trim()?.slice(0, 10_000) ?? null,
    highlights: null,
    extractedText: null,
    markdown: null,
    extractedTextStorageKey: artifactReferences.extractedTextStorageKey,
    markdownStorageKey: artifactReferences.markdownStorageKey,
    artifactMetadata,
    extractionMethod: "gemini_image",
    extractionMetadata: serializeExtractionMetadata(
      ingestion.extractionMetadata,
    ),
    insightMetadata: serializeInsightMetadata({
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

  try {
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
          extractedTextStorageKey: insight.extractedTextStorageKey,
          markdownStorageKey: insight.markdownStorageKey,
          artifactMetadata: insight.artifactMetadata,
          extractionMethod: insight.extractionMethod,
          extractionMetadata: insight.extractionMetadata,
          insightMetadata: insight.insightMetadata,
          tokenCount: insight.tokenCount,
          updatedAt: now,
        },
      });
  } catch (error) {
    await deleteInsightTextArtifacts({
      r2,
      references: artifactReferences,
    }).catch(() => undefined);
    throw error;
  }

  if (previousArtifactReferences) {
    await deleteReplacedInsightTextArtifacts({
      r2,
      previous: previousArtifactReferences,
      next: artifactReferences,
    }).catch((error) => {
      console.warn("Failed to delete replaced recovery insight artifacts", {
        documentId: message.recoveredDocumentId,
        jobId: message.jobId,
        error: error instanceof Error ? error.message : String(error),
      });
    });
  }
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

async function cleanupStaleRecoveryArtifacts(
  env: DocumentWorkerEnv,
  message: DocumentRecoveryQueueMessage,
) {
  const db = getWorkerDb(env);
  const [insight] = await db
    .select({
      markdownStorageKey: documentInsights.markdownStorageKey,
      extractedTextStorageKey: documentInsights.extractedTextStorageKey,
    })
    .from(documentInsights)
    .where(eq(documentInsights.jobId, message.jobId))
    .limit(1);

  await db
    .delete(documentInsights)
    .where(eq(documentInsights.jobId, message.jobId));
  await db
    .delete(timelineEvents)
    .where(eq(timelineEvents.sourceJobId, message.jobId));
  await db
    .delete(biomarkerResults)
    .where(eq(biomarkerResults.sourceJobId, message.jobId));
  await db
    .delete(documentEntities)
    .where(eq(documentEntities.jobId, message.jobId));

  if (insight) {
    try {
      await deleteInsightTextArtifacts({
        r2: getR2Binding(env),
        references: insight,
      });
    } catch (error) {
      console.warn("Failed to delete stale recovery insight artifacts", {
        documentId: message.recoveredDocumentId,
        jobId: message.jobId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

async function writeRecoveredDocumentType(
  db: ReturnType<typeof getWorkerDb>,
  message: DocumentRecoveryQueueMessage,
  documentType: string | null,
  logger: QueueLogger,
) {
  if (!documentType) {
    return;
  }

  const typeUpdated = await writeLatestDocumentType(db, {
    documentId: message.recoveredDocumentId,
    jobId: message.jobId,
    documentType,
    now: new Date(),
  });
  if (!typeUpdated) {
    logger.info("Skipping recovery document type update for stale job", {
      documentType,
    });
  }
}

async function markRecoverySuperseded(
  env: DocumentWorkerEnv,
  message: DocumentRecoveryQueueMessage,
  newerJobId: string,
  now: Date,
) {
  const db = getWorkerDb(env);
  const lastError = `Superseded by job ${newerJobId}`;

  await db
    .update(documentProcessingJobs)
    .set({
      status: "completed",
      currentStage: "superseded",
      lastError,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));

  await db
    .update(documentRecoveryBatches)
    .set({
      status: "failed",
      lastError,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(documentRecoveryBatches.id, message.batchId));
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
