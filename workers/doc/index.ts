import { resolveConfirmedClinicalDate } from "@workers/doc/confirmed-clinical-date";
import {
  GeminiExtractionError,
  generateGeminiMarkdown,
} from "@workers/doc/gemini";
import { resolveGenaiConfig } from "@workers/lib/genai/config";
import { getR2Binding, type Env as WorkerEnv } from "@workers/shared/bindings";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError, isHttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { isLlmJobRuntimeV2AiEnabled } from "@workers/shared/llm-jobs/flags";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import {
  composeMiddleware,
  createErrorMiddleware,
  createRequestMetricsMiddleware,
  type Handler,
} from "@workers/shared/middleware";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertDocumentMessage,
  assertDocumentQueueMessage,
  createAiQueueMessage,
  createDocumentQueueMessage,
  type DocumentQueueEnvelope,
  type DocumentQueueMessage,
  enqueueAiMessage,
  enqueueDocumentMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { type RouteContext, Router } from "@workers/shared/router";
import { and, asc, desc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import {
  aiTasks,
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
  llmJobs,
  timelineEvents,
} from "~/lib/database/schema";
import {
  type ChunkManifestEntry,
  computeSha256Hex,
  createChunkManifest,
} from "~/lib/documents/chunking";
import {
  type GeminiIngestStrategy,
  resolveGeminiIngestStrategy,
} from "~/lib/documents/ingest-strategy";
import {
  deleteInsightTextArtifacts,
  deleteReplacedInsightTextArtifacts,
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
import {
  type DateFallback,
  extractStructuredInsights,
  type PatientExtractionContext,
  resolveStructuredDateFallback,
  type StructuredExtractionResult,
} from "~/lib/documents/structured-extraction";
import {
  persistStructuredData,
  StructuredPersistenceError,
} from "~/lib/services/document-structured-data.server";
import {
  claimDocumentJobForProcessing,
  DocumentJobClaimDeferredError,
} from "./job-claim";
import { markJobNeedsManualReview } from "./manual-review";
import {
  isPhiAiProcessingApproved,
  PHI_AI_PROCESSING_BLOCKED_DETAIL,
} from "./phi-processing";
import { processDocumentRecoveryMessage } from "./recovery";
import {
  refreshPatientSnapshotAfterExtraction,
  repairPendingPatientSnapshots,
} from "./snapshot-refresh";
import {
  getLatestDocumentJobId,
  isLatestJobForDocument,
  writeLatestDocumentStatus,
  writeLatestDocumentType,
} from "./status";

export type DocumentWorkerEnv = WorkerEnv & {
  DOCUMENT_QUEUE?: Queue;
  AI_QUEUE?: Queue;
  CASE_REFRESH_QUEUE?: Queue;
};

type DocContext = WorkerContext<DocumentWorkerEnv>;
type DocRouteContext = RouteContext<DocumentWorkerEnv>;
type InsertDocumentInsight = typeof documentInsights.$inferInsert;
type InsertAiTask = typeof aiTasks.$inferInsert;

type QueueLogger = ReturnType<typeof contextLoggerFactory>;

type DocumentIngestionResult = {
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

const router = new Router<DocumentWorkerEnv>();

const DEFAULT_QUEUE_CONCURRENCY = 3;
const MAX_QUEUE_CONCURRENCY = 10;
const DEFAULT_STRUCTURED_ATTEMPTS = 3;
const DEFAULT_STRUCTURED_BACKOFF_MS = 500;
const DEFAULT_STRUCTURED_BACKOFF_MAX_MS = 5_000;
const DOCUMENT_UPLOAD_SWEEP_STALENESS_MS = 60_000;
const DOCUMENT_PROCESSING_LEASE_MS = 30 * 60_000;
const DOCUMENT_UPLOAD_SWEEP_LIMIT = 25;
const RECOVERABLE_DOCUMENT_PAYMENT_STATUSES = [
  "free_admin",
  "free_trial",
  "reserved",
] as const;

const composedFetchHandler: Handler<DocumentWorkerEnv> = composeMiddleware(
  (context) => router.handle(context),
  [
    createErrorMiddleware<DocumentWorkerEnv>(),
    createRequestMetricsMiddleware<DocumentWorkerEnv>({ scope: "doc" }),
  ],
);

router.get("/health", handleHealth);

function contextLoggerFactory(context: DocContext) {
  return context.logger.child({ worker: "doc" });
}

function resolveQueueConcurrency(env: DocumentWorkerEnv): number {
  const record = env as unknown as Record<string, unknown>;
  const rawValue = record.DOC_WORKER_CONCURRENCY;
  const configured =
    typeof rawValue === "string"
      ? Number.parseInt(rawValue, 10)
      : typeof rawValue === "number"
        ? rawValue
        : Number.NaN;
  if (Number.isFinite(configured) && configured > 0) {
    const bounded = Math.min(configured, MAX_QUEUE_CONCURRENCY);
    return Math.max(1, Math.trunc(bounded));
  }
  return DEFAULT_QUEUE_CONCURRENCY;
}

function resolveStructuredExtractionAttempts(env: DocumentWorkerEnv): number {
  const record = env as unknown as Record<string, unknown>;
  const rawValue = record.DOC_STRUCTURED_ATTEMPTS;
  const configured =
    typeof rawValue === "string"
      ? Number.parseInt(rawValue, 10)
      : typeof rawValue === "number"
        ? rawValue
        : Number.NaN;
  if (Number.isFinite(configured) && configured >= 1) {
    return Math.max(1, Math.trunc(configured));
  }
  return DEFAULT_STRUCTURED_ATTEMPTS;
}

function resolveStructuredBackoffBase(env: DocumentWorkerEnv): number {
  const record = env as unknown as Record<string, unknown>;
  const rawValue = record.DOC_STRUCTURED_BACKOFF_MS;
  const configured =
    typeof rawValue === "string"
      ? Number.parseInt(rawValue, 10)
      : typeof rawValue === "number"
        ? rawValue
        : Number.NaN;
  if (Number.isFinite(configured) && configured > 0) {
    return Math.max(50, Math.trunc(configured));
  }
  return DEFAULT_STRUCTURED_BACKOFF_MS;
}

function resolveStructuredBackoffMax(env: DocumentWorkerEnv): number {
  const record = env as unknown as Record<string, unknown>;
  const rawValue = record.DOC_STRUCTURED_BACKOFF_MAX_MS;
  const configured =
    typeof rawValue === "string"
      ? Number.parseInt(rawValue, 10)
      : typeof rawValue === "number"
        ? rawValue
        : Number.NaN;
  if (Number.isFinite(configured) && configured > 0) {
    return Math.max(100, Math.trunc(configured));
  }
  return DEFAULT_STRUCTURED_BACKOFF_MAX_MS;
}

function recordExtractionMetric(
  metrics: MetricsDispatcher,
  message: DocumentQueueMessage,
  status: "success" | "manual_review" | "failed",
  meta: {
    strategy?: string | null;
    extractionMethod?: string | null;
    latencyMs?: number;
    sizeBytes?: number;
    error?: string;
  },
) {
  metrics.record("doc.gemini_extraction", {
    dims: {
      status,
      strategy: meta.strategy ?? "unknown",
      extractionMethod: meta.extractionMethod ?? meta.strategy ?? "unknown",
      contentType: message.contentType,
      priority: message.priority ?? "standard",
    },
    values: {
      latencyMs: meta.latencyMs ?? 0,
      sizeBytes: meta.sizeBytes ?? 0,
    },
    traceId: message.traceId,
    requestId: message.jobId,
    error: meta.error,
  });
}

function resolveNumber(
  metadata: Record<string, unknown> | null | undefined,
  key: string,
): number | undefined {
  if (!metadata) return undefined;
  const value = metadata[key];
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function normalizeDocumentTypeValue(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const cleaned = value.replace(/\s+/gu, " ").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, 80);
}

function isMimeLikeDocumentType(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(value.trim());
}

function shouldReplaceDocumentType(
  current: string | null | undefined,
  contentType: string | null | undefined,
): boolean {
  if (!current || current.trim().length === 0) return true;
  const currentLower = current.trim().toLowerCase();
  const mimeLike = isMimeLikeDocumentType(current);
  if (mimeLike) return true;
  if (contentType && currentLower === contentType.toLowerCase()) return true;
  return false;
}

function getErrorCauseMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  if (typeof error === "string") return error;
  if (error instanceof Error) {
    if (typeof error.cause === "string") {
      return error.cause;
    }
    if (error.cause instanceof Error) {
      return error.cause.message;
    }
  }
  const cause = (error as { cause?: unknown })?.cause;
  if (typeof cause === "string") return cause;
  if (cause instanceof Error) return cause.message;
  return undefined;
}

/**
 * Validates checksum match based on the algorithm used
 * @param expected - The expected checksum value from the client
 * @param computed - The computed SHA-256 checksum from the server
 * @param algorithm - The hash algorithm used (defaults to sha256)
 * @returns true if checksums match
 */
function checksumsMatch(
  expected: string,
  computed: string,
  algorithm: "md5" | "sha256" = "sha256",
): boolean {
  const normalisedExpected = expected.toLowerCase();
  const normalisedComputed = computed.toLowerCase();

  // For MD5, we only check the prefix since server always computes SHA-256
  // This is for backwards compatibility with old clients sending MD5
  if (algorithm === "md5") {
    return normalisedComputed.startsWith(normalisedExpected);
  }

  // For SHA-256, require exact match
  return normalisedComputed === normalisedExpected;
}

function normaliseContentType(contentType: string): string {
  return contentType.split(";")[0]?.trim().toLowerCase() ?? "";
}

async function runWithConcurrencyLimit<T>(
  values: readonly T[],
  limit: number,
  runner: (value: T) => Promise<void>,
): Promise<void> {
  if (values.length === 0) return;
  const workerCount = Math.max(1, Math.min(limit, values.length));
  let index = 0;
  const workers = Array.from({ length: workerCount }, async () => {
    while (index < values.length) {
      const current = index;
      index += 1;
      const value = values[current];
      if (typeof value === "undefined") {
        continue;
      }
      await runner(value);
    }
  });
  await Promise.all(workers);
}

async function delay(ms: number): Promise<void> {
  if (ms <= 0) return;
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function computeStructuredBackoff(
  attempt: number,
  baseDelay: number,
  maxDelay: number,
): number {
  const exponential = baseDelay * 2 ** Math.max(0, attempt - 1);
  return Math.min(maxDelay, Math.max(baseDelay, exponential));
}

async function extractStructuredInsightsWithRetry(
  params: {
    apiKey: string;
    documentTitle: string | null;
    documentText: string;
    language?: string;
    fallbackDate?: DateFallback | string | Date | number | null;
    existingContext?: PatientExtractionContext | null;
  },
  logger: QueueLogger,
  retryOptions: { attempts: number; baseDelay: number; maxDelay: number },
): Promise<StructuredExtractionResult> {
  let attempt = 0;
  let lastError: Error | undefined;
  while (attempt < retryOptions.attempts) {
    attempt += 1;
    const startedAt = Date.now();
    try {
      const result = await extractStructuredInsights(params);
      logger.info("Structured extraction attempt completed", {
        attempt,
        durationMs: Date.now() - startedAt,
      });
      return result;
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      lastError = failure;
      logger.warn("Structured extraction attempt failed", {
        attempt,
        durationMs: Date.now() - startedAt,
        error: failure.message,
      });
      if (attempt >= retryOptions.attempts) {
        break;
      }
      await delay(
        computeStructuredBackoff(
          attempt,
          retryOptions.baseDelay,
          retryOptions.maxDelay,
        ),
      );
    }
  }
  throw new HttpError(502, "Structured extraction failed", {
    code: "structured_extraction_failed",
    cause: lastError,
  });
}

async function ingestDocumentContent(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  documentTitle: string | null,
  logger: QueueLogger,
): Promise<DocumentIngestionResult> {
  const language = normalizeQueueLanguage(message.language);
  if (!isPhiAiProcessingApproved(env)) {
    return {
      summary:
        "Automated extraction is unavailable. Review the original document.",
      extractedText: null,
      markdown: null,
      chunkManifest: [],
      tokenCount: 0,
      extractionMethod: null,
      extractionMetadata: {
        capability: "external_phi_processing",
        status: "not_approved",
      },
      needsManualReview: true,
      manualReviewReason: "phi_ai_processing_not_approved",
      manualReviewDetail: PHI_AI_PROCESSING_BLOCKED_DETAIL,
      errorMessage: PHI_AI_PROCESSING_BLOCKED_DETAIL,
    };
  }
  const object = await getR2Binding(env).get(message.storageKey);
  if (!object) {
    throw new HttpError(404, "Document payload missing from R2", {
      code: "document_payload_missing",
    });
  }

  const buffer = await object.arrayBuffer();
  const computedChecksum = await computeSha256Hex(buffer);
  if (
    !checksumsMatch(
      message.checksum,
      computedChecksum,
      message.checksumAlgorithm,
    )
  ) {
    throw new HttpError(422, "Document checksum mismatch", {
      code: "document_checksum_mismatch",
    });
  }
  const strategy =
    message.ingestStrategy ?? resolveGeminiIngestStrategy(message.contentType);
  if (!strategy) {
    throw new HttpError(415, "Unsupported document type for ingestion", {
      code: "unsupported_document_type",
    });
  }
  const genaiConfig = resolveGenaiConfig(env);
  if (!genaiConfig.googleApiKey && !genaiConfig.openAi) {
    throw new HttpError(503, "Gemini providers are not configured", {
      code: "gemini_api_key_missing",
      expose: false,
    });
  }
  const mimeType = normaliseContentType(message.contentType);
  try {
    const gemini = await generateGeminiMarkdown({
      buffer,
      documentTitle,
      mimeType,
      ingestStrategy: strategy,
      language,
      logger,
      providerMode: genaiConfig.mode,
      google: genaiConfig.googleApiKey
        ? { apiKey: genaiConfig.googleApiKey }
        : undefined,
      openAi: genaiConfig.openAi
        ? {
            apiKey: genaiConfig.openAi.apiKey,
            baseUrl: genaiConfig.openAi.baseUrl,
            model: genaiConfig.openAiModel,
            defaultHeaders: genaiConfig.openAi.defaultHeaders,
          }
        : undefined,
    });
    const markdown = gemini.markdown?.trim() ?? "";
    const sanitizedMarkdown = markdown || null;
    const sanitizedSummary = gemini.summary?.trim() ?? "";
    const sanitizedDocumentType = gemini.documentType?.trim() || null;
    const chunkManifest = sanitizedMarkdown
      ? await createChunkManifest(message.documentId, sanitizedMarkdown)
      : [];
    const tokenCount = chunkManifest.reduce(
      (total, chunk) => total + chunk.tokenEstimate,
      0,
    );
    return {
      summary: sanitizedSummary,
      structuredSourceText: gemini.sourceText ?? sanitizedMarkdown,
      extractedText: gemini.sourceText?.trim() || sanitizedMarkdown,
      markdown: sanitizedMarkdown,
      chunkManifest,
      tokenCount,
      extractionMethod: strategy,
      extractionMetadata: {
        model: gemini.model,
        latencyMs: gemini.latencyMs,
        sizeBytes: message.sizeBytes,
        ingestStrategy: strategy,
        contentType: mimeType,
        documentType: sanitizedDocumentType,
        documentTypeSource: gemini.documentTypeSource,
      },
      needsManualReview: false,
      documentType: sanitizedDocumentType,
      documentTypeSource: gemini.documentTypeSource ?? null,
      documentTypeModel: gemini.model,
    };
  } catch (error) {
    if (error instanceof GeminiExtractionError) {
      const label = documentTitle ?? "Document";
      const safeLabel = label.trim() || "Document";
      const summary = `${safeLabel}: automatic extraction requires manual review.`;
      return {
        summary,
        extractedText: null,
        markdown: null,
        chunkManifest: [],
        tokenCount: 0,
        extractionMethod: strategy,
        extractionMetadata: {
          sizeBytes: message.sizeBytes,
          ingestStrategy: strategy,
          contentType: mimeType,
          error: error.message,
          ...(error.providerDiagnostics
            ? { providerError: error.providerDiagnostics }
            : {}),
        },
        needsManualReview: true,
        manualReviewReason: "extraction_error",
        manualReviewDetail: error.message,
        errorMessage: error.message,
      };
    }
    throw error;
  }
}

async function handleHealth(context: DocRouteContext) {
  const db = getWorkerDb(context.env);
  const pendingJobs = await db
    .select({ jobId: documentProcessingJobs.id })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.status, "queued"))
    .orderBy(desc(documentProcessingJobs.queuedAt))
    .limit(5);

  return jsonResponse({
    status: "ok" as const,
    queuedJobs: pendingJobs.map((job) => job.jobId),
    aiQueueBound: Boolean(context.env.AI_QUEUE),
  });
}

async function markJobFailure(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  error: Error,
) {
  const db = getWorkerDb(env);
  const now = new Date();

  await db
    .update(documentProcessingJobs)
    .set({
      status: "failed",
      lastError: error.message,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));

  await writeLatestDocumentStatus(db, {
    documentId: message.documentId,
    jobId: message.jobId,
    status: "failed",
    now,
  });
}

async function markJobSuperseded(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  newerJobId: string,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db
    .update(documentProcessingJobs)
    .set({
      status: "completed",
      currentStage: "superseded",
      lastError: `Superseded by job ${newerJobId}`,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));
}

async function cleanupStaleDocumentJobArtifacts(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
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
      console.warn("Failed to delete stale document insight artifacts", {
        documentId: message.documentId,
        jobId: message.jobId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

async function writeTerminalDocumentType(
  db: ReturnType<typeof getWorkerDb>,
  message: DocumentQueueMessage,
  documentType: string | null,
  logger: QueueLogger,
) {
  if (!documentType) {
    return;
  }

  const typeUpdated = await writeLatestDocumentType(db, {
    documentId: message.documentId,
    jobId: message.jobId,
    documentType,
    now: new Date(),
  });
  if (!typeUpdated) {
    logger.info("Skipping document type update for stale job", {
      documentType,
    });
  }
}

async function upsertDocumentInsight(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  _document: typeof documents.$inferSelect,
  ingestion: DocumentIngestionResult,
  structured?: StructuredExtractionResult | null,
): Promise<InsertDocumentInsight> {
  const db = getWorkerDb(env);
  const now = new Date();
  const clinicalImplications =
    structured?.clinicalImplications?.trim()?.slice(0, 10_000) ?? null;

  const isLatest = await isLatestJobForDocument(
    db,
    message.documentId,
    message.jobId,
  );
  if (!isLatest) {
    // Avoid overwriting fresher insights when a stale job finishes later.
    console.warn("Skipping insight upsert for stale job", {
      documentId: message.documentId,
      jobId: message.jobId,
    });
    return {
      jobId: message.jobId,
      documentId: message.documentId,
      patientId: message.patientId,
      summary: ingestion.summary,
      clinicalImplications,
      highlights: null,
      extractedText: ingestion.extractedText,
      markdown: ingestion.markdown,
      extractionMethod: ingestion.extractionMethod,
      extractionMetadata: ingestion.extractionMetadata
        ? serializeExtractionMetadata(ingestion.extractionMetadata)
        : null,
      insightMetadata: serializeInsightMetadata({ skipped: "stale_job" }),
      tokenCount: ingestion.tokenCount,
      reviewedAt: null,
      reviewedBy: null,
      createdAt: now,
      updatedAt: now,
    };
  }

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
    documentId: message.documentId,
    jobId: message.jobId,
    markdown: ingestion.markdown,
    extractedText: ingestion.extractedText,
  });
  const artifactMetadata = JSON.stringify({
    schemaVersion: 1,
    storage: "r2",
    writtenAt: now.toISOString(),
  });

  const insight: InsertDocumentInsight = {
    jobId: message.jobId,
    documentId: message.documentId,
    patientId: message.patientId,
    summary: ingestion.summary,
    clinicalImplications,
    highlights: null,
    extractedText: null,
    markdown: null,
    extractedTextStorageKey: artifactReferences.extractedTextStorageKey,
    markdownStorageKey: artifactReferences.markdownStorageKey,
    artifactMetadata,
    extractionMethod: ingestion.extractionMethod,
    extractionMetadata: ingestion.extractionMetadata
      ? serializeExtractionMetadata(ingestion.extractionMetadata)
      : null,
    insightMetadata: serializeInsightMetadata(insightMetadata),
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
          insightMetadata: insight.insightMetadata,
          extractedText: insight.extractedText,
          markdown: insight.markdown,
          extractedTextStorageKey: insight.extractedTextStorageKey,
          markdownStorageKey: insight.markdownStorageKey,
          artifactMetadata: insight.artifactMetadata,
          extractionMethod: insight.extractionMethod,
          extractionMetadata: insight.extractionMetadata,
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
      console.warn("Failed to delete replaced document insight artifacts", {
        documentId: message.documentId,
        jobId: message.jobId,
        error: error instanceof Error ? error.message : String(error),
      });
    });
  }

  return insight;
}

