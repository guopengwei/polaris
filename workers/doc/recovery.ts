import { getR2Binding, type Env as WorkerEnv } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  type DocumentRecoveryQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { and, asc, eq } from "drizzle-orm";
import {
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
} from "~/lib/database/schema";
import {
  type ChunkManifestEntry,
  createChunkManifest,
} from "~/lib/documents/chunking";
import { needsLabReview } from "~/lib/documents/lab-observation";
import { createManualReviewMetadata } from "~/lib/documents/manual-review";
import {
  serializeExtractionMetadata,
  serializeInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import { stageReviewCandidates } from "~/lib/documents/review-candidates";
import {
  extractStructuredInsights,
  resolveStructuredDateFallback,
  type StructuredExtractionResult,
} from "~/lib/documents/structured-extraction";
import {
  persistStructuredData,
  StructuredPersistenceError,
} from "~/lib/services/document-structured-data.server";
import {
  type DocumentAttempt,
  DocumentAttemptFailure,
  markDocumentAttemptFailed,
  scopeDocumentAttempt,
} from "./attempt";
import { publishDocumentInsight } from "./insight-publication";
import {
  claimDocumentJobForProcessing,
  startDocumentQueueHeartbeat,
} from "./job-claim";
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
  let db = getWorkerDb(env);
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

  const beforeClaim = await db.query.documents.findFirst({
    columns: { statusVersion: true },
    where: eq(documents.id, message.recoveredDocumentId),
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

  const owner = {
    jobId: message.jobId,
    documentId: message.recoveredDocumentId,
    patientId: message.patientId,
    expectedAttempt: claim.attempts,
    expectedDocumentRevision: beforeClaim?.statusVersion ?? -1,
  };
  const stopHeartbeat = startDocumentQueueHeartbeat(db, owner, jobLogger);
  db = scopeDocumentAttempt(db, owner, true, "processing");

  try {
    const started = await writeLatestDocumentStatus(db, {
      documentId: message.recoveredDocumentId,
      jobId: message.jobId,
      status: "processing",
      expectedAttempt: claim.attempts,
      expectedStatusVersion: owner.expectedDocumentRevision,
      now,
    });

    if (!started) {
      const latest = await getLatestDocumentJobId(
        db,
        message.recoveredDocumentId,
      );
      if (latest && latest !== message.jobId)
        await markRecoverySuperseded(
          env,
          message,
          latest,
          new Date(),
          claim.attempts,
        );
      return;
    }
    owner.expectedDocumentRevision += 1;
    db = scopeDocumentAttempt(getWorkerDb(env), owner, true, "processing");
    await db
      .update(documentRecoveryBatches)
      .set({ status: "processing", startedAt: now, updatedAt: now })
      .where(eq(documentRecoveryBatches.id, message.batchId));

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
      const marked = await writeLatestDocumentStatus(db, {
        documentId: message.recoveredDocumentId,
        jobId: message.jobId,
        status: "manual_review",
        expectedAttempt: claim.attempts,
        now: completedAt,
      });
      if (!marked) return;
      owner.expectedDocumentRevision += 1;
      db = scopeDocumentAttempt(getWorkerDb(env), owner);
      await db
        .update(documentProcessingJobs)
        .set({
          status: "needs_manual_review",
          currentStage: "completed",
          queueLeaseExpiresAt: null,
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

    const unresolvedLabs = needsLabReview(structured);
    ingestion.extractionMetadata.labOccurrences = structured.labOccurrences;
    if (unresolvedLabs) {
      ingestion.extractionMetadata.reviewCandidates =
        stageReviewCandidates(structured);
      ingestion.warnings.push(
        "Review invalid or ambiguous lab results against the source.",
      );
    }
    const published = await upsertRecoveredInsight(
      env,
      message,
      owner,
      ingestion,
      structured,
    );
    if (!published) {
      const latest = await getLatestDocumentJobId(
        db,
        message.recoveredDocumentId,
      );
      if (latest && latest !== message.jobId)
        await markRecoverySuperseded(
          env,
          message,
          latest,
          new Date(),
          claim.attempts,
        );
      return;
    }

    await db
      .update(documentProcessingJobs)
      .set({
        currentStage: "entity_persistence",
        updatedAt: new Date(),
      })
      .where(eq(documentProcessingJobs.id, message.jobId));

    try {
      if (!unresolvedLabs)
        await persistStructuredData({
          db: getWorkerDb(env),
          documentId: message.recoveredDocumentId,
          patientId: message.patientId,
          jobId: message.jobId,
          expectedAttempt: claim.attempts,
          expectedDocumentRevision: owner.expectedDocumentRevision,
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
      expectedAttempt: claim.attempts,
      now: completedAt,
    });
    if (!statusUpdated) {
      const latestJobId =
        (await getLatestDocumentJobId(db, message.recoveredDocumentId)) ??
        "unknown";
      if (latestJobId === message.jobId) return;
      await markRecoverySuperseded(
        env,
        message,
        latestJobId,
        completedAt,
        claim.attempts,
      );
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
    owner.expectedDocumentRevision += 1;
    db = scopeDocumentAttempt(getWorkerDb(env), owner);
    await writeRecoveredDocumentType(
      db,
      message,
      ingestion.documentType,
      jobLogger,
      claim.attempts,
    );

    const finished = await db
      .update(documentProcessingJobs)
      .set({
        status: needsManualReview ? "needs_manual_review" : "completed",
        currentStage: "completed",
        queueLeaseExpiresAt: null,
        attempts: claim.attempts,
        lastError: needsManualReview ? ingestion.warnings.join("; ") : null,
        completedAt,
        updatedAt: completedAt,
      })
      .where(
        and(
          eq(documentProcessingJobs.id, message.jobId),
          eq(documentProcessingJobs.status, "processing"),
        ),
      )
      .returning({ id: documentProcessingJobs.id });
    if (!finished.length) return;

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
        db: getWorkerDb(env),
        jobDb: db,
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
    if (!(await markDocumentAttemptFailed(getWorkerDb(env), owner, failure)))
      return;
    db = scopeDocumentAttempt(getWorkerDb(env), owner);
    await db
      .update(documentRecoveryBatches)
      .set({
        status: "failed",
        lastError: failure.message,
        updatedAt: new Date(),
      })
      .where(eq(documentRecoveryBatches.id, message.batchId));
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
    throw new DocumentAttemptFailure(failure, owner);
  } finally {
    await stopHeartbeat();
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
  owner: DocumentAttempt,
  ingestion: RecoveryIngestion,
  structured: StructuredExtractionResult,
) {
  return publishDocumentInsight(env, owner, {
    summary: ingestion.summary,
    clinicalImplications: needsLabReview(structured)
      ? null
      : (structured.clinicalImplications?.trim()?.slice(0, 10_000) ?? null),
    highlights: null,
    extractedText: ingestion.markdown,
    markdown: ingestion.markdown,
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
            needsLabReview(structured)
              ? "unresolved_lab_results"
              : "extraction_error",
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
  });
}

async function writeRecoveredDocumentType(
  db: ReturnType<typeof getWorkerDb>,
  message: DocumentRecoveryQueueMessage,
  documentType: string | null,
  logger: QueueLogger,
  expectedAttempt: number,
) {
  if (!documentType) {
    return;
  }

  const typeUpdated = await writeLatestDocumentType(db, {
    documentId: message.recoveredDocumentId,
    jobId: message.jobId,
    documentType,
    expectedAttempt,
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
  expectedAttempt: number,
) {
  const db = scopeDocumentAttempt(
    getWorkerDb(env),
    {
      jobId: message.jobId,
      documentId: message.recoveredDocumentId,
      patientId: message.patientId,
      expectedAttempt,
    },
    false,
  );
  const lastError = `Superseded by job ${newerJobId}`;

  const changed = await db
    .update(documentProcessingJobs)
    .set({
      status: "completed",
      currentStage: "superseded",
      queueLeaseExpiresAt: null,
      lastError,
      completedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, message.jobId),
        eq(documentProcessingJobs.status, "processing"),
      ),
    )
    .returning({ id: documentProcessingJobs.id });
  if (!changed.length) return;

  await db
    .update(documentRecoveryBatches)
    .set({
      status: "failed",
      lastError,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(documentRecoveryBatches.id, message.batchId));
  await finalizeJobPayment(db, message.jobId, "document_ingestion", false);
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
