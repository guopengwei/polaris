import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import {
  applyCors,
  type CorsConfig,
  created,
  handleCorsPreflight,
  jsonResponse,
  noContent,
  problemResponse,
  readJsonBody,
} from "@workers/shared/http";
import { isLlmJobRuntimeV2AiEnabled } from "@workers/shared/llm-jobs/flags";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  composeMiddleware,
  createRequestMetricsMiddleware,
  type Handler,
  type Middleware,
} from "@workers/shared/middleware";
import {
  createAiQueueMessage,
  createDocumentQueueMessage,
  createLlmJobQueueMessage,
  enqueueAiMessage,
  enqueueDocumentMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { type RouteContext, Router } from "@workers/shared/router";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  llmJobs,
  user,
} from "~/lib/database/schema";
import { resolveGeminiIngestStrategy } from "~/lib/documents/ingest-strategy";
import { createVersionedDocumentStatusUpdate } from "~/lib/documents/status-updates";
import type { LanguageCode } from "~/lib/i18n/types";
import { createPaymentBatchForCampaign } from "~/lib/services/payment-batches.server";

export type ApiWorkerEnv = Env & {
  DOCUMENT_QUEUE: Queue;
  AI_QUEUE: Queue;
  PAYMENT_QUEUE?: Queue;
  ALLOWED_ORIGINS?: string;
  API_AUTH_TOKEN?: string;
};

type ApiContext = WorkerContext<ApiWorkerEnv>;
type ApiRouteContext = RouteContext<ApiWorkerEnv>;
type InsertDocument = typeof documents.$inferInsert;
type InsertDocumentJob = typeof documentProcessingJobs.$inferInsert;
type InsertAiTask = typeof aiTasks.$inferInsert;

const router = new Router<ApiWorkerEnv>();

const HEALTH_PATH = "/health" as const;

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let index = 0; index < a.length; index++) {
    result |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return result === 0;
}

function isDuplicateDocumentError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  const cause =
    error.cause instanceof Error
      ? error.cause.message.toLowerCase()
      : typeof error.cause === "string"
        ? error.cause.toLowerCase()
        : "";
  return (
    message.includes("documents_patient_checksum_unique") ||
    message.includes("patient_id, documents.checksum") ||
    cause.includes("documents_patient_checksum_unique") ||
    cause.includes("patient_id, documents.checksum")
  );
}

function resolveAuthToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (header) {
    const [scheme, value] = header.split(" ", 2);
    if (scheme?.toLowerCase() === "bearer" && value) {
      return value.trim();
    }
    if (!value && scheme) {
      return scheme.trim();
    }
  }

  const apiKey = request.headers.get("x-api-key");
  return apiKey?.trim() || null;
}

async function resolvePatientLanguage(
  db: ReturnType<typeof getWorkerDb>,
  patientId: string,
): Promise<LanguageCode> {
  const [account] = await db
    .select({ preferredLanguage: user.preferredLanguage })
    .from(user)
    .where(eq(user.id, patientId))
    .limit(1);
  return normalizeQueueLanguage(account?.preferredLanguage);
}

const authMiddleware: Middleware<ApiWorkerEnv> = async (context, next) => {
  if (context.request.method === "OPTIONS") {
    return next();
  }

  const pathname = new URL(context.request.url).pathname;
  if (pathname === HEALTH_PATH) {
    return next();
  }

  const secret = (context.env as Env & { API_AUTH_TOKEN?: string })
    .API_AUTH_TOKEN;

  if (!secret) {
    context.logger.error("API_AUTH_TOKEN binding missing");
    throw new HttpError(500, "API authentication is not configured", {
      code: "api_auth_missing",
      expose: false,
    });
  }

  const provided = resolveAuthToken(context.request);
  if (!provided || !timingSafeEqual(provided, secret)) {
    throw new HttpError(401, "Unauthorized", {
      code: "api_auth_invalid",
      expose: true,
    });
  }

  return next();
};

