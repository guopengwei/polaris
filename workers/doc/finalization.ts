import type { Env as DocumentWorkerEnv } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { isLlmJobRuntimeV2AiEnabled } from "@workers/shared/llm-jobs/flags";
import { createNewLlmJob } from "@workers/shared/llm-jobs/runtime";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  createAiQueueMessage,
  type DocumentQueueMessage,
  enqueueAiMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { and, eq, or, sql } from "drizzle-orm";
import {
  aiTasks,
  documentProcessingJobs,
  llmJobs,
} from "~/lib/database/schema";
import type { ChunkManifestEntry } from "~/lib/documents/chunking";
import type { StructuredExtractionResult } from "~/lib/documents/structured-extraction";
import type { LanguageCode } from "~/lib/i18n/types";
import type { Logger as QueueLogger } from "~/lib/observability/logger";
import {
  persistStructuredData,
  StructuredPersistenceError,
} from "~/lib/services/document-structured-data.server";
import {
  type DocumentAttempt,
  DocumentAttemptFailure,
  documentAttemptFence,
  markDocumentAttemptFailed,
  scopeDocumentAttempt,
} from "./attempt";
import {
  type DocumentIngestionResult,
  upsertDocumentInsight,
} from "./insight-publication";
import { markJobNeedsManualReview } from "./manual-review";
import { refreshPatientSnapshotAfterExtraction } from "./snapshot-refresh";
import {
  getLatestDocumentJobId,
  writeLatestDocumentStatus,
  writeLatestDocumentType,
} from "./status";

type InsertAiTask = typeof aiTasks.$inferInsert;

export function recordExtractionMetric(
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

export async function markJobSuperseded(
  env: DocumentWorkerEnv,
  owner: DocumentAttempt,
  newerJobId: string,
) {
  const db = scopeDocumentAttempt(
    getWorkerDb(env),
    {
      jobId: owner.jobId,
      documentId: owner.documentId,
      patientId: owner.patientId,
      expectedAttempt: owner.expectedAttempt,
    },
    false,
  );
  const now = new Date();
  const changed = await db
    .update(documentProcessingJobs)
    .set({
      status: "completed",
      currentStage: "superseded",
      queueLeaseExpiresAt: null,
      lastError: `Superseded by job ${newerJobId}`,
      completedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, owner.jobId),
        eq(documentProcessingJobs.status, "processing"),
      ),
    )
    .returning({ id: documentProcessingJobs.id });
  if (changed.length)
    await finalizeJobPayment(db, owner.jobId, "document_ingestion", false);
}

export async function failDocumentAttempt(
  env: DocumentWorkerEnv,
  owner: DocumentAttempt,
  failure: Error,
) {
  const db = getWorkerDb(env);
  if (await markDocumentAttemptFailed(db, owner, failure))
    throw new DocumentAttemptFailure(failure, owner);
  const latest = await getLatestDocumentJobId(db, owner.documentId);
  if (latest && latest !== owner.jobId)
    await markJobSuperseded(env, owner, latest);
}

async function writeTerminalDocumentType(
  db: ReturnType<typeof getWorkerDb>,
  message: DocumentQueueMessage,
  documentType: string | null,
  logger: QueueLogger,
  expectedAttempt: number,
) {
  if (!documentType) {
    return;
  }

  const typeUpdated = await writeLatestDocumentType(db, {
    documentId: message.documentId,
    jobId: message.jobId,
    documentType,
    expectedAttempt,
    now: new Date(),
  });
  if (!typeUpdated) {
    logger.info("Skipping document type update for stale job", {
      documentType,
    });
  }
}

async function completeJob(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  owner: DocumentAttempt,
): Promise<boolean> {
  const attempts = owner.expectedAttempt;
  let db = scopeDocumentAttempt(getWorkerDb(env), owner, true, "processing");
  const now = new Date();

  const statusUpdated =
    owner.workflowGeneration !== undefined ||
    (await writeLatestDocumentStatus(db, {
      documentId: message.documentId,
      jobId: message.jobId,
      status: "ready",
      expectedAttempt: attempts,
      now,
    }));

  if (!statusUpdated) {
    const latestJobId =
      (await getLatestDocumentJobId(db, message.documentId)) ?? "unknown";
    if (latestJobId === message.jobId) return false;
    await markJobSuperseded(env, owner, latestJobId);
    return false;
  }

  if (!owner.workflowGeneration && owner.expectedDocumentRevision !== undefined)
    owner.expectedDocumentRevision += 1;
  db = scopeDocumentAttempt(getWorkerDb(env), owner);
  const completed = await db
    .update(documentProcessingJobs)
    .set({
      status: "completed",
      currentStage: "snapshot_refresh_pending",
      queueLeaseExpiresAt: null,
      attempts,
      completedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, message.jobId),
        eq(documentProcessingJobs.attempts, attempts),
        eq(documentProcessingJobs.status, "processing"),
      ),
    )
    .returning({ id: documentProcessingJobs.id });
  if (!completed.length) return false;
  if (owner.workflowGeneration && owner.expectedDocumentRevision !== undefined)
    owner.expectedDocumentRevision++;
  db = scopeDocumentAttempt(getWorkerDb(env), owner);

  await finalizeJobPayment(db, message.jobId, "document_ingestion", true);
  return statusUpdated;
}