async function completeJob(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  attempts: number,
  staleCleanup?: () => Promise<void>,
): Promise<boolean> {
  const db = getWorkerDb(env);
  const now = new Date();

  const statusUpdated = await writeLatestDocumentStatus(db, {
    documentId: message.documentId,
    jobId: message.jobId,
    status: "ready",
    now,
  });

  if (!statusUpdated) {
    const latestJobId =
      (await getLatestDocumentJobId(db, message.documentId)) ?? "unknown";
    await staleCleanup?.();
    await markJobSuperseded(env, message, latestJobId);
    await finalizeJobPayment(db, message.jobId, "document_ingestion", false);
    return false;
  }

  await db
    .update(documentProcessingJobs)
    .set({
      status: "completed",
      currentStage: "snapshot_refresh_pending",
      attempts,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));

  await finalizeJobPayment(db, message.jobId, "document_ingestion", true);
  return statusUpdated;
}

async function enqueueAiFollowUp(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  manifest: ChunkManifestEntry[],
  logger: QueueLogger,
) {
  const queue = env.AI_QUEUE;
  const metrics = createMetricsDispatcher({
    dataset: env.METRICS,
    scope: "doc",
  });
  if (!queue) {
    logger.warn("AI queue binding missing; skipping follow-up task", {
      documentId: message.documentId,
      jobId: message.jobId,
      traceId: message.traceId,
    });
    return;
  }

  const db = getWorkerDb(env);
  const now = new Date();
  const taskId = crypto.randomUUID();
  const runtimeV2Enabled = isLlmJobRuntimeV2AiEnabled(
    env as { LLM_JOB_RUNTIME_V2_AI?: string },
  );
  const ingestPriority = message.priority ?? "standard";
  const taskPriority: "background" | "interactive" =
    ingestPriority === "high" ? "interactive" : "background";

  const idempotencyKey = `doc:${message.documentId}:${message.jobId}`;

  const [existingTask] = await db
    .select({
      id: aiTasks.id,
      status: aiTasks.status,
    })
    .from(aiTasks)
    .where(eq(aiTasks.idempotencyKey, idempotencyKey))
    .limit(1);

  if (
    existingTask?.status === "processing" ||
    existingTask?.status === "completed"
  ) {
    logger.info(
      "Skipping AI follow-up enqueue (task already active/completed)",
      {
        taskId: existingTask.id,
        documentId: message.documentId,
        jobId: message.jobId,
      },
    );
    return;
  }

  const task: InsertAiTask = {
    id: existingTask?.id ?? taskId,
    patientId: message.patientId,
    taskType: "document_summary",
    status: "queued",
    priority: taskPriority,
    attempts: 0,
    lastError: null,
    idempotencyKey,
    payload: JSON.stringify({
      documentId: message.documentId,
      jobId: message.jobId,
      chunkManifest: manifest.map((chunk) => ({
        id: chunk.id,
        checksum: chunk.checksum,
        tokenEstimate: chunk.tokenEstimate,
      })),
    }),
    traceId: message.traceId,
    queuedAt: now,
    updatedAt: now,
    startedAt: null,
    completedAt: null,
  };

  await db
    .insert(aiTasks)
    .values(task)
    .onConflictDoUpdate({
      target: [aiTasks.idempotencyKey],
      set: {
        patientId: task.patientId,
        taskType: task.taskType,
        status: "queued",
        priority: taskPriority,
        attempts: 0,
        lastError: null,
        payload: task.payload,
        traceId: task.traceId,
        queuedAt: now,
        startedAt: null,
        completedAt: null,
        updatedAt: now,
      },
    });

  const resolvedTaskId = existingTask?.id ?? taskId;
  const canonicalPayload = {
    documentIds: [message.documentId],
    payload: {
      chunkManifest: manifest.map((chunk) => ({
        id: chunk.id,
        checksum: chunk.checksum,
        tokenEstimate: chunk.tokenEstimate,
      })),
    },
    language: normalizeQueueLanguage(message.language),
  };

  if (runtimeV2Enabled) {
    const [existingCanonicalJob] = await db
      .select({ id: llmJobs.id })
      .from(llmJobs)
      .where(and(eq(llmJobs.id, resolvedTaskId), eq(llmJobs.worker, "ai")))
      .limit(1);

    if (!existingCanonicalJob) {
      await createLlmJob(db, {
        id: resolvedTaskId,
        worker: "ai",
        jobType: task.taskType,
        patientId: message.patientId,
        requestedBy: message.patientId,
        phase: "default",
        priority: taskPriority,
        maxAttempts: 5,
        idempotencyKey,
        payload: canonicalPayload,
        availableAt: now,
        queuedAt: now,
        legacyTable: "ai_tasks",
        legacyJobId: resolvedTaskId,
      });
    } else {
      await db
        .update(llmJobs)
        .set({
          status: "queued",
          jobType: task.taskType,
          priority: taskPriority,
          payload: JSON.stringify(canonicalPayload),
          traceId: null,
          claimedAt: null,
          leaseExpiresAt: null,
          completedAt: null,
          lastError: null,
          dispatchGeneration: sql`${llmJobs.dispatchGeneration} + 1`,
          dispatchAttempts: 0,
          dispatchPendingAt: now,
          queueEnqueuedAt: null,
          lastDispatchError: null,
          availableAt: now,
          queuedAt: now,
          updatedAt: now,
        })
        .where(and(eq(llmJobs.id, resolvedTaskId), eq(llmJobs.worker, "ai")))
        .run();
    }
  }

  const aiMessage = createAiQueueMessage({
    taskId: resolvedTaskId,
    patientId: message.patientId,
    taskType: task.taskType,
    priority: taskPriority,
    documentIds: [message.documentId],
    traceId: message.traceId,
    language: normalizeQueueLanguage(message.language),
    metadata: {
      sourceJobId: message.jobId,
      chunkCount: manifest.length,
      chunkIds: manifest.map((chunk) => chunk.id),
    },
    payload: {
      chunkManifest: manifest.map((chunk) => ({
        id: chunk.id,
        checksum: chunk.checksum,
        tokenEstimate: chunk.tokenEstimate,
      })),
    },
  });
  const messageTraceId = runtimeV2Enabled ? message.traceId : aiMessage.traceId;

  const enqueueStartedAt = Date.now();
  logger.info("Enqueuing AI follow-up task", {
    taskId: resolvedTaskId,
    documentId: message.documentId,
    jobId: message.jobId,
    priority: taskPriority,
    messageTraceId,
  });

  try {
    if (runtimeV2Enabled) {
      await dispatchLlmJob(
        db,
        queue,
        { jobId: resolvedTaskId, worker: "ai" },
        { metrics, logger, traceId: message.traceId },
      );
    } else {
      await enqueueAiMessage(queue, aiMessage);
    }
    logger.info("AI follow-up task enqueued", {
      taskId: resolvedTaskId,
      documentId: message.documentId,
      enqueueDurationMs: Date.now() - enqueueStartedAt,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    const failureTime = new Date();
    if (runtimeV2Enabled) {
      await db
        .update(aiTasks)
        .set({
          status: "queued",
          lastError: failure.message,
          traceId: null,
          queuedAt: failureTime,
          startedAt: null,
          completedAt: null,
          updatedAt: failureTime,
        })
        .where(eq(aiTasks.id, resolvedTaskId));

      const [recoveredJob] = await db
        .update(llmJobs)
        .set({
          status: "queued",
          lastError: failure.message,
          traceId: null,
          claimedAt: null,
          leaseExpiresAt: null,
          completedAt: null,
          availableAt: failureTime,
          queuedAt: failureTime,
          updatedAt: failureTime,
        })
        .where(
          and(
            eq(llmJobs.id, resolvedTaskId),
            eq(llmJobs.worker, "ai"),
            or(eq(llmJobs.status, "queued"), eq(llmJobs.status, "processing")),
          ),
        )
        .returning({
          attempt: llmJobs.attempt,
          sweepAttempts: llmJobs.sweepAttempts,
        });
      if (recoveredJob) {
        metrics.record("llm_job.enqueue_recovery", {
          dims: {
            worker: "ai",
            jobType: task.taskType,
            phase: "default",
            status: "queued",
            reason: "enqueue_failed",
          },
          values: {
            count: 1,
            attempt: recoveredJob.attempt,
            sweepAttempts: recoveredJob.sweepAttempts,
          },
          traceId: messageTraceId,
          requestId: message.jobId,
          error: failure.message,
        });
      }
      logger.warn(
        "Canonical AI follow-up enqueue deferred for sweeper recovery",
        {
          taskId: resolvedTaskId,
          documentId: message.documentId,
          runtimeV2Enabled,
          error: failure.message,
        },
      );
    } else {
      await db
        .update(aiTasks)
        .set({
          status: "queued",
          lastError: failure.message,
          traceId: null,
          queuedAt: failureTime,
          startedAt: null,
          completedAt: null,
          updatedAt: failureTime,
        })
        .where(eq(aiTasks.id, resolvedTaskId));
      logger.warn("Legacy AI follow-up enqueue deferred for sweeper recovery", {
        taskId: resolvedTaskId,
        documentId: message.documentId,
        runtimeV2Enabled,
        error: failure.message,
      });
    }
    logger.error("Failed to enqueue AI follow-up task", {
      taskId: resolvedTaskId,
      runtimeV2Enabled,
      error: failure.message,
    });
  }
}

async function processDocumentMessage(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  logger: QueueLogger,
  metrics: MetricsDispatcher,
  deliveryAttempts = 0,
): Promise<void> {
  const db = getWorkerDb(env);
  const apiKey = env.GEMINI_API_KEY;
  const now = new Date();
  const jobLogger = logger.child({
    jobId: message.jobId,
    documentId: message.documentId,
    traceId: message.traceId,
  });
  const jobLanguage = normalizeQueueLanguage(message.language);
  let manualReviewReason: ManualReviewReason | null = null;
  let manualReviewDetail: string | null = null;
  const processingStartedAt = Date.now();

  jobLogger.info("Starting document ingestion job", {
    storageKey: message.storageKey,
    priority: message.priority,
    queuedAt: message.queuedAt,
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
    documentId: message.documentId,
    jobId: message.jobId,
    status: "processing",
    now,
  });

  try {
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, message.documentId))
      .limit(1);

    if (!document) {
      throw new HttpError(404, "Document not found for ingestion job", {
        code: "document_missing",
      });
    }

    const latestJobId = await getLatestDocumentJobId(db, message.documentId);
    if (latestJobId && latestJobId !== message.jobId) {
      jobLogger.warn("Skipping stale ingestion job in favor of newer job", {
        latestJobId,
        thisJobId: message.jobId,
        documentId: message.documentId,
      });
      await markJobSuperseded(env, message, latestJobId);
      await finalizeJobPayment(db, message.jobId, "document_ingestion", false);
      return;
    }

    const ingestionStartedAt = Date.now();
    let ingestion = await ingestDocumentContent(
      env,
      message,
      document.title ?? null,
      jobLogger,
    );
    jobLogger.info("Document payload ingested", {
      chunkCount: ingestion.chunkManifest.length,
      tokenCount: ingestion.tokenCount,
      ingestionDurationMs: Date.now() - ingestionStartedAt,
      extractionMethod: ingestion.extractionMethod,
      textual: Boolean(ingestion.markdown),
    });

    const fallbackDocumentType =
      document.documentType && !isMimeLikeDocumentType(document.documentType)
        ? document.documentType
        : null;
    const resolvedDocumentType = normalizeDocumentTypeValue(
      ingestion.documentType ?? fallbackDocumentType,
    );
    const shouldUpdateDocType =
      resolvedDocumentType &&
      shouldReplaceDocumentType(document.documentType, document.contentType);
    const terminalDocumentType =
      shouldUpdateDocType && resolvedDocumentType ? resolvedDocumentType : null;

    if (resolvedDocumentType) {
      ingestion = {
        ...ingestion,
        documentType: resolvedDocumentType,
        documentTypeSource: ingestion.documentTypeSource ?? "inline",
        documentTypeModel: ingestion.documentTypeModel ?? null,
        extractionMetadata: {
          ...(ingestion.extractionMetadata ?? {}),
          documentType: resolvedDocumentType,
          documentTypeSource: ingestion.documentTypeSource ?? "inline",
          documentTypeModel: ingestion.documentTypeModel ?? null,
        },
      };
    }

    let structured: StructuredExtractionResult | null = null;
    if (!ingestion.needsManualReview) {
      const structuredInput =
        ingestion.structuredSourceText ?? ingestion.extractedText ?? "";
      const fallbackDate =
        (await resolveConfirmedClinicalDate(db, message)) ??
        resolveStructuredDateFallback({
          documentTitle: document.title ?? null,
          // Upload time is provenance, never a clinical observation date.
          uploadDate: null,
        });
      if (structuredInput.trim().length > 0) {
        // Stage: Gemini extraction for structured data
        await db
          .update(documentProcessingJobs)
          .set({
            currentStage: "gemini_extraction",
            updatedAt: new Date(),
          })
          .where(eq(documentProcessingJobs.id, message.jobId));

        try {
          if (!apiKey) {
            await db
              .update(documentProcessingJobs)
              .set({
                currentStage: "structured_skipped",
                updatedAt: new Date(),
                lastError:
                  "Structured extraction skipped: no Gemini API key configured",
              })
              .where(eq(documentProcessingJobs.id, message.jobId));
            jobLogger.info(
              "Skipping structured extraction (Gemini API key missing)",
            );
            manualReviewReason = "missing_extraction_api_key";
            manualReviewDetail =
              "Structured extraction skipped: no Gemini API key configured";
          } else {
            // Update to structured extraction stage
            await db
              .update(documentProcessingJobs)
              .set({
                currentStage: "structured_extraction",
                updatedAt: new Date(),
              })
              .where(eq(documentProcessingJobs.id, message.jobId));

            structured = await extractStructuredInsightsWithRetry(
              {
                apiKey,
                documentTitle: document.title ?? null,
                documentText: structuredInput,
                language: jobLanguage,
                fallbackDate,
                // A document must be extracted independently and completely.
                // Patient-wide context is reconciled only after source facts are
                // persisted; using it here can suppress amended/repeated facts.
                existingContext: null,
              },
              jobLogger,
              {
                attempts: resolveStructuredExtractionAttempts(env),
                baseDelay: resolveStructuredBackoffBase(env),
                maxDelay: resolveStructuredBackoffMax(env),
              },
            );
            jobLogger.info("Structured insights extracted", {
              diagnoses: structured.entities.diagnoses.length,
              treatments: structured.entities.treatments.length,
              medications: structured.entities.medications.length,
              biomarkers: structured.biomarkers.length,
              timelineEvents: structured.timelineEvents.length,
              omittedLabsMissingDate:
                structured.dateReview.omittedLabResultsMissingDate,
              omittedEventsMissingDate:
                structured.dateReview.omittedTimelineEventsMissingDate,
              dateRepairAttempts: structured.dateRepair?.attempts ?? 0,
              dateCorrectionsApplied:
                structured.dateRepair?.appliedCorrections ?? 0,
            });

            ingestion.extractionMetadata = {
              ...ingestion.extractionMetadata,
              dateValidation: {
                omittedLabResultsMissingDate:
                  structured.dateReview.omittedLabResultsMissingDate,
                omittedTimelineEventsMissingDate:
                  structured.dateReview.omittedTimelineEventsMissingDate,
                repairAttempts: structured.dateRepair?.attempts ?? 0,
                appliedCorrections:
                  structured.dateRepair?.appliedCorrections ?? 0,
              },
            };

            if (
              structured.dateReview.omittedLabResultsMissingDate > 0 ||
              structured.dateReview.omittedTimelineEventsMissingDate > 0
            ) {
              manualReviewReason = "missing_clinical_dates";
              manualReviewDetail =
                "One or more clinical observations had no source-supported date; upload time was not substituted.";
              structured = null;
            }

            if (
              structured &&
              structured.entities.diagnoses.length === 0 &&
              structured.entities.treatments.length === 0 &&
              structured.entities.medications.length === 0 &&
              structured.biomarkers.length === 0 &&
              structured.timelineEvents.length === 0
            ) {
              manualReviewReason = "empty_structured_results";
              manualReviewDetail =
                "Structured extraction returned no validated facts; the document was not published as ready.";
              structured = null; // Never wipe existing rows or publish empty success.
            }
          }
        } catch (error) {
          const failure =
            error instanceof Error ? error : new Error(String(error));
          jobLogger.error("Structured extraction failed", {
            error: failure.message,
          });
          throw failure;
        }
      }
    }
    if (manualReviewReason) {
      ingestion = {
        ...ingestion,
        needsManualReview: true,
        manualReviewReason,
        manualReviewDetail,
      };
    }
    await upsertDocumentInsight(env, message, document, ingestion, structured);
    if (ingestion.needsManualReview) {
      const reasonDetail =
        ingestion.errorMessage ??
        ingestion.manualReviewDetail ??
        "Document requires manual review";
      recordExtractionMetric(metrics, message, "manual_review", {
        strategy: ingestion.extractionMethod ?? message.ingestStrategy,
        extractionMethod: ingestion.extractionMethod,
        sizeBytes: message.sizeBytes,
        error: reasonDetail,
      });
      const markedAsLatest = await markJobNeedsManualReview(
        env,
        message,
        reasonDetail,
        (staleMessage, latestJobId) =>
          markJobSuperseded(env, staleMessage, latestJobId),
      );
      await finalizeJobPayment(
        db,
        message.jobId,
        "document_ingestion",
        markedAsLatest,
      );
      if (!markedAsLatest) {
        await cleanupStaleDocumentJobArtifacts(env, message);
        jobLogger.info("Skipping manual review for stale job", {
          documentId: message.documentId,
          jobId: message.jobId,
        });
        return;
      }
      await writeTerminalDocumentType(
        db,
        message,
        terminalDocumentType,
        jobLogger,
      );
      jobLogger.warn("Document marked for manual review", {
        reason: reasonDetail,
        manualReviewReason: ingestion.manualReviewReason ?? null,
      });
      return;
    }
    recordExtractionMetric(metrics, message, "success", {
      strategy: ingestion.extractionMethod ?? message.ingestStrategy,
      extractionMethod: ingestion.extractionMethod,
      latencyMs: resolveNumber(ingestion.extractionMetadata, "latencyMs"),
      sizeBytes: message.sizeBytes,
    });

    if (structured) {
      // Stage: Entity persistence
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
          documentId: message.documentId,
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
    }

    const completedAsLatest = await completeJob(
      env,
      message,
      claim.attempts,
      () => cleanupStaleDocumentJobArtifacts(env, message),
    );
    if (completedAsLatest) {
      await writeTerminalDocumentType(
        db,
        message,
        terminalDocumentType,
        jobLogger,
      );
      await refreshPatientSnapshotAfterExtraction({
        db,
        patientId: message.patientId,
        jobId: message.jobId,
        language: jobLanguage,
        logger: jobLogger,
        queue: env.CASE_REFRESH_QUEUE,
      });
      if (ingestion.chunkManifest.length > 0) {
        await enqueueAiFollowUp(
          env,
          message,
          ingestion.chunkManifest,
          jobLogger,
        );
      } else {
        jobLogger.info("Skipping AI follow-up due to empty chunk manifest");
      }
    } else {
      jobLogger.info("Skipping AI follow-up for stale job", {
        documentId: message.documentId,
        jobId: message.jobId,
      });
    }

    jobLogger.info("Document ingestion completed", {
      chunks: ingestion.chunkManifest.length,
      tokenCount: ingestion.tokenCount,
      processingDurationMs: Date.now() - processingStartedAt,
    });
    return;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    recordExtractionMetric(metrics, message, "failed", {
      strategy: message.ingestStrategy,
      extractionMethod: message.ingestStrategy,
      sizeBytes: message.sizeBytes,
      error: failure.message,
    });
    jobLogger.error("Document ingestion failed", {
      error: failure.message,
      cause: getErrorCauseMessage(failure),
      stack: failure.stack,
    });
    await markJobFailure(env, message, failure);
    throw failure;
  }
}

