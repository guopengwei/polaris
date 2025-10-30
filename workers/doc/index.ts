import type { MessageBatch } from "@cloudflare/workers-types";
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
) {
  const queue = env.AI_QUEUE;
  if (!queue) {
    return;
  }

  const db = getWorkerDb(env);
  const now = new Date();
  const taskId = crypto.randomUUID();
  const ingestPriority = message.priority ?? "standard";
  const taskPriority: "background" | "interactive" =
    ingestPriority === "high" ? "interactive" : "background";

  const task: InsertAiTask = {
    id: taskId,
    patientId: message.patientId,
    taskType: "document_summary",
    status: "queued",
    priority: taskPriority,
    attempts: 0,
    lastError: null,
    idempotencyKey: `doc:${message.documentId}`,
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

  const aiMessage = createAiQueueMessage({
    taskId,
    patientId: message.patientId,
    taskType: task.taskType,
    priority: taskPriority,
    documentIds: [message.documentId],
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

  await enqueueAiMessage(queue, aiMessage);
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

    const ingestion = await ingestDocumentContent(
      env,
      message,
      document.title ?? null,
    );
    await upsertDocumentInsight(env, message, document, ingestion);
    await completeJob(env, message, job?.attempts ?? 1);
    await enqueueAiFollowUp(env, message, ingestion.chunkManifest);
    jobLogger.info("Document ingestion completed", {
      chunks: ingestion.chunkManifest.length,
      tokenCount: ingestion.tokenCount,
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

  for (const msg of batch.messages) {
    const payload = assertDocumentMessage(msg.body);
    try {
      await processDocumentMessage(env, payload, logger);
      msg.ack();
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      msg.retry({ delaySeconds: 30 });
      if (!isHttpError(failure)) {
        logger.error("Retrying message after unexpected error", {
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