const documentCreateSchema = z.object({
  patientId: z.string().min(8),
  title: z.string().min(1).optional(),
  documentType: z.string().min(1).optional(),
  storageKey: z.string().min(1),
  checksum: z.string().min(16),
  checksumAlgorithm: z.enum(["md5", "sha256"]).optional().default("sha256"),
  contentType: z.string().min(3),
  sizeBytes: z.coerce.number().int().positive(),
  priority: z.enum(["standard", "high"]).default("standard"),
  uploadedBy: z.string().min(1),
  metadata: z.record(z.unknown()).optional(),
  language: z.string().min(2).max(16).optional(),
});

const aiAggregateSchema = z.object({
  patientId: z.string().min(8),
  taskType: z.string().min(3).default("document_summary"),
  priority: z.enum(["background", "interactive"]).default("interactive"),
  documentIds: z.array(z.string().min(8)).default([]),
  metadata: z.record(z.unknown()).optional(),
  idempotencyKey: z.string().min(8).optional(),
});

const paymentBatchSchema = z.object({
  campaignId: z.string().min(8),
  submittedBy: z.string().min(8),
  processor: z.string().min(3).default("tango"),
});

function resolveCorsConfig(env: ApiWorkerEnv): CorsConfig {
  const origins = env.ALLOWED_ORIGINS ?? "http://localhost:5173";
  const allowOrigins = origins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (allowOrigins.length === 0) {
    throw new HttpError(
      500,
      "ALLOWED_ORIGINS must contain at least one origin",
      {
        code: "cors_not_configured",
        expose: false,
      },
    );
  }

  return {
    allowOrigins,
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: [
      "content-type",
      "authorization",
      "x-request-id",
      "traceparent",
      "trace-id",
    ],
    allowCredentials: true,
    maxAgeSeconds: 86400,
  } satisfies CorsConfig;
}

const corsMiddleware: Middleware<ApiWorkerEnv> = async (context, next) => {
  const config = resolveCorsConfig(context.env);
  if (context.request.method === "OPTIONS") {
    const response = handleCorsPreflight(context.request, config);
    return response ?? noContent();
  }
  const response = await next();
  return applyCors(response, context.request, config);
};

const errorMiddleware: Middleware<ApiWorkerEnv> = async (context, next) => {
  try {
    return await next();
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    context.logger.error("Request failed", {
      error: failure.message,
      stack: failure.stack,
      path: new URL(context.request.url).pathname,
    });
    const config = resolveCorsConfig(context.env);
    const problem = problemResponse(failure, context.request);
    return applyCors(problem, context.request, config);
  }
};

async function handleHealth(context: ApiContext) {
  const db = getWorkerDb(context.env);
  const now = Math.floor(Date.now() / 1000);
  await db.select({ count: documents.id }).from(documents).limit(1);

  const status = {
    status: "ok" as const,
    timestamp: now,
    queues: {
      document: Boolean(context.env.DOCUMENT_QUEUE),
      ai: Boolean(context.env.AI_QUEUE),
    },
  };

  return jsonResponse(status);
}