async function handleQueue(
  batch: MessageBatch<DocumentQueueEnvelope>,
  env: DocumentWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "doc-worker",
    new Request("https://queue.internal"),
    env,
    execution,
  );
  const logger = contextLoggerFactory(context);
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "doc",
    logger,
  });
  logger.info("Received document queue batch", {
    batchSize: batch.messages.length,
    queue: batch.queue,
  });

  const concurrency = resolveQueueConcurrency(env);
  logger.info("Processing queue batch with concurrency limit", {
    batchSize: batch.messages.length,
    concurrency,
  });
  await runWithConcurrencyLimit(
    batch.messages,
    concurrency,
    async (msg): Promise<void> => {
      const payload = assertDocumentQueueMessage(msg.body);
      const logDocumentId =
        "recoveredDocumentId" in payload
          ? payload.recoveredDocumentId
          : payload.documentId;
      const startedAt = Date.now();
      logger.info("Processing document queue message", {
        messageId: msg.id,
        attempts: msg.attempts,
        jobId: payload.jobId,
        documentId: logDocumentId,
        traceId: payload.traceId,
      });
      try {
        if ("type" in payload && payload.type === "multipage_recovery") {
          await processDocumentRecoveryMessage(
            env,
            payload,
            logger,
            metrics,
            msg.attempts,
          );
        } else {
          await processDocumentMessage(
            env,
            assertDocumentMessage(payload),
            logger,
            metrics,
            msg.attempts,
          );
        }
        msg.ack();
        metrics.queueJob({
          queue: "DOCUMENT_QUEUE",
          jobType:
            "type" in payload && payload.type === "multipage_recovery"
              ? "document_recovery"
              : "document_ingestion",
          status: "succeeded",
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId: payload.traceId,
          requestId: context.requestId,
        });
        logger.info("Document queue message acknowledged", {
          messageId: msg.id,
          jobId: payload.jobId,
          documentId: logDocumentId,
        });
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        if (failure instanceof DocumentJobClaimDeferredError) {
          const delaySeconds = Math.max(
            1,
            Math.ceil((failure.leaseExpiresAt.getTime() - Date.now()) / 1000),
          );
          msg.retry({ delaySeconds });
          metrics.queueJob({
            queue: "DOCUMENT_QUEUE",
            jobType:
              "type" in payload && payload.type === "multipage_recovery"
                ? "document_recovery"
                : "document_ingestion",
            status: "failed",
            durationMs: Date.now() - startedAt,
            attempts: msg.attempts,
            traceId: payload.traceId,
            requestId: context.requestId,
            error: failure.message,
          });
          logger.info("Retrying active document job delivery", {
            jobId: payload.jobId,
            status: failure.currentStatus,
            leaseExpiresAt: failure.leaseExpiresAt.toISOString(),
            delaySeconds,
          });
          return;
        }

        const httpStatus = isHttpError(failure) ? failure.status : undefined;
        const deterministic =
          httpStatus !== undefined && httpStatus >= 400 && httpStatus < 500;

        const db = getWorkerDb(env);
        const [job] = await db
          .select({
            attempts: documentProcessingJobs.attempts,
            maxAttempts: documentProcessingJobs.maxAttempts,
          })
          .from(documentProcessingJobs)
          .where(eq(documentProcessingJobs.id, payload.jobId))
          .limit(1);

        const attempts = job?.attempts ?? msg.attempts;
        const reachedMaxAttempts = job
          ? job.attempts >= job.maxAttempts
          : msg.attempts >= 5;

        if (deterministic || reachedMaxAttempts) {
          try {
            await finalizeJobPayment(
              db,
              payload.jobId,
              "document_ingestion",
              false,
            );
          } catch (finalizeError) {
            const finalizeFailure =
              finalizeError instanceof Error
                ? finalizeError
                : new Error(String(finalizeError));
            logger.error("Failed to finalize document job payment", {
              error: finalizeFailure.message,
              jobId: payload.jobId,
            });
          }

          msg.ack();
          metrics.queueJob({
            queue: "DOCUMENT_QUEUE",
            jobType:
              "type" in payload && payload.type === "multipage_recovery"
                ? "document_recovery"
                : "document_ingestion",
            status: "failed",
            durationMs: Date.now() - startedAt,
            attempts,
            traceId: payload.traceId,
            requestId: context.requestId,
            error: failure.message,
          });
          logger.warn(
            reachedMaxAttempts
              ? "Dropping document job after reaching max attempts"
              : "Dropping document job after non-retryable error",
            {
              error: failure.message,
              jobId: payload.jobId,
              status: httpStatus,
              attempts,
              maxAttempts: job?.maxAttempts ?? 5,
            },
          );
          return;
        }

        await db
          .update(documentProcessingJobs)
          .set({
            status: "queued",
            currentStage: "queued",
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(documentProcessingJobs.id, payload.jobId),
              eq(documentProcessingJobs.status, "failed"),
            ),
          );

        msg.retry({ delaySeconds: 30 });
        metrics.queueJob({
          queue: "DOCUMENT_QUEUE",
          jobType:
            "type" in payload && payload.type === "multipage_recovery"
              ? "document_recovery"
              : "document_ingestion",
          status: "failed",
          durationMs: Date.now() - startedAt,
          attempts,
          traceId: payload.traceId,
          requestId: context.requestId,
          error: failure.message,
        });
        logger.error("Retrying document job after error", {
          error: failure.message,
          jobId: payload.jobId,
        });
      }
    },
  );
}

