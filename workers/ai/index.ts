import type { MessageBatch } from "@cloudflare/workers-types";
import { inArray, eq, sql } from "drizzle-orm";

import {
  aiTaskOutputs,
  aiTasks,
  documentInsights,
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
import { assertAiQueueMessage, type AiQueueMessage } from "@workers/shared/queues";
import type { WorkerLogger } from "@workers/shared/logger";

export type AiWorkerEnv = Env;

type AiContext = WorkerContext<AiWorkerEnv>;
type AiRouteContext = RouteContext<AiWorkerEnv>;
type InsertAiTaskOutput = typeof aiTaskOutputs.$inferInsert;

const router = new Router<AiWorkerEnv>();

const composedFetchHandler: Handler<AiWorkerEnv> = composeMiddleware(
  (context) => router.handle(context),
  [createErrorMiddleware<AiWorkerEnv>(), createRequestMetricsMiddleware<AiWorkerEnv>()],
);

router.get("/health", handleHealth);

async function handleHealth(context: AiRouteContext) {
  const db = getWorkerDb(context.env);
  const pending = await db
    .select({ id: aiTasks.id })
    .from(aiTasks)
    .where(eq(aiTasks.status, "queued"))
    .limit(5);

  return jsonResponse({
    status: "ok" as const,
    queuedTasks: pending.map((task) => task.id),
  });
}

async function markTaskFailure(env: AiWorkerEnv, message: AiQueueMessage, error: Error) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db
    .update(aiTasks)
    .set({
      status: "failed",
      lastError: error.message,
      updatedAt: now,
    })
    .where(eq(aiTasks.id, message.taskId));
}

async function resolveInsightSummaries(env: AiWorkerEnv, message: AiQueueMessage): Promise<string[]> {
  if (!message.documentIds || message.documentIds.length === 0) {
    return ["No document context provided"];
  }
  const db = getWorkerDb(env);
  const records = await db
    .select({ summary: documentInsights.summary })
    .from(documentInsights)
    .where(inArray(documentInsights.documentId, message.documentIds));
  if (records.length === 0) {
    return ["No insights available for requested documents"];
  }
  return records.map((record) => record.summary ?? "");
}

async function processAiMessage(env: AiWorkerEnv, message: AiQueueMessage, logger: WorkerLogger) {
  const db = getWorkerDb(env);
  const now = new Date();

  await db
    .update(aiTasks)
    .set({
      status: "processing",
      startedAt: now,
      updatedAt: now,
      attempts: sql`${aiTasks.attempts} + 1`,
    })
    .where(eq(aiTasks.id, message.taskId));

  const [taskRow] = await db
    .select({ attempts: aiTasks.attempts })
    .from(aiTasks)
    .where(eq(aiTasks.id, message.taskId))
    .limit(1);

  if (!taskRow) {
    throw new HttpError(404, "AI task not found", {
      code: "ai_task_missing",
    });
  }

  try {
    const summaries = await resolveInsightSummaries(env, message);
    const combinedSummary = summaries.filter(Boolean).join("\n\n");

    const artifact: InsertAiTaskOutput = {
      taskId: message.taskId,
      artifactType: "summary",
      artifactKey: message.documentIds?.join(",") ?? "ad-hoc",
      result: JSON.stringify({ summary: combinedSummary }),
      metadata: JSON.stringify({
        documentCount: message.documentIds?.length ?? 0,
        generatedAt: now.toISOString(),
      }),
      createdAt: now,
      updatedAt: now,
    };

    await db
      .insert(aiTaskOutputs)
      .values(artifact)
      .onConflictDoUpdate({
        target: [aiTaskOutputs.taskId],
        set: {
          result: artifact.result,
          metadata: artifact.metadata,
          updatedAt: now,
        },
      });

    await db
      .update(aiTasks)
      .set({ status: "completed", completedAt: now, updatedAt: now, attempts: taskRow.attempts })
      .where(eq(aiTasks.id, message.taskId));

    logger.info("AI task completed", { taskId: message.taskId });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.error("AI task failed", { taskId: message.taskId, error: failure.message, stack: failure.stack });
    await markTaskFailure(env, message, failure);
    throw failure;
  }
}

async function handleQueue(
  batch: MessageBatch<AiQueueMessage>,
  env: AiWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext("ai-worker", new Request("https://queue.internal"), env, execution);

  for (const msg of batch.messages) {
    const payload = assertAiQueueMessage(msg.body);
    try {
      const jobLogger = context.logger.child({ taskId: payload.taskId });
      await processAiMessage(env, payload, jobLogger);
      msg.ack();
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      msg.retry({ delaySeconds: 30 });
      if (!isHttpError(failure)) {
        context.logger.error("Retrying AI task after unexpected error", {
          taskId: payload.taskId,
          error: failure.message,
        });
      }
    }
  }
}

export default {
  async fetch(request: Request, env: AiWorkerEnv, execution: ExecutionContext) {
    const context = createWorkerContext("ai-worker", request, env, execution);
    return composedFetchHandler(context);
  },
  async queue(batch: MessageBatch<AiQueueMessage>, env: AiWorkerEnv, execution: ExecutionContext) {
    await handleQueue(batch, env, execution);
  },
};
