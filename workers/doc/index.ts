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
  type DocumentQueueEnvelope,
  type DocumentQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { type RouteContext, Router } from "@workers/shared/router";
import { and, asc, desc, eq, inArray, lt, or, sql } from "drizzle-orm";
import {
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
} from "~/lib/database/schema";
import {
  computeSha256Hex,
  createChunkManifest,
} from "~/lib/documents/chunking";
import { extractionHold } from "~/lib/documents/extraction-disposition";
import { resolveGeminiIngestStrategy } from "~/lib/documents/ingest-strategy";
import type { ManualReviewReason } from "~/lib/documents/manual-review";
import {
  type DocumentOperationObserver,
  measureDocumentOperation,
} from "~/lib/documents/processing-metrics";
import { stageReviewCandidates } from "~/lib/documents/review-candidates";
import {
  type DateFallback,
  extractStructuredInsights,
  type PatientExtractionContext,
  resolveStructuredDateFallback,
  STRUCTURED_DOCUMENT_MODEL,
  type StructuredExtractionResult,
} from "~/lib/documents/structured-extraction";
import { cleanDocumentStageCandidates } from "~/lib/services/artifact-deletion.server";
import { runWithConcurrencyLimit } from "~/lib/services/bounded-concurrency";
import {
  type DocumentAttempt,
  DocumentAttemptFailure,
  scopeDocumentAttempt,
} from "./attempt";
import { reuseDateTranscription } from "./date-transcription";
import {
  ensureDocumentExecution,
  reconcileDocumentExecutions,
} from "./dispatch";
import { createSweepQueueMessage } from "./execution-message";
import {
  failDocumentAttempt,
  finalizeDocumentAttempt,
  markJobSuperseded,
  recordExtractionMetric,
} from "./finalization";
import type { DocumentIngestionResult } from "./insight-publication";
import {
  claimDocumentJobForProcessing,
  DocumentJobClaimDeferredError,
  expiredDocumentQueueClaim,
  startDocumentQueueHeartbeat,
} from "./job-claim";
import { verifiedNativePdf } from "./native-pdf";
import {
  isPhiAiProcessingApproved,
  PHI_AI_PROCESSING_BLOCKED_DETAIL,
} from "./phi-processing";
import { repairWorkflowPublications } from "./publication-repair";
import { processDocumentRecoveryMessage } from "./recovery";
import { repairPendingPatientSnapshots } from "./snapshot-refresh";
import { documentStages } from "./stage-receipts";
import { getLatestDocumentJobId, writeLatestDocumentStatus } from "./status";

export type DocumentWorkerEnv = WorkerEnv & {
  DOCUMENT_QUEUE?: Queue;
  AI_QUEUE?: Queue;
  CASE_REFRESH_QUEUE?: Queue;
};

type DocContext = WorkerContext<DocumentWorkerEnv>;
type DocRouteContext = RouteContext<DocumentWorkerEnv>;

type QueueLogger = ReturnType<typeof contextLoggerFactory>;

const router = new Router<DocumentWorkerEnv>();

const DEFAULT_QUEUE_CONCURRENCY = 3;
const MAX_QUEUE_CONCURRENCY = 10;
const DEFAULT_STRUCTURED_ATTEMPTS = 3;
const DEFAULT_STRUCTURED_BACKOFF_MS = 500;
const DEFAULT_STRUCTURED_BACKOFF_MAX_MS = 5_000;
const DOCUMENT_UPLOAD_SWEEP_STALENESS_MS = 60_000;
const DOCUMENT_UPLOAD_SWEEP_LIMIT = 25;
const DOCUMENT_SOURCE_MISSING_CHECKS = 3;
const SOURCE_MISSING_TERMINAL = "document_source_missing_reupload_required";
const SOURCE_MISSING_PROGRESS = "R2 object missing: confirmed checks=";
const RECOVERABLE_DOCUMENT_PAYMENT_STATUSES = [
  "free_admin",
  "free_trial",
  "free_upgrade",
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
    stages?: ReturnType<typeof documentStages>;
    observe?: DocumentOperationObserver;
    attempt?: number;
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
      const result = await extractStructuredInsights({
        ...params,
        attempt: params.attempt ?? attempt,
      });
      logger.info("Structured extraction attempt completed", {
        attempt,
        durationMs: Date.now() - startedAt,
      });
      return result;
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      if (params.stages) throw failure;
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
  stages?: ReturnType<typeof documentStages>,
  native?: { fallbackDate: DateFallback | null },
  observe?: DocumentOperationObserver,
  reuseForConfirmedDate = false,
  sourceVersion = 1,
): Promise<
  DocumentIngestionResult & { nativeFacts?: StructuredExtractionResult }