type DocumentUploadSweepResult = {
  scanned: number;
  requeued: number;
  missingObjects: number;
  failed: number;
};

type StrandedDocumentJobRow = {
  jobId: string;
  documentId: string;
  patientId: string;
  jobPriority: "low" | "standard" | "high";
  traceId: string | null;
  payload: string | null;
  storageKey: string;
  checksum: string;
  contentType: string;
  sizeBytes: number;
  language: string;
  title: string | null;
  documentType: string | null;
  sourceType: string;
  uploadedBy: string | null;
  documentMetadata: string | null;
};

export async function sweepUnenqueuedDocumentJobs(
  env: DocumentWorkerEnv,
  {
    now = new Date(),
    logger,
  }: {
    now?: Date;
    logger?: QueueLogger;
  } = {},
): Promise<DocumentUploadSweepResult> {
  const queue = env.DOCUMENT_QUEUE;
  if (!queue) {
    throw new Error("DOCUMENT_QUEUE binding missing for document upload sweep");
  }

  const db = getWorkerDb(env);
  const r2 = getR2Binding(env);
  const cutoff = new Date(now.getTime() - DOCUMENT_UPLOAD_SWEEP_STALENESS_MS);
  const processingCutoff = new Date(
    now.getTime() - DOCUMENT_PROCESSING_LEASE_MS,
  );
  const rows = await db
    .select({
      jobId: documentProcessingJobs.id,
      documentId: documentProcessingJobs.documentId,
      patientId: documentProcessingJobs.patientId,
      jobPriority: documentProcessingJobs.priority,
      traceId: documentProcessingJobs.traceId,
      payload: documentProcessingJobs.payload,
      storageKey: documents.storageKey,
      checksum: documents.checksum,
      contentType: documents.contentType,
      sizeBytes: documents.sizeBytes,
      language: documents.language,
      title: documents.title,
      documentType: documents.documentType,
      sourceType: documents.sourceType,
      uploadedBy: documents.uploadedBy,
      documentMetadata: documents.metadata,
    })
    .from(documentProcessingJobs)
    .innerJoin(documents, eq(documents.id, documentProcessingJobs.documentId))
    .innerJoin(
      jobPaymentRecords,
      and(
        eq(jobPaymentRecords.jobId, documentProcessingJobs.id),
        eq(jobPaymentRecords.serviceType, "document_ingestion"),
      ),
    )
    .where(
      and(
        eq(documentProcessingJobs.jobType, "ingest"),
        or(
          and(
            eq(documentProcessingJobs.status, "queued"),
            lt(documentProcessingJobs.updatedAt, cutoff),
          ),
          and(
            eq(documentProcessingJobs.status, "processing"),
            or(
              isNull(documentProcessingJobs.startedAt),
              lt(documentProcessingJobs.startedAt, processingCutoff),
            ),
          ),
        ),
        inArray(
          jobPaymentRecords.paymentStatus,
          RECOVERABLE_DOCUMENT_PAYMENT_STATUSES,
        ),
      ),
    )
    .orderBy(asc(documentProcessingJobs.updatedAt))
    .limit(DOCUMENT_UPLOAD_SWEEP_LIMIT);

  const result: DocumentUploadSweepResult = {
    scanned: rows.length,
    requeued: 0,
    missingObjects: 0,
    failed: 0,
  };

  for (const row of rows) {
    const claimed = await claimDocumentJobForSweep(
      db,
      row.jobId,
      cutoff,
      processingCutoff,
      now,
    );
    if (!claimed) {
      continue;
    }

    const object = await r2.head(row.storageKey);
    if (!object) {
      result.missingObjects += 1;
      await markDocumentJobSweepError(
        db,
        row.jobId,
        `R2 object missing: ${row.storageKey}`,
        now,
      );
      logger?.warn("Stranded document job cannot be re-enqueued", {
        jobId: row.jobId,
        documentId: row.documentId,
        storageKey: row.storageKey,
        reason: "r2_object_missing",
      });
      continue;
    }

    try {
      const message = createRecoveredDocumentQueueMessage(row);
      await enqueueDocumentMessage(queue, message);
      await db
        .update(documentProcessingJobs)
        .set({
          queueEnqueuedAt: now,
          queueEnqueueError: null,
          updatedAt: now,
        })
        .where(
          and(
            eq(documentProcessingJobs.id, row.jobId),
            eq(documentProcessingJobs.status, "queued"),
            eq(documentProcessingJobs.updatedAt, now),
          ),
        );
      result.requeued += 1;
      logger?.info("Stranded document job re-enqueued", {
        jobId: row.jobId,
        documentId: row.documentId,
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      result.failed += 1;
      await markDocumentJobSweepError(db, row.jobId, failure.message, now);
      logger?.error("Failed to re-enqueue stranded document job", {
        jobId: row.jobId,
        documentId: row.documentId,
        error: failure.message,
      });
    }
  }

  return result;
}

async function claimDocumentJobForSweep(
  db: ReturnType<typeof getWorkerDb>,
  jobId: string,
  queuedCutoff: Date,
  processingCutoff: Date,
  now: Date,
): Promise<boolean> {
  const updated = await db
    .update(documentProcessingJobs)
    .set({
      status: "queued",
      startedAt: null,
      queueEnqueuedAt: null,
      queueEnqueueError: "document upload sweep claimed job for enqueue",
      updatedAt: now,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, jobId),
        or(
          and(
            eq(documentProcessingJobs.status, "queued"),
            lt(documentProcessingJobs.updatedAt, queuedCutoff),
          ),
          and(
            eq(documentProcessingJobs.status, "processing"),
            or(
              isNull(documentProcessingJobs.startedAt),
              lt(documentProcessingJobs.startedAt, processingCutoff),
            ),
          ),
        ),
      ),
    )
    .returning({ id: documentProcessingJobs.id });

  return updated.length > 0;
}

async function markDocumentJobSweepError(
  db: ReturnType<typeof getWorkerDb>,
  jobId: string,
  error: string,
  now: Date,
) {
  await db
    .update(documentProcessingJobs)
    .set({
      queueEnqueuedAt: null,
      queueEnqueueError: error,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, jobId));
}

function createRecoveredDocumentQueueMessage(
  row: StrandedDocumentJobRow,
): DocumentQueueMessage {
  const payload = parseJsonObject(row.payload);
  const contentType = getString(payload.contentType) ?? row.contentType;
  const ingestStrategy =
    getIngestStrategy(payload.ingestStrategy) ??
    resolveGeminiIngestStrategy(contentType);

  if (!ingestStrategy) {
    throw new Error(`Unsupported document content type: ${contentType}`);
  }

  const metadata = parseJsonObject(row.documentMetadata);
  if (row.title) metadata.title = row.title;
  if (row.documentType) metadata.documentType = row.documentType;
  if (row.uploadedBy) metadata.uploadedBy = row.uploadedBy;
  metadata.sourceType = row.sourceType;

  return createDocumentQueueMessage({
    jobId: row.jobId,
    documentId: row.documentId,
    patientId: row.patientId,
    storageKey: row.storageKey,
    checksum: getString(payload.checksum) ?? row.checksum,
    checksumAlgorithm: "sha256",
    contentType,
    sizeBytes: row.sizeBytes,
    ingestStrategy,
    priority: row.jobPriority === "high" ? "high" : "standard",
    language: row.language,
    traceId: row.traceId ?? crypto.randomUUID(),
    metadata,
  });
}

function parseJsonObject(value: string | null): Record<string, unknown> {
  if (!value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? { ...(parsed as Record<string, unknown>) }
      : {};
  } catch {
    return {};
  }
}

function getString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function getIngestStrategy(value: unknown): GeminiIngestStrategy | null {
  return value === "gemini_pdf" || value === "gemini_image" ? value : null;
}

async function handleScheduled(
  event: ScheduledEvent,
  env: DocumentWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "doc-worker",
    new Request("https://scheduled.internal/doc"),
    env,
    execution,
  );
  const logger = context.logger.child({
    channel: "scheduled",
    cron: event.cron,
  });
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "doc",
    logger,
  });
  const startedAt = Date.now();

  try {
    const sweep = await sweepUnenqueuedDocumentJobs(env, {
      now: new Date(event.scheduledTime),
      logger,
    });
    metrics.record("doc.upload_enqueue_sweep", {
      dims: { status: "succeeded" },
      values: {
        durationMs: Date.now() - startedAt,
        scanned: sweep.scanned,
        requeued: sweep.requeued,
        missingObjects: sweep.missingObjects,
        failed: sweep.failed,
      },
      traceId: context.traceId,
      requestId: context.requestId,
    });

    logger.info("Document upload enqueue sweep completed", sweep);
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    metrics.record("doc.upload_enqueue_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: failure.message,
    });
    logger.error("Document upload enqueue sweep failed", {
      error: failure.message,
      stack: failure.stack,
    });
    throw failure;
  }

  try {
    const snapshotStartedAt = Date.now();
    const snapshotSweep = await repairPendingPatientSnapshots(env, logger);
    metrics.record("doc.snapshot_refresh_sweep", {
      dims: { status: snapshotSweep.failed > 0 ? "partial" : "succeeded" },
      values: {
        durationMs: Date.now() - snapshotStartedAt,
        ...snapshotSweep,
      },
      traceId: context.traceId,
      requestId: context.requestId,
    });
    logger.info("Patient snapshot refresh sweep completed", snapshotSweep);
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    metrics.record("doc.snapshot_refresh_sweep", {
      dims: { status: "failed" },
      traceId: context.traceId,
      requestId: context.requestId,
      error: failure.message,
    });
    logger.error("Patient snapshot refresh sweep failed", {
      error: failure.message,
      stack: failure.stack,
    });
  }
}

export default {
  async fetch(
    request: Request,
    env: DocumentWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext("doc-worker", request, env, execution);
    return composedFetchHandler(context);
  },
  async queue(
    batch: MessageBatch<DocumentQueueEnvelope>,
    env: DocumentWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },
  async scheduled(
    event: ScheduledEvent,
    env: DocumentWorkerEnv,
    execution: ExecutionContext,
  ) {
    const sweep = handleScheduled(event, env, execution);
    execution.waitUntil(sweep);
    await sweep;
  },
};
