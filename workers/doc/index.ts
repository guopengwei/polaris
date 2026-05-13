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
  createLlmJobQueueMessage,
  type DocumentQueueEnvelope,
  type DocumentQueueMessage,
  enqueueAiMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { type RouteContext, Router } from "@workers/shared/router";
import { and, desc, eq, or, sql } from "drizzle-orm";
import {
  aiTasks,
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  llmJobs,
  timelineEvents,
} from "~/lib/database/schema";
import type { ChunkManifestEntry } from "~/lib/documents/chunking";
import {
  type GeminiIngestStrategy,
  resolveGeminiIngestStrategy,
} from "~/lib/documents/ingest-strategy";
import {
  extractStructuredInsights,
  type PatientExtractionContext,
  type StructuredExtractionResult,
} from "~/lib/documents/structured-extraction";
import {
  persistStructuredData,
  StructuredPersistenceError,
} from "~/lib/services/document-structured-data.server";
import { processDocumentRecoveryMessage } from "./recovery";

export type DocumentWorkerEnv = WorkerEnv & {
  AI_QUEUE?: Queue;
};

type DocContext = WorkerContext<DocumentWorkerEnv>;
type DocRouteContext = RouteContext<DocumentWorkerEnv>;
type InsertDocumentInsight = typeof documentInsights.$inferInsert;
type InsertAiTask = typeof aiTasks.$inferInsert;

type QueueLogger = ReturnType<typeof contextLoggerFactory>;

type DocumentIngestionResult = {
  summary: string;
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
  errorMessage?: string;
};

const router = new Router<DocumentWorkerEnv>();

const DEFAULT_QUEUE_CONCURRENCY = 3;
const MAX_QUEUE_CONCURRENCY = 10;
const DEFAULT_STRUCTURED_ATTEMPTS = 3;
const DEFAULT_STRUCTURED_BACKOFF_MS = 500;
const DEFAULT_STRUCTURED_BACKOFF_MAX_MS = 5_000;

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

function normaliseToIsoDate(value: unknown): string | null {
  if (value == null) {
    return null;
  }
  const date =
    value instanceof Date
      ? value
      : typeof value === "number"
        ? new Date(value)
        : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

async function isLatestJobForDocument(
  db: ReturnType<typeof getWorkerDb>,
  documentId: string,
  jobId: string,
): Promise<boolean> {
  const [latestJob] = await db
    .select({
      id: documentProcessingJobs.id,
      queuedAt: documentProcessingJobs.queuedAt,
    })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.documentId, documentId))
    .orderBy(desc(documentProcessingJobs.queuedAt))
    .limit(1);

  return !latestJob?.id || latestJob.id === jobId;
}

async function computeSha256Hex(
  data: ArrayBuffer | Uint8Array,
): Promise<string> {
  const buffer = data instanceof Uint8Array ? data : new Uint8Array(data);
  let arrayBuffer: ArrayBuffer;
  if (buffer.buffer instanceof ArrayBuffer) {
    if (
      buffer.byteOffset === 0 &&
      buffer.byteLength === buffer.buffer.byteLength
    ) {
      arrayBuffer = buffer.buffer;
    } else {
      arrayBuffer = buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      );
    }
  } else {
    const copy = new Uint8Array(buffer.byteLength);
    copy.set(buffer);
    arrayBuffer = copy.buffer;
  }
  const digest = await crypto.subtle.digest("SHA-256", arrayBuffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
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

function normaliseText(input: string): string {
  return input.replace(/\r\n/gu, "\n").trim();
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

async function hasExistingStructuredData(
  db: ReturnType<typeof getWorkerDb>,
  documentId: string,
): Promise<boolean> {
  const [timelineCount, biomarkerCount, entityCount] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId))
      .limit(1),
    db
      .select({ count: sql<number>`count(*)` })
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId))
      .limit(1),
    db
      .select({ count: sql<number>`count(*)` })
      .from(documentEntities)
      .where(eq(documentEntities.documentId, documentId))
      .limit(1),
  ]);

  return (
    (timelineCount[0]?.count ?? 0) > 0 ||
    (biomarkerCount[0]?.count ?? 0) > 0 ||
    (entityCount[0]?.count ?? 0) > 0
  );
}

async function fetchPatientExtractionContext(
  db: ReturnType<typeof getWorkerDb>,
  patientId: string,
): Promise<PatientExtractionContext> {
  const [existingBiomarkers, existingTimeline] = await Promise.all([
    db
      .select({
        biomarker: biomarkerResults.biomarker,
        observedAt: biomarkerResults.observedAt,
      })
      .from(biomarkerResults)
      .where(eq(biomarkerResults.patientId, patientId))
      .orderBy(desc(biomarkerResults.observedAt))
      .limit(100),
    db
      .select({
        eventType: timelineEvents.eventType,
        eventDate: timelineEvents.eventDate,
        title: timelineEvents.title,
      })
      .from(timelineEvents)
      .where(eq(timelineEvents.patientId, patientId))
      .orderBy(desc(timelineEvents.eventDate))
      .limit(50),
  ]);

  return {
    biomarkerSignatures: existingBiomarkers.map((b) => ({
      name: b.biomarker,
      date: b.observedAt,
    })),
    timelineSignatures: existingTimeline.map((t) => ({
      type: t.eventType,
      date: t.eventDate,
      title: t.title,
    })),
  };
}

