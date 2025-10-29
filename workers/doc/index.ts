import type { MessageBatch } from "@cloudflare/workers-types";
import { desc, eq, sql } from "drizzle-orm";

import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
} from "~/lib/database/schema";

import { createWorkerContext, type WorkerContext } from "@workers/shared/context";
import { HttpError, isHttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import {
  composeMiddleware,
  createErrorMiddleware,
  createRequestMetricsMiddleware,
  type Handler,
} from "@workers/shared/middleware";
import { Router, type RouteContext } from "@workers/shared/router";
import { getWorkerDb } from "@workers/shared/database";
import {
  assertDocumentMessage,
  createAiQueueMessage,
  enqueueAiMessage,
  type DocumentQueueMessage,
} from "@workers/shared/queues";

export type DocumentWorkerEnv = Env & {
  AI_QUEUE?: Queue;
};

type DocContext = WorkerContext<DocumentWorkerEnv>;
type DocRouteContext = RouteContext<DocumentWorkerEnv>;
type InsertDocumentInsight = typeof documentInsights.$inferInsert;
type InsertAiTask = typeof aiTasks.$inferInsert;

type QueueLogger = ReturnType<typeof contextLoggerFactory>;

const router = new Router<DocumentWorkerEnv>();

const composedFetchHandler: Handler<DocumentWorkerEnv> = composeMiddleware(
  (context) => router.handle(context),
  [createErrorMiddleware<DocumentWorkerEnv>(), createRequestMetricsMiddleware<DocumentWorkerEnv>()],
);

router.get("/health", handleHealth);

function contextLoggerFactory(context: DocContext) {
  return context.logger.child({ worker: "doc" });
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

async function createInsightRecord(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
): Promise<InsertDocumentInsight> {
  const db = getWorkerDb(env);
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

  const now = new Date();
  const summary = `Processed ${document.title ?? document.id} (${message.contentType})`;
  const insightMetadata = {
    checksum: message.checksum,
    storageKey: message.storageKey,
    priority: message.priority,
  } satisfies Record<string, unknown>;

  const insight: InsertDocumentInsight = {
    jobId: message.jobId,
    documentId: message.documentId,
    patientId: message.patientId,
    summary,
    highlights: null,
    extractedText: null,
    insightMetadata: JSON.stringify(insightMetadata),
    tokenCount: null,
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
    payload: JSON.stringify({ documentId: message.documentId, jobId: message.jobId }),
    traceId: message.traceId,
    queuedAt: now,
    updatedAt: now,
    startedAt: null,
    completedAt: null,
  };

  await db
    .insert(aiTasks)
    .values(task)
    .onConflictDoNothing();

  const aiMessage = createAiQueueMessage({
    taskId,
    patientId: message.patientId,
    taskType: task.taskType,
    priority: taskPriority,
    documentIds: [message.documentId],
    metadata: { sourceJobId: message.jobId },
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
  const jobLogger = logger.child({ jobId: message.jobId, documentId: message.documentId });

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
    await createInsightRecord(env, message);
    await completeJob(env, message, job?.attempts ?? 1);
    await enqueueAiFollowUp(env, message);
    jobLogger.info("Document ingestion completed");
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
  async fetch(request: Request, env: DocumentWorkerEnv, execution: ExecutionContext) {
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
