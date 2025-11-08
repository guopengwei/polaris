import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError, isHttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import {
  composeMiddleware,
  createErrorMiddleware,
  createRequestMetricsMiddleware,
  type Handler,
} from "@workers/shared/middleware";
import {
  assertDocumentMessage,
  createAiQueueMessage,
  type DocumentQueueMessage,
  enqueueAiMessage,
} from "@workers/shared/queues";
import { type RouteContext, Router } from "@workers/shared/router";
import { desc, eq, sql } from "drizzle-orm";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
} from "~/lib/database/schema";

export type DocumentWorkerEnv = Env & {
  AI_QUEUE?: Queue;
};

type DocContext = WorkerContext<DocumentWorkerEnv>;
type DocRouteContext = RouteContext<DocumentWorkerEnv>;
type InsertDocumentInsight = typeof documentInsights.$inferInsert;
type InsertAiTask = typeof aiTasks.$inferInsert;

type QueueLogger = ReturnType<typeof contextLoggerFactory>;
type ChunkManifestEntry = {
  id: string;
  index: number;
  checksum: string;
  start: number;
  end: number;
  preview: string;
  tokenEstimate: number;
};

type DocumentIngestionResult = {
  summary: string;
  extractedText: string | null;
  chunkManifest: ChunkManifestEntry[];
  tokenCount: number;
};

const router = new Router<DocumentWorkerEnv>();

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

function checksumsMatch(expected: string, computed: string): boolean {
  const normalisedExpected = expected.toLowerCase();
  if (normalisedExpected.length === 32) {
    return computed.startsWith(normalisedExpected);
  }
  return computed === normalisedExpected;
}

function normaliseText(input: string): string {
  return input.replace(/\r\n/gu, "\n").trim();
}

function normaliseContentType(contentType: string): string {
  return contentType.split(";")[0]?.trim().toLowerCase() ?? "";
}

function isTextContentType(contentType: string): boolean {
  const normalised = normaliseContentType(contentType);
  if (normalised.startsWith("text/")) {
    return true;
  }
  return [
    "application/json",
    "application/javascript",
    "application/xml",
    "application/x-www-form-urlencoded",
  ].includes(normalised);
}

function summariseDocument(title: string | null, text: string): string {
  const normalised = normaliseText(text);
  if (!normalised) {
    return `Document ${title ?? "content"} uploaded but contains no textual data.`;
  }
  const sentences = normalised
    .split(/(?<=[.!?])\s+/u)
    .map((segment) => segment.trim())
    .filter(Boolean);

  const heading = title ?? "document";
  const summaryBody = sentences.slice(0, 3).join(" ");
  const truncated =
    summaryBody.length > 480 ? `${summaryBody.slice(0, 477)}…` : summaryBody;
  return `${heading}: ${truncated}`;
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
): Promise<DocumentIngestionResult> {
  const object = await env.R2.get(message.storageKey);
  if (!object) {
    throw new HttpError(404, "Document payload missing from R2", {
      code: "document_payload_missing",
    });
  }

  const buffer = await object.arrayBuffer();
  const computedChecksum = await computeSha256Hex(buffer);
  if (!checksumsMatch(message.checksum, computedChecksum)) {
    throw new HttpError(422, "Document checksum mismatch", {
      code: "document_checksum_mismatch",
    });
  }

  if (!isTextContentType(message.contentType)) {
    const label = documentTitle ?? "Document";
    const sizeKb = Math.max(1, Math.round(message.sizeBytes / 1024));
    const summary = `${label}: ${message.contentType} file uploaded (~${sizeKb} KB). Text extraction deferred for manual review.`;
    return {
      summary,
      extractedText: null,
      chunkManifest: [],
      tokenCount: 0,
    };
  }

  const decoder = new TextDecoder();
  const text = decoder.decode(buffer);
  const chunkManifest = await createChunkManifest(message.documentId, text);
  const summary = summariseDocument(documentTitle, text);
  const extractedText =
    chunkManifest.length > 0 ? (chunkManifest[0]?.preview ?? null) : null;

  return {
    summary,
    extractedText,
    chunkManifest,
    tokenCount: chunkManifest.reduce(
      (total, chunk) => total + chunk.tokenEstimate,
      0,
    ),
  };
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
  await db
    .update(documents)
    .set({ status: "failed", updatedAt: now })
    .where(eq(documents.id, message.documentId));
}