> {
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
  if (
    stages &&
    native &&
    env.GEMINI_API_KEY &&
    message.contentType === "application/pdf"
  ) {
    const source = await verifiedNativePdf(buffer);
    if (source) {
      const facts = await extractStructuredInsights({
        apiKey: env.GEMINI_API_KEY,
        documentTitle,
        documentText: source,
        language,
        stages,
        observe,
        nativeSource: true,
        fallbackDate: native.fallbackDate,
      });
      const display = facts.presentation;
      if (!display) throw new Error("document_native_presentation_missing");
      const chunks = await createChunkManifest(
        message.documentId,
        display.markdown,
      );
      return {
        summary: display.summary,
        documentType: display.documentType,
        documentTypeModel: STRUCTURED_DOCUMENT_MODEL,
        documentTypeSource: "inline",
        markdown: display.markdown,
        extractedText: display.markdown,
        structuredSourceText: source,
        chunkManifest: chunks,
        tokenCount: chunks.reduce((sum, c) => sum + c.tokenEstimate, 0),
        extractionMethod: strategy,
        extractionMetadata: {
          policy: "native-pilot-v1",
          source: "native_pdf",
          model: STRUCTURED_DOCUMENT_MODEL,
        },
        needsManualReview: false,
        nativeFacts: facts,
      };
    }
  }
  const mimeType = normaliseContentType(message.contentType);
  try {
    const transcribe = async () => {
      const result = await generateGeminiMarkdown({
        observe,
        stages,
        buffer,
        documentTitle,
        mimeType,
        ingestStrategy: strategy,
        language,
        logger,
        providerMode: stages ? "google" : genaiConfig.mode,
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
      const { rawResponse: _raw, ...output } = result;
      return output;
    };
    const input = JSON.stringify([
      computedChecksum,
      language,
      documentTitle,
      mimeType,
      strategy,
      sourceVersion,
    ]);
    const prior = reuseForConfirmedDate
      ? await reuseDateTranscription(env, message, input)
      : null;
    const gemini =
      prior ??
      (stages
        ? await stages.checkpoint("transcription", 0, input, transcribe)
        : await transcribe());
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
    if (stages) throw error;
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

export async function processDocumentMessage(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  logger: QueueLogger,
  metrics: MetricsDispatcher,
  deliveryAttempts = 0,
  workflow?: {
    attempt: number;
    generation: number;
    deadline: number;
    nativePilot: boolean;
  },
): Promise<void> {
  let db = getWorkerDb(env);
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

  const beforeClaim = await db.query.documents.findFirst({
    columns: { statusVersion: true },
    where: eq(documents.id, message.documentId),
  });
  const claim = workflow
    ? { claimed: true, attempts: workflow.attempt }
    : await claimDocumentJobForProcessing(
        db,
        message,
        deliveryAttempts,
        now,
        jobLogger,
      );
  if (!claim.claimed) {
    return;
  }

  const owner: DocumentAttempt = {
    ...message,
    workflowGeneration: workflow?.generation,
    expectedAttempt: claim.attempts,
    expectedDocumentRevision: workflow ? 1 : (beforeClaim?.statusVersion ?? -1),
  };
  const stopHeartbeat = workflow
    ? undefined
    : startDocumentQueueHeartbeat(db, owner, jobLogger);
  db = scopeDocumentAttempt(db, owner, true, "processing");

  try {
    const started =
      workflow ||
      (await writeLatestDocumentStatus(db, {
        documentId: message.documentId,
        jobId: message.jobId,
        status: "processing",
        expectedAttempt: claim.attempts,
        expectedStatusVersion: owner.expectedDocumentRevision,
        now,
      }));
    if (!started) {
      const latest = await getLatestDocumentJobId(db, message.documentId);
      if (latest && latest !== message.jobId)
        await markJobSuperseded(env, owner, latest);
      return;
    }
    if (!workflow)
      owner.expectedDocumentRevision =
        (owner.expectedDocumentRevision ?? -1) + 1;
    db = scopeDocumentAttempt(getWorkerDb(env), owner, true, "processing");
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
      await markJobSuperseded(env, owner, latestJobId);
      return;
    }

    if (
      workflow &&
      (document.status !== "processing" || document.statusVersion !== 1)
    )
      throw new Error("document_revision_changed");
    const ingestionStartedAt = Date.now();
    const stages = workflow
      ? documentStages(env, owner, workflow.generation, workflow.deadline)
      : undefined;
    const confirmedDate = await resolveConfirmedClinicalDate(db, message);
    const fallbackDate =
      confirmedDate ??
      resolveStructuredDateFallback({
        documentTitle: document.title ?? null,
        // Upload time is provenance, never a clinical observation date.
        uploadDate: null,
      });
    const observe: DocumentOperationObserver = (sample) =>
      metrics.record("doc.processing_stage", {
        dims: {
          stage: sample.stage,
          model: sample.model,
          outcome: sample.outcome,
          engine: workflow ? "workflow" : "queue",
          contentType: message.contentType,
        },
        values: {
          durationMs: sample.durationMs,
          attempt: workflow?.attempt ?? sample.attempt,
        },
        requestId: message.jobId,
        traceId: message.traceId,
      });
    if (isPhiAiProcessingApproved(env)) {
      await db
        .update(documentProcessingJobs)
        .set({
          firstWorkAt: sql`coalesce(${documentProcessingJobs.firstWorkAt}, ${Date.now()})`,
        })
        .where(eq(documentProcessingJobs.id, message.jobId));
    }
    let ingestion = await ingestDocumentContent(
      env,
      message,
      document.title ?? null,
      jobLogger,
      stages,
      workflow?.nativePilot ? { fallbackDate } : undefined,
      observe,
      Boolean(confirmedDate),
      document.version,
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
      if (!structuredInput.trim()) {
        manualReviewReason = "empty_structured_results";
        manualReviewDetail =
          "The provider returned no clinical text to validate.";
      } else {
        await db
          .update(documentProcessingJobs)
          .set({
            currentStage: "gemini_extraction",
            updatedAt: new Date(),
          })
          .where(eq(documentProcessingJobs.id, message.jobId));

        try {
          if (!apiKey) {
            if (workflow)
              throw new Error("document_provider_credentials_missing");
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
            await db
              .update(documentProcessingJobs)
              .set({
                currentStage: "structured_extraction",
                updatedAt: new Date(),
              })
              .where(eq(documentProcessingJobs.id, message.jobId));

            structured =
              ingestion.nativeFacts ??
              (await extractStructuredInsightsWithRetry(
                {
                  apiKey,
                  documentTitle: document.title ?? null,
                  documentText: structuredInput,
                  observe,
                  attempt: workflow?.attempt,
                  stages,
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
              ));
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
              labOccurrences: structured.labOccurrences,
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

            const hold = extractionHold(structured);
            if (hold) {
              ingestion.extractionMetadata.reviewCandidates =
                stageReviewCandidates(structured);
              manualReviewReason = hold.reason;
              manualReviewDetail = hold.detail;
              structured = null;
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
    const result = await measureDocumentOperation(
      observe,
      "publication",
      "none",
      claim.attempts,
      () =>
        finalizeDocumentAttempt({
          env,
          message,
          owner,
          ingestion,
          structured,
          terminalDocumentType,
          jobLanguage,
          jobLogger,
          metrics,
        }),
    );
    if (result === "completed") {
      jobLogger.info("Document ingestion completed", {
        chunks: ingestion.chunkManifest.length,
        tokenCount: ingestion.tokenCount,
        processingDurationMs: Date.now() - processingStartedAt,
      });
    }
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
    if (workflow) throw failure;
    await failDocumentAttempt(env, owner, failure);
  } finally {
    await stopHeartbeat?.();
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
        const attemptFailure =
          error instanceof DocumentAttemptFailure ? error : null;
        const failure =
          attemptFailure?.failure ??
          (error instanceof Error ? error : new Error(String(error)));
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

        const db = attemptFailure
          ? scopeDocumentAttempt(
              getWorkerDb(env),
              attemptFailure.owner,
              true,
              "failed",
            )
          : getWorkerDb(env);
        const [job] = await db
          .select({
            attempts: documentProcessingJobs.attempts,
            status: documentProcessingJobs.status,
            maxAttempts: documentProcessingJobs.maxAttempts,
          })
          .from(documentProcessingJobs)
          .where(eq(documentProcessingJobs.id, payload.jobId))
          .limit(1);

        // A failed claim or settlement has no owned processing failure to refund.
        if (job && !attemptFailure) {
          logger.warn("Retrying document job reconciliation", {
            jobId: payload.jobId,
          });
          msg.retry({ delaySeconds: 30 });
          return;
        }
        if (
          attemptFailure &&
          (job?.attempts !== attemptFailure.owner.expectedAttempt ||
            job.status !== "failed")
        ) {
          msg.ack();
          return;
        }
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
            completedAt: null,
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
  const rows = await db
    .select({
      jobId: documentProcessingJobs.id,
      jobType: documentProcessingJobs.jobType,
      status: documentProcessingJobs.status,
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
        inArray(documentProcessingJobs.jobType, [
          "ingest",
          "recover_multipage_report",
        ]),
        eq(documentProcessingJobs.executionEngine, "queue"),
        or(
          and(
            eq(documentProcessingJobs.status, "queued"),
            lt(documentProcessingJobs.updatedAt, cutoff),
          ),
          expiredDocumentQueueClaim(now),
          and(
            eq(documentProcessingJobs.status, "failed"),
            eq(documentProcessingJobs.lastError, SOURCE_MISSING_TERMINAL),
            inArray(jobPaymentRecords.paymentStatus, [
              "reserved",
              "free_trial",
            ]),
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
    let sweepAttempt: number | undefined;
    try {
      if (row.status === "failed") {
        // Recovers interruption after terminal state but before refund claim.
        await finalizeJobPayment(db, row.jobId, "document_ingestion", false);
        continue;
      }
      const claim = await claimDocumentJobForSweep(db, row.jobId, cutoff, now);
      if (!claim) continue;
      sweepAttempt = claim.attempts;

      let object: R2Object | null;
      try {
        object = await r2.head(row.storageKey);
      } catch {
        result.failed += 1;
        await markDocumentJobSweepError(
          db,
          row.jobId,
          sweepAttempt,
          "document_source_read_unavailable",
          now,
        );
        logger?.warn("Document source lookup temporarily unavailable", {
          jobId: row.jobId,
        });
        continue;
      }
      if (!object) {
        result.missingObjects += 1;
        const previous = claim.queueEnqueueError;
        const misses = previous?.startsWith(SOURCE_MISSING_PROGRESS)
          ? Number(previous.slice(SOURCE_MISSING_PROGRESS.length)) || 0
          : 0;
        if (misses + 1 < DOCUMENT_SOURCE_MISSING_CHECKS) {
          await markDocumentJobSweepError(
            db,
            row.jobId,
            sweepAttempt,
            `${SOURCE_MISSING_PROGRESS}${misses + 1}`,
            now,
          );
          continue;
        }
        const [closed] = await db
          .update(documentProcessingJobs)
          // The exhausted interruption trigger projects this to the latest
          // document/recovery batch in the same transaction.
          .set({
            status: "failed",
            currentStage: "processing_interrupted",
            attempts: sql`${documentProcessingJobs.maxAttempts}`,
            lastError: SOURCE_MISSING_TERMINAL,
            queueEnqueueError: SOURCE_MISSING_TERMINAL,
            completedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(documentProcessingJobs.id, row.jobId),
              eq(documentProcessingJobs.status, "queued"),
              eq(documentProcessingJobs.executionEngine, "queue"),
              eq(documentProcessingJobs.attempts, sweepAttempt),
              eq(documentProcessingJobs.updatedAt, now),
              sql`EXISTS (SELECT 1 FROM documents d WHERE d.id=${row.documentId} AND d.storage_key=${row.storageKey})`,
            ),
          )
          .returning({ id: documentProcessingJobs.id });
        if (closed) {
          await finalizeJobPayment(db, row.jobId, "document_ingestion", false);
          logger?.warn(
            "Document source confirmed missing; re-upload is required",
            {
              jobId: row.jobId,
            },
          );
        }
        continue;
      }

      const message = createSweepQueueMessage(row);
      await ensureDocumentExecution(env, row.jobId, { queue, message });
      await db
        .update(documentProcessingJobs)
        .set({
          queueEnqueuedAt: now,
          firstDispatchAt: sql`coalesce(${documentProcessingJobs.firstDispatchAt}, ${now.getTime()})`,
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
      if (sweepAttempt !== undefined) {
        await markDocumentJobSweepError(
          db,
          row.jobId,
          sweepAttempt,
          "document_sweep_execution_unconfirmed",
          now,
        ).catch(() => undefined);
      }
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
  now: Date,
) {
  const [updated] = await db
    .update(documentProcessingJobs)
    .set({
      status: "queued",
      startedAt: null,
      queueLeaseExpiresAt: null,
      queueEnqueuedAt: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, jobId),
        eq(documentProcessingJobs.executionEngine, "queue"),
        or(
          and(
            eq(documentProcessingJobs.status, "queued"),
            lt(documentProcessingJobs.updatedAt, queuedCutoff),
          ),
          expiredDocumentQueueClaim(now),
        ),
      ),
    )
    .returning({
      attempts: documentProcessingJobs.attempts,
      queueEnqueueError: documentProcessingJobs.queueEnqueueError,
    });

  return updated;
}

async function markDocumentJobSweepError(
  db: ReturnType<typeof getWorkerDb>,
  jobId: string,
  expectedAttempt: number,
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
    .where(
      and(
        eq(documentProcessingJobs.id, jobId),
        eq(documentProcessingJobs.status, "queued"),
        eq(documentProcessingJobs.executionEngine, "queue"),
        eq(documentProcessingJobs.attempts, expectedAttempt),
        eq(documentProcessingJobs.updatedAt, now),
      ),
    );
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
    await cleanDocumentStageCandidates(getWorkerDb(env), getR2Binding(env));
    if (env.DOCUMENT_WORKFLOW) {
      const repairs = await Promise.allSettled([
        repairWorkflowPublications(env),
        reconcileDocumentExecutions(env),
      ]);
      if (repairs.some((result) => result.status === "rejected"))
        logger.error("document_workflow_repair_pending");
    }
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