async function handleCreateDocument(context: ApiContext) {
  const payload = documentCreateSchema.parse(
    await readJsonBody(context.request),
  );
  const queue = context.env.DOCUMENT_QUEUE;
  if (!queue) {
    context.logger.error("Document queue binding missing during upload", {
      traceId: context.traceId,
    });
    throw new HttpError(500, "Document queue binding is not configured", {
      code: "document_queue_missing",
      expose: false,
    });
  }

  context.logger.info("Received document upload request", {
    traceId: context.traceId,
    sizeBytes: payload.sizeBytes,
    priority: payload.priority,
    contentType: payload.contentType,
    hasMetadata: Boolean(payload.metadata),
  });

  const ingestStrategy = resolveGeminiIngestStrategy(payload.contentType);
  if (!ingestStrategy) {
    throw new HttpError(415, "Unsupported document type for ingestion", {
      code: "unsupported_mime_type",
    });
  }

  const db = getWorkerDb(context.env);
  const now = new Date();
  const documentId = crypto.randomUUID();
  const jobId = crypto.randomUUID();
  const language = normalizeQueueLanguage(payload.language);

  const documentRecord: InsertDocument = {
    id: documentId,
    patientId: payload.patientId,
    title: payload.title ?? null,
    documentType: payload.documentType ?? null,
    storageKey: payload.storageKey,
    checksum: payload.checksum,
    contentType: payload.contentType,
    sizeBytes: payload.sizeBytes,
    language,
    status: "pending",
    priority: payload.priority,
    version: 1,
    uploadedBy: payload.uploadedBy,
    uploadedAt: now,
    archivedAt: null,
    metadata: payload.metadata ? JSON.stringify(payload.metadata) : null,
    createdAt: now,
    updatedAt: now,
  };

  const jobRecord: InsertDocumentJob = {
    id: jobId,
    documentId,
    patientId: payload.patientId,
    jobType: "ingest",
    status: "queued",
    priority: payload.priority === "high" ? "high" : "standard",
    attempts: 0,
    maxAttempts: 5,
    lastError: null,
    traceId: context.traceId,
    payload: JSON.stringify({
      checksum: payload.checksum,
      contentType: payload.contentType,
      ingestStrategy,
    }),
    queuedAt: now,
    updatedAt: now,
    startedAt: null,
    completedAt: null,
  };

  const duplicate = await db
    .select({ id: documents.id })
    .from(documents)
    .where(
      and(
        eq(documents.patientId, payload.patientId),
        eq(documents.checksum, payload.checksum),
      ),
    )
    .limit(1);
  if (duplicate.length > 0) {
    throw new HttpError(409, "Document already exists. Check your uploads.", {
      code: "duplicate_document",
      expose: true,
    });
  }

  try {
    await db.insert(documents).values(documentRecord);
    await db.insert(documentProcessingJobs).values(jobRecord);
  } catch (error) {
    if (isDuplicateDocumentError(error)) {
      throw new HttpError(409, "Document already exists. Check your uploads.", {
        code: "duplicate_document",
        expose: true,
      });
    }
    throw error;
  }

  context.logger.info("Document ingestion job persisted", {
    traceId: context.traceId,
    priority: jobRecord.priority,
    language,
  });

  const message = createDocumentQueueMessage({
    jobId,
    documentId,
    patientId: payload.patientId,
    storageKey: payload.storageKey,
    checksum: payload.checksum,
    checksumAlgorithm: payload.checksumAlgorithm ?? "sha256",
    contentType: payload.contentType,
    sizeBytes: payload.sizeBytes,
    ingestStrategy,
    priority: payload.priority,
    language,
    traceId: context.traceId,
    metadata: {
      title: payload.title,
      uploadedBy: payload.uploadedBy,
    },
  });

  const enqueueStartedAt = Date.now();
  context.logger.info("Enqueuing document ingestion job", {
    traceId: context.traceId,
    queueBindingPresent: Boolean(queue),
    messageTraceId: message.traceId,
  });

  try {
    await enqueueDocumentMessage(queue, message);
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    const failureTime = new Date();
    await db
      .update(documentProcessingJobs)
      .set({
        status: "failed",
        lastError: failure.message,
        updatedAt: failureTime,
      })
      .where(eq(documentProcessingJobs.id, jobId));
    await db
      .update(documents)
      .set(createVersionedDocumentStatusUpdate("failed", failureTime))
      .where(eq(documents.id, documentId));
    context.logger.error("Failed to enqueue document ingestion job", {
      traceId: context.traceId,
      error: failure.message,
    });
    throw new HttpError(
      503,
      "Failed to enqueue document for processing. Please retry shortly.",
      {
        code: "document_enqueue_failed",
        expose: false,
        cause: failure,
      },
    );
  }

  context.logger.info("Document ingestion job enqueued", {
    traceId: context.traceId,
    messageTraceId: message.traceId,
    enqueueDurationMs: Date.now() - enqueueStartedAt,
  });

  return created({
    documentId,
    jobId,
    status: "queued",
  });
}

function parseJsonRecord(
  value: string | null,
  logger?: import("@workers/shared/logger").WorkerLogger,
  field?: string,
): Record<string, unknown> | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch (error) {
    if (logger) {
      logger.warn("Failed to parse JSON field", {
        field,
        error: error instanceof Error ? error.message : String(error),
        valueLength: value.length,
      });
    }
    return null;
  }
}