async function extractStructuredInsightsWithRetry(
  params: {
    apiKey: string;
    documentTitle: string | null;
    documentText: string;
    language?: string;
    fallbackDate?: string | null;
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

async function createChunkManifest(
  documentId: string,
  text: string,
  chunkSize = 2_000,
  overlap = 200,
): Promise<ChunkManifestEntry[]> {
  const manifest: ChunkManifestEntry[] = [];
  if (!text) {
    return manifest;
  }

  const content = normaliseText(text);
  const encoder = new TextEncoder();
  let index = 0;
  let start = 0;

  while (start < content.length) {
    const end = Math.min(start + chunkSize, content.length);
    const chunkText = content.slice(start, end);
    const checksum = await computeSha256Hex(encoder.encode(chunkText));
    manifest.push({
      id: `${documentId}::${index}`,
      index,
      checksum,
      start,
      end,
      preview: chunkText.slice(0, 160).trim(),
      tokenEstimate: Math.ceil(chunkText.length / 4),
    });
    index += 1;
    if (end >= content.length) {
      break;
    }
    start = Math.max(end - overlap, start + 1);
  }
  return manifest;
}

async function ingestDocumentContent(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  documentTitle: string | null,
  logger: QueueLogger,
): Promise<DocumentIngestionResult> {
  const language = normalizeQueueLanguage(message.language);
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
      extractedText: sanitizedMarkdown,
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
        },
        needsManualReview: true,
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

  const isLatest = await isLatestJobForDocument(
    db,
    message.documentId,
    message.jobId,
  );

  await db
    .update(documentProcessingJobs)
    .set({
      status: "failed",
      lastError: error.message,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));

  // Avoid clobbering document status if a newer job is active/completed.
  if (isLatest) {
    await db
      .update(documents)
      .set({ status: "failed", updatedAt: now })
      .where(eq(documents.id, message.documentId));
  }
}

async function markJobNeedsManualReview(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  reason: string,
) {
  const db = getWorkerDb(env);
  const now = new Date();

  const isLatest = await isLatestJobForDocument(
    db,
    message.documentId,
    message.jobId,
  );

  await db
    .update(documentProcessingJobs)
    .set({
      status: "needs_manual_review",
      lastError: reason,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));

  if (isLatest) {
    await db
      .update(documents)
      .set({ status: "manual_review", updatedAt: now })
      .where(eq(documents.id, message.documentId));
  }
}

async function markJobSuperseded(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  newerJobId: string,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db
    .update(documents)
    .set({ status: "pending", updatedAt: now })
    .where(eq(documents.id, message.documentId));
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
        ? JSON.stringify(ingestion.extractionMetadata)
        : null,
      insightMetadata: JSON.stringify({ skipped: "stale_job" }),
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

  const insight: InsertDocumentInsight = {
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
      ? JSON.stringify(ingestion.extractionMetadata)
      : null,
    insightMetadata: JSON.stringify(insightMetadata),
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
        insightMetadata: insight.insightMetadata,
        extractedText: insight.extractedText,
        markdown: insight.markdown,
        extractionMethod: insight.extractionMethod,
        extractionMetadata: insight.extractionMetadata,
        tokenCount: insight.tokenCount,
        updatedAt: now,
      },
    });

  return insight;
}