async function upsertDocumentInsight(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  _document: typeof documents.$inferSelect,
  ingestion: DocumentIngestionResult,
): Promise<InsertDocumentInsight> {
  const db = getWorkerDb(env);
  const now = new Date();
  const insightMetadata = {
    checksum: message.checksum,
    storageKey: message.storageKey,
    priority: message.priority,
    chunkCount: ingestion.chunkManifest.length,
    chunkManifest: ingestion.chunkManifest,
    contentType: message.contentType,
    textual: ingestion.chunkManifest.length > 0,
  } satisfies Record<string, unknown>;

  const insight: InsertDocumentInsight = {
    jobId: message.jobId,
    documentId: message.documentId,
    patientId: message.patientId,
    summary: ingestion.summary,
    highlights: null,
    extractedText: ingestion.extractedText,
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
        insightMetadata: insight.insightMetadata,
        extractedText: insight.extractedText,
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
) {
  const db = getWorkerDb(env);
  const now = new Date();

  await db
    .update(documents)
    .set({ status: "ready", updatedAt: now })
    .where(eq(documents.id, message.documentId));

  await db
    .update(documentProcessingJobs)
    .set({
      status: "completed",
      attempts,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));
}

async function enqueueAiFollowUp(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  manifest: ChunkManifestEntry[],
  logger: QueueLogger,
) {
  const queue = env.AI_QUEUE;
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
  const ingestPriority = message.priority ?? "standard";
  const taskPriority: "background" | "interactive" =
    ingestPriority === "high" ? "interactive" : "background";

  const idempotencyKey = `doc:${message.documentId}`;

  const task: InsertAiTask = {
    id: taskId,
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

  await db.insert(aiTasks).values(task).onConflictDoNothing();

  const [existing] = await db
    .select({ id: aiTasks.id })
    .from(aiTasks)
    .where(eq(aiTasks.idempotencyKey, idempotencyKey))
    .limit(1);
  const resolvedTaskId = existing?.id ?? taskId;

  const aiMessage = createAiQueueMessage({
    taskId: resolvedTaskId,
    patientId: message.patientId,
    taskType: task.taskType,
    priority: taskPriority,
    documentIds: [message.documentId],
    traceId: message.traceId,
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

  const enqueueStartedAt = Date.now();
  logger.info("Enqueuing AI follow-up task", {
    taskId: resolvedTaskId,
    documentId: message.documentId,
    jobId: message.jobId,
    patientId: message.patientId,
    priority: taskPriority,
    messageTraceId: aiMessage.traceId,
  });

  try {
    await enqueueAiMessage(queue, aiMessage);
    logger.info("AI follow-up task enqueued", {
      taskId: resolvedTaskId,
      documentId: message.documentId,
      enqueueDurationMs: Date.now() - enqueueStartedAt,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    const failureTime = new Date();
    await db
      .update(aiTasks)
      .set({
        status: "failed",
        lastError: failure.message,
        updatedAt: failureTime,
      })
      .where(eq(aiTasks.id, resolvedTaskId));
    logger.error("Failed to enqueue AI follow-up task", {
      taskId: resolvedTaskId,
      error: failure.message,
    });
  }
}

async function processDocumentMessage(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  logger: QueueLogger,
): Promise<void> {
  const db = getWorkerDb(env);
  const now = new Date();
  const jobLogger = logger.child({
    jobId: message.jobId,
    documentId: message.documentId,
    traceId: message.traceId,
  });
  const processingStartedAt = Date.now();

  jobLogger.info("Starting document ingestion job", {
    storageKey: message.storageKey,
    patientId: message.patientId,
    priority: message.priority,
    queuedAt: message.queuedAt,
  });

  await db
    .update(documentProcessingJobs)
    .set({
      status: "processing",
      startedAt: now,
      updatedAt: now,
      attempts: sql`${documentProcessingJobs.attempts} + 1`,
    })
    .where(eq(documentProcessingJobs.id, message.jobId));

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

    const ingestionStartedAt = Date.now();
    const ingestion = await ingestDocumentContent(
      env,
      message,
      document.title ?? null,
    );
    jobLogger.info("Document payload ingested", {
      chunkCount: ingestion.chunkManifest.length,
      tokenCount: ingestion.tokenCount,
      ingestionDurationMs: Date.now() - ingestionStartedAt,
      textual: ingestion.chunkManifest.length > 0,
    });
    await upsertDocumentInsight(env, message, document, ingestion);
    await completeJob(env, message, job?.attempts ?? 1);
    await enqueueAiFollowUp(env, message, ingestion.chunkManifest, jobLogger);
    jobLogger.info("Document ingestion completed", {
      chunks: ingestion.chunkManifest.length,
      tokenCount: ingestion.tokenCount,
      processingDurationMs: Date.now() - processingStartedAt,
    });
    return;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    jobLogger.error("Document ingestion failed", {
      error: failure.message,
      stack: failure.stack,
    });
    await markJobFailure(env, message, failure);
    throw failure;
  }
}

async function handleQueue(
  batch: MessageBatch<DocumentQueueMessage>,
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
  logger.info("Received document queue batch", {
    batchSize: batch.messages.length,
    queue: batch.queue,
  });

  for (const msg of batch.messages) {
    const payload = assertDocumentMessage(msg.body);
    logger.info("Processing document queue message", {
      messageId: msg.id,
      attempts: msg.attempts,
      jobId: payload.jobId,
      documentId: payload.documentId,
      traceId: payload.traceId,
    });
    try {
      await processDocumentMessage(env, payload, logger);
      msg.ack();
      logger.info("Document queue message acknowledged", {
        messageId: msg.id,
        jobId: payload.jobId,
        documentId: payload.documentId,
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      const httpStatus = isHttpError(failure) ? failure.status : undefined;
      const deterministic =
        httpStatus !== undefined && httpStatus >= 400 && httpStatus < 500;
      if (deterministic) {
        msg.ack();
        logger.warn("Dropping document job after non-retryable error", {
          error: failure.message,
          jobId: payload.jobId,
          status: httpStatus,
        });
      } else {
        msg.retry({ delaySeconds: 30 });
        logger.error("Retrying document job after error", {
          error: failure.message,
          jobId: payload.jobId,
        });
      }
    }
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
    batch: MessageBatch<DocumentQueueMessage>,
    env: DocumentWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },
};