export async function enqueueAiFollowUp(
  env: DocumentWorkerEnv,
  message: DocumentQueueMessage,
  owner: DocumentAttempt,
  manifest: Pick<ChunkManifestEntry, "id" | "checksum" | "tokenEstimate">[],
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

  const db = scopeDocumentAttempt(getWorkerDb(env), owner, true, "completed");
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

  const insert = db.insert(aiTasks).values(task);
  const workflow = owner.workflowGeneration !== undefined;
  const upsert = workflow
    ? insert.onConflictDoNothing({ target: aiTasks.idempotencyKey })
    : insert.onConflictDoUpdate({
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
  const [persisted] = await upsert.returning({ id: aiTasks.id });
  if (!persisted && (!workflow || !runtimeV2Enabled)) return;
  const resolvedTaskId =
    persisted?.id ??
    existingTask?.id ??
    (
      await db
        .select({ id: aiTasks.id })
        .from(aiTasks)
        .where(eq(aiTasks.idempotencyKey, idempotencyKey))
        .limit(1)
    )[0]?.id;
  if (!resolvedTaskId) return;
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
      await createNewLlmJob(db, {
        id: resolvedTaskId,
        worker: "ai",
        jobType: task.taskType,
        patientId: message.patientId,
        requestedBy: message.patientId,
        priority: taskPriority,
        idempotencyKey,
        payload: canonicalPayload,
        availableAt: now,
        queuedAt: now,
        legacyTable: "ai_tasks",
        legacyJobId: resolvedTaskId,
      });
    } else {
      if (workflow) return;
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

  const [current] = await db
    .select({ id: documentProcessingJobs.id })
    .from(documentProcessingJobs)
    .where(
      and(
        eq(documentProcessingJobs.id, owner.jobId),
        documentAttemptFence(owner, true, "completed"),
      ),
    )
    .limit(1);
  if (!current) return;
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
    // Both queues have durable sweepers. A lost send acknowledgement may
    // arrive after a consumer claimed the task; preserve that consumer's lease.
    if (workflow) {
      logger.warn("Document follow-up dispatch awaits reconciliation", {
        taskId: resolvedTaskId,
      });
      return;
    }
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

/** Finalize a normal upload using the claim and revision that produced its insight. */
export async function finalizeDocumentAttempt({
  env,
  message,
  owner,
  ingestion,
  structured,
  terminalDocumentType,
  jobLanguage,
  jobLogger,
  metrics,
}: {
  env: DocumentWorkerEnv;
  message: DocumentQueueMessage;
  owner: DocumentAttempt;
  ingestion: DocumentIngestionResult;
  structured: StructuredExtractionResult | null;
  terminalDocumentType: string | null;
  jobLanguage: LanguageCode;
  jobLogger: QueueLogger;
  metrics: MetricsDispatcher;
}): Promise<"completed" | "manual_review" | "stale"> {
  if (
    message.jobId !== owner.jobId ||
    message.documentId !== owner.documentId ||
    message.patientId !== owner.patientId
  ) {
    throw new Error(
      "Document finalization message does not match its claimed attempt",
    );
  }
  let db = scopeDocumentAttempt(getWorkerDb(env), owner, true, "processing");
  const published = await upsertDocumentInsight(
    env,
    message,
    owner,
    ingestion,
    structured,
  );
  if (!published) {
    const latest = await getLatestDocumentJobId(db, message.documentId);
    if (latest && latest !== message.jobId)
      await markJobSuperseded(env, owner, latest);
    return "stale";
  }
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
      owner,
      (_message, latestJobId) => markJobSuperseded(env, owner, latestJobId),
    );
    db = scopeDocumentAttempt(getWorkerDb(env), owner);
    if (markedAsLatest)
      await finalizeJobPayment(db, message.jobId, "document_ingestion", true);
    if (!markedAsLatest) {
      jobLogger.info("Skipping manual review for stale job", {
        documentId: message.documentId,
        jobId: message.jobId,
      });
      return "stale";
    }
    await writeTerminalDocumentType(
      db,
      message,
      terminalDocumentType,
      jobLogger,
      owner.expectedAttempt,
    );
    jobLogger.warn("Document marked for manual review", {
      reason: reasonDetail,
      manualReviewReason: ingestion.manualReviewReason ?? null,
    });
    if (owner.workflowGeneration)
      await db
        .update(documentProcessingJobs)
        .set({ publicationPending: false })
        .where(eq(documentProcessingJobs.id, owner.jobId));
    return "manual_review";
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
        db: getWorkerDb(env),
        documentId: message.documentId,
        patientId: message.patientId,
        jobId: message.jobId,
        expectedAttempt: owner.expectedAttempt,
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
  }

  const completedAsLatest = await completeJob(env, message, owner);
  db = scopeDocumentAttempt(getWorkerDb(env), owner);
  if (completedAsLatest) {
    await writeTerminalDocumentType(
      db,
      message,
      terminalDocumentType,
      jobLogger,
      owner.expectedAttempt,
    );
    await refreshPatientSnapshotAfterExtraction({
      db: getWorkerDb(env),
      jobDb: db,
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
        owner,
        ingestion.chunkManifest,
        jobLogger,
      );
    } else {
      jobLogger.info("Skipping AI follow-up due to empty chunk manifest");
    }
    if (owner.workflowGeneration)
      await db
        .update(documentProcessingJobs)
        .set({ publicationPending: false })
        .where(eq(documentProcessingJobs.id, owner.jobId));
  } else {
    jobLogger.info("Skipping AI follow-up for stale job", {
      documentId: message.documentId,
      jobId: message.jobId,
    });
  }

  return completedAsLatest ? "completed" : "stale";
}