async function handleGetDocument(context: ApiRouteContext) {
  const documentId = context.params.id;
  if (!documentId) {
    throw new HttpError(400, "Document id is required", {
      code: "document_id_missing",
    });
  }
  const db = getWorkerDb(context.env);

  const [document] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, documentId))
    .limit(1);
  if (!document) {
    throw new HttpError(404, "Document not found", {
      code: "document_not_found",
    });
  }

  const [latestJob] = await db
    .select()
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.documentId, documentId))
    .orderBy(desc(documentProcessingJobs.queuedAt))
    .limit(1);

  const insight = await db
    .select()
    .from(documentInsights)
    .where(eq(documentInsights.documentId, documentId))
    .limit(1);

  const insightRecord = insight.length > 0 ? insight[0] : null;

  return jsonResponse({
    document: {
      ...document,
      metadata: parseJsonRecord(
        document.metadata,
        context.logger,
        "document.metadata",
      ),
    },
    latestJob: latestJob ?? null,
    insight:
      insightRecord != null
        ? {
            ...insightRecord,
            insightMetadata: parseJsonRecord(
              insightRecord.insightMetadata,
              context.logger,
              "insight.metadata",
            ),
          }
        : null,
  });
}

async function handleAggregateAssistant(context: ApiContext) {
  const payload = aiAggregateSchema.parse(await readJsonBody(context.request));
  const queue = context.env.AI_QUEUE;
  const metrics = createMetricsDispatcher({
    dataset: context.env.METRICS,
    scope: "api",
  });
  if (!queue) {
    context.logger.error("AI queue binding missing during aggregate request", {
      traceId: context.traceId,
    });
    throw new HttpError(500, "AI queue binding is not configured", {
      code: "ai_queue_missing",
      expose: false,
    });
  }

  const db = getWorkerDb(context.env);

  let documentIds = payload.documentIds;
  if (documentIds.length > 0) {
    const ownedDocuments = await db
      .select({ id: documents.id })
      .from(documents)
      .where(
        and(
          eq(documents.patientId, payload.patientId),
          inArray(documents.id, documentIds),
        ),
      );
    if (ownedDocuments.length !== documentIds.length) {
      throw new HttpError(404, "Document not found", {
        code: "document_mismatch",
        expose: true,
      });
    }
    const ownedIds = new Set(ownedDocuments.map((doc) => doc.id));
    documentIds = documentIds.filter((id) => ownedIds.has(id));
  }

  const language = await resolvePatientLanguage(db, payload.patientId);

  context.logger.info("Received AI aggregate request", {
    traceId: context.traceId,
    patientId: payload.patientId,
    taskType: payload.taskType,
    priority: payload.priority,
    documentCount: documentIds.length,
    hasMetadata: Boolean(payload.metadata),
    idempotencyKey: payload.idempotencyKey,
  });

  const now = new Date();
  const taskId = crypto.randomUUID();
  const runtimeV2Enabled = isLlmJobRuntimeV2AiEnabled(
    context.env as { LLM_JOB_RUNTIME_V2_AI?: string },
  );

  const taskRecord: InsertAiTask = {
    id: taskId,
    patientId: payload.patientId,
    taskType: payload.taskType,
    status: "queued",
    priority: payload.priority,
    attempts: 0,
    lastError: null,
    idempotencyKey: payload.idempotencyKey ?? null,
    payload: JSON.stringify({
      documentIds,
      metadata: payload.metadata ?? {},
    }),
    traceId: context.traceId,
    queuedAt: now,
    updatedAt: now,
    startedAt: null,
    completedAt: null,
  };

  let decision: {
    taskId: string;
    status: string;
    inserted: boolean;
  };

  if (payload.idempotencyKey) {
    const [existing] = await db
      .select({ id: aiTasks.id, status: aiTasks.status })
      .from(aiTasks)
      .where(
        and(
          eq(aiTasks.idempotencyKey, payload.idempotencyKey),
          eq(aiTasks.patientId, payload.patientId),
        ),
      )
      .limit(1);
    if (existing) {
      if (existing.status === "failed") {
        await db
          .update(aiTasks)
          .set({
            status: "queued",
            attempts: 0,
            lastError: null,
            payload: taskRecord.payload,
            traceId: taskRecord.traceId,
            queuedAt: now,
            startedAt: null,
            completedAt: null,
            updatedAt: now,
          })
          .where(eq(aiTasks.id, existing.id));
        decision = { taskId: existing.id, status: "queued", inserted: true };
      } else {
        decision = {
          taskId: existing.id,
          status: existing.status,
          inserted: false,
        };
      }
    } else {
      await db.insert(aiTasks).values(taskRecord);
      decision = { taskId, status: "queued", inserted: true };
    }
  } else {
    await db.insert(aiTasks).values(taskRecord);
    decision = { taskId, status: "queued", inserted: true };
  }

  if (!decision.inserted) {
    context.logger.info("Reused existing AI aggregate task", {
      traceId: context.traceId,
      taskId: decision.taskId,
      status: decision.status,
      idempotencyKey: payload.idempotencyKey,
    });
    return jsonResponse(
      {
        taskId: decision.taskId,
        status: decision.status,
      },
      { status: 200 },
    );
  }

  if (runtimeV2Enabled) {
    const [existingCanonicalJob] = await db
      .select({ id: llmJobs.id })
      .from(llmJobs)
      .where(and(eq(llmJobs.id, decision.taskId), eq(llmJobs.worker, "ai")))
      .limit(1);

    if (!existingCanonicalJob) {
      await createLlmJob(db, {
        id: decision.taskId,
        worker: "ai",
        jobType: payload.taskType,
        patientId: payload.patientId,
        requestedBy: payload.patientId,
        phase: "default",
        priority: payload.priority,
        maxAttempts: 5,
        idempotencyKey: payload.idempotencyKey ?? null,
        payload: {
          documentIds,
          payload: {
            metadata: payload.metadata ?? {},
          },
          language,
        },
        availableAt: now,
        queuedAt: now,
        legacyTable: "ai_tasks",
        legacyJobId: decision.taskId,
      });
    } else {
      await db
        .update(llmJobs)
        .set({
          status: "queued",
          jobType: payload.taskType,
          priority: payload.priority,
          attempt: 0,
          sweepAttempts: 0,
          payload: JSON.stringify({
            documentIds,
            payload: {
              metadata: payload.metadata ?? {},
            },
            language,
          }),
          traceId: null,
          claimedAt: null,
          leaseExpiresAt: null,
          completedAt: null,
          resultRef: null,
          lastError: null,
          availableAt: now,
          queuedAt: now,
          updatedAt: now,
        })
        .where(and(eq(llmJobs.id, decision.taskId), eq(llmJobs.worker, "ai")))
        .run();
    }
  }

  const legacyMessage = createAiQueueMessage({
    taskId: decision.taskId,
    patientId: payload.patientId,
    taskType: payload.taskType,
    priority: payload.priority,
    traceId: context.traceId,
    documentIds,
    language,
    payload: {
      metadata: payload.metadata ?? {},
    },
  });
  const canonicalMessage = createLlmJobQueueMessage({
    jobId: decision.taskId,
    worker: "ai",
    jobType: payload.taskType,
    phase: "default",
    attempt: 0,
    traceId: context.traceId,
  });
  const messageTraceId = runtimeV2Enabled
    ? canonicalMessage.traceId
    : legacyMessage.traceId;

  const enqueueStartedAt = Date.now();
  context.logger.info("Enqueuing AI aggregate task", {
    traceId: context.traceId,
    taskId: decision.taskId,
    patientId: payload.patientId,
    priority: payload.priority,
    messageTraceId,
  });

  try {
    if (runtimeV2Enabled) {
      await queue.send(canonicalMessage);
    } else {
      await enqueueAiMessage(queue, legacyMessage);
    }
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    const failureTime = new Date();
    if (runtimeV2Enabled) {
      await db
        .update(aiTasks)
        .set({
          status: "failed",
          lastError: failure.message,
          updatedAt: failureTime,
        })
        .where(eq(aiTasks.id, decision.taskId));
      const [failedJob] = await db
        .update(llmJobs)
        .set({
          status: "failed",
          lastError: failure.message,
          completedAt: failureTime,
          updatedAt: failureTime,
        })
        .where(
          and(
            eq(llmJobs.id, decision.taskId),
            eq(llmJobs.worker, "ai"),
            eq(llmJobs.status, "queued"),
          ),
        )
        .returning({
          attempt: llmJobs.attempt,
          sweepAttempts: llmJobs.sweepAttempts,
        });
      if (failedJob) {
        metrics.record("llm_job.failed", {
          dims: {
            worker: "ai",
            jobType: payload.taskType,
            phase: "default",
            status: "failed",
            reason: "enqueue_failed",
          },
          values: {
            count: 1,
            attempt: failedJob.attempt,
            sweepAttempts: failedJob.sweepAttempts,
          },
          traceId: messageTraceId,
          requestId: context.requestId,
          error: failure.message,
        });
      }
      context.logger.warn(
        "Canonical AI aggregate enqueue failed; sweeper recovery may be needed",
        {
          taskId: decision.taskId,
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
        .where(eq(aiTasks.id, decision.taskId));
    }
    context.logger.error("Failed to enqueue AI aggregation task", {
      taskId: decision.taskId,
      runtimeV2Enabled,
      error: failure.message,
    });
    throw new HttpError(
      503,
      "Failed to enqueue AI task. Please retry shortly.",
      {
        code: "ai_enqueue_failed",
        expose: false,
        cause: failure,
      },
    );
  }

  context.logger.info("AI aggregate task enqueued", {
    traceId: context.traceId,
    taskId: decision.taskId,
    enqueueDurationMs: Date.now() - enqueueStartedAt,
    messageTraceId,
  });

  return jsonResponse(
    {
      taskId: decision.taskId,
      status: "queued" as const,
    },
    { status: 202 },
  );
}

async function handleCreatePaymentBatch(context: ApiContext) {
  const payload = paymentBatchSchema.parse(await readJsonBody(context.request));
  const logger = context.withMeta({ campaignId: payload.campaignId });
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "api",
    logger,
  });
  const db = getWorkerDb(context.env);

  const result = await createPaymentBatchForCampaign({
    campaignId: payload.campaignId,
    processor: payload.processor,
    submittedBy: payload.submittedBy,
    db,
    queue: context.env.PAYMENT_QUEUE,
    metadata: { campaignId: payload.campaignId },
  });

  if (result.status === "noop") {
    logger.info("No pending ledger entries for campaign", {
      campaignId: payload.campaignId,
    });
    return jsonResponse({
      status: "noop" as const,
      queued: false,
      itemCount: 0,
    });
  }

  metrics.record("payments.batch_created", {
    dims: { processor: payload.processor, campaignId: payload.campaignId },
    values: { itemCount: result.itemCount },
    traceId: context.traceId,
    requestId: context.requestId,
  });

  if (result.queued) {
    metrics.queueJob({
      queue: "PAYMENT_QUEUE",
      jobType: "payment_batch",
      status: "queued",
      durationMs: 0,
      attempts: 0,
      traceId: context.traceId,
      requestId: context.requestId,
    });
  } else {
    logger.warn("PAYMENT_QUEUE binding missing; batch not queued", {
      batchId: result.batchId,
      campaignId: payload.campaignId,
    });
  }

  logger.info("Created payment batch", {
    batchId: result.batchId,
    queued: result.queued,
    itemCount: result.itemCount,
  });

  return jsonResponse(
    {
      batchId: result.batchId,
      queued: result.queued,
      itemCount: result.itemCount,
    },
    { status: 201 },
  );
}

router.get("/health", handleHealth);
router.post("/v1/documents", handleCreateDocument);
router.get("/v1/documents/:id", handleGetDocument);
router.post("/v1/assistant/aggregate", handleAggregateAssistant);
router.post("/v1/payments/batches", handleCreatePaymentBatch);

const handler: Handler<ApiWorkerEnv> = async (context) => {
  return router.handle(context);
};

const composed = composeMiddleware(handler, [
  errorMiddleware,
  createRequestMetricsMiddleware<ApiWorkerEnv>({ scope: "api" }),
  corsMiddleware,
  authMiddleware,
]);

export default {
  async fetch(
    request: Request,
    env: ApiWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext("api-worker", request, env, execution);
    return composed(context);
  },
};