async function completeJob(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  attempts: number,
  isLatestForDocument?: boolean,
) {
  const db = getWorkerDb(env);
  const now = new Date();

  const isLatest =
    typeof isLatestForDocument === "boolean"
      ? isLatestForDocument
      : await isLatestJobForDocument(db, message.documentId, message.jobId);

  if (isLatest) {
    await db
      .update(documents)
      .set({ status: "ready", updatedAt: now })
      .where(eq(documents.id, message.documentId));
  }

  await db
    .update(documentProcessingJobs)
    .set({
      status: "completed",
      currentStage: "completed",
      attempts,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));

  await finalizeJobPayment(db, message.jobId, "document_ingestion", true);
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
  const llmMessage = createLlmJobQueueMessage({
    jobId: resolvedTaskId,
    worker: "ai",
    jobType: task.taskType,
    phase: "default",
    attempt: 0,
    traceId: message.traceId,
  });
  const messageTraceId = runtimeV2Enabled
    ? llmMessage.traceId
    : aiMessage.traceId;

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
      await queue.send(llmMessage);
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
          status: "failed",
          lastError: failure.message,
          updatedAt: failureTime,
        })
        .where(eq(aiTasks.id, resolvedTaskId));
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
  let manualReviewReason: string | null = null;
  const processingStartedAt = Date.now();

  jobLogger.info("Starting document ingestion job", {
    storageKey: message.storageKey,
    priority: message.priority,
    queuedAt: message.queuedAt,
  });

  const [existingJob] = await db
    .select({
      status: documentProcessingJobs.status,
      currentStage: documentProcessingJobs.currentStage,
    })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.id, message.jobId))
    .limit(1);

  if (existingJob?.status === "completed") {
    const superseded = existingJob.currentStage === "superseded";
    await finalizeJobPayment(
      db,
      message.jobId,
      "document_ingestion",
      !superseded,
    );
    jobLogger.info("Skipping already-completed document job", {
      currentStage: existingJob.currentStage,
      superseded,
    });
    return;
  }

  if (existingJob?.status === "needs_manual_review") {
    await finalizeJobPayment(db, message.jobId, "document_ingestion", true);
    jobLogger.info("Skipping document job already marked for manual review");
    return;
  }

  if (existingJob?.status === "canceled") {
    await finalizeJobPayment(db, message.jobId, "document_ingestion", false);
    jobLogger.info("Skipping canceled document job");
    return;
  }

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

  await db
    .update(documents)
    .set({ status: "processing", updatedAt: now })
    .where(eq(documents.id, message.documentId));

  const [job] = await db
    .select({ attempts: documentProcessingJobs.attempts })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.id, message.jobId))
    .limit(1);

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

    const [latestJob] = await db
      .select({
        id: documentProcessingJobs.id,
        queuedAt: documentProcessingJobs.queuedAt,
      })
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.documentId, message.documentId))
      .orderBy(desc(documentProcessingJobs.queuedAt))
      .limit(1);
    if (latestJob?.id && latestJob.id !== message.jobId) {
      jobLogger.warn("Skipping stale ingestion job in favor of newer job", {
        latestJobId: latestJob.id,
        thisJobId: message.jobId,
        documentId: message.documentId,
      });
      await markJobSuperseded(env, message, latestJob.id);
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

    if (shouldUpdateDocType && resolvedDocumentType) {
      await db
        .update(documents)
        .set({
          documentType: resolvedDocumentType,
          updatedAt: new Date(),
        })
        .where(eq(documents.id, message.documentId));
    }

    let structured: StructuredExtractionResult | null = null;
    if (!ingestion.needsManualReview) {
      const structuredInput =
        ingestion.markdown ?? ingestion.extractedText ?? "";
      const fallbackObservedAt = normaliseToIsoDate(
        document.uploadedAt ?? document.createdAt ?? null,
      );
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
            manualReviewReason =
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

            const existingContext = await fetchPatientExtractionContext(
              db,
              message.patientId,
            );

            structured = await extractStructuredInsightsWithRetry(
              {
                apiKey,
                documentTitle: document.title ?? null,
                documentText: structuredInput,
                language: jobLanguage,
                fallbackDate: fallbackObservedAt,
                existingContext,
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
            });

            if (
              structured.entities.diagnoses.length === 0 &&
              structured.entities.treatments.length === 0 &&
              structured.entities.medications.length === 0 &&
              structured.biomarkers.length === 0 &&
              structured.timelineEvents.length === 0
            ) {
              const hadExistingStructured = await hasExistingStructuredData(
                db,
                message.documentId,
              );
              if (hadExistingStructured) {
                manualReviewReason =
                  "Structured extraction returned no structured data; existing timeline/biomarkers preserved for manual review.";
                structured = null; // Avoid wiping existing structured rows
              }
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
    await upsertDocumentInsight(env, message, document, ingestion, structured);
    if (ingestion.needsManualReview) {
      recordExtractionMetric(metrics, message, "manual_review", {
        strategy: ingestion.extractionMethod ?? message.ingestStrategy,
        extractionMethod: ingestion.extractionMethod,
        sizeBytes: message.sizeBytes,
        error: ingestion.errorMessage,
      });
      await markJobNeedsManualReview(
        env,
        message,
        ingestion.errorMessage ?? "Gemini extraction failed",
      );
      await finalizeJobPayment(db, message.jobId, "document_ingestion", true);
      jobLogger.warn("Document marked for manual review", {
        reason: ingestion.errorMessage,
      });
      return;
    }
    if (manualReviewReason) {
      recordExtractionMetric(metrics, message, "manual_review", {
        strategy: ingestion.extractionMethod ?? message.ingestStrategy,
        extractionMethod: ingestion.extractionMethod,
        sizeBytes: message.sizeBytes,
        error: manualReviewReason,
      });
      await markJobNeedsManualReview(env, message, manualReviewReason);
      await finalizeJobPayment(db, message.jobId, "document_ingestion", true);
      jobLogger.warn("Document marked for manual review", {
        reason: manualReviewReason,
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

    const isLatest = await isLatestJobForDocument(
      db,
      message.documentId,
      message.jobId,
    );

    await completeJob(env, message, job?.attempts ?? 1, isLatest);
    if (isLatest) {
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

    // Patient context snapshot is now built on-demand by LLM services
    // when they call ensureLatestSnapshot() - no eager generation needed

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
          await processDocumentRecoveryMessage(env, payload, logger, metrics);
        } else {
          await processDocumentMessage(
            env,
            assertDocumentMessage(payload),
            logger,
            metrics,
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
};
