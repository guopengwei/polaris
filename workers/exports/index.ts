import { createAlertDispatcher } from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import {
  assertCampaignExportMessage,
  type CampaignExportQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";

import {
  campaignExportJobs,
  integrationDeadLetters,
} from "~/lib/database/schema";
import { DataExportError } from "~/lib/services/errors";
import { generatePatientDataExport } from "~/lib/services/patient-data-export.server";

export type ExportWorkerEnv = Env;

const CAMPAIGN_EXPORT_QUEUE_NAME = "polaris-campaign-exports";
const MAX_EXPORT_ATTEMPTS = 5;
const EXPORT_RETRY_SCHEDULE_SECONDS = [15, 60, 120, 300, 600];

class CampaignExportWorkerError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean = true,
  ) {
    super(message);
    this.name = "CampaignExportWorkerError";
  }
}

async function handleQueue(
  batch: MessageBatch<CampaignExportQueueMessage>,
  env: ExportWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "campaign-export-worker",
    new Request("https://queue.internal"),
    env,
    execution,
  );
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "campaign-exports",
    logger: context.logger,
  });
  const alerts = createAlertDispatcher(env, context.logger, "campaign-export");

  for (const message of batch.messages) {
    const payload = assertCampaignExportMessage(message.body);
    const logger = context.logger.child({
      jobId: payload.jobId,
      campaignId: payload.campaignId,
    });
    const start = context.now();
    try {
      await processCampaignExportMessage(env, payload, metrics, logger);
      metrics.queueJob({
        queue: "CAMPAIGN_EXPORT_QUEUE",
        jobType: "campaign_export",
        status: "succeeded",
        durationMs: context.now() - start,
        attempts: message.attempts,
        traceId: context.traceId,
        requestId: context.requestId,
      });
      message.ack();
    } catch (error) {
      const failure =
        error instanceof CampaignExportWorkerError
          ? error
          : new CampaignExportWorkerError(String(error));

      metrics.queueJob({
        queue: "CAMPAIGN_EXPORT_QUEUE",
        jobType: "campaign_export",
        status: "failed",
        durationMs: context.now() - start,
        attempts: message.attempts,
        error: failure.message,
        traceId: context.traceId,
        requestId: context.requestId,
      });

      logger.error("Campaign export job failed", {
        error: failure.message,
        retryable: failure.retryable,
        attempts: message.attempts,
      });

      if (failure.retryable && message.attempts < MAX_EXPORT_ATTEMPTS) {
        const delaySeconds = computeExportRetryDelay(message.attempts + 1);
        if (delaySeconds > 0) {
          message.retry({ delaySeconds });
        } else {
          message.retry();
        }
        logger.warn("Retrying campaign export job", {
          delaySeconds,
        });
        continue;
      }

      message.ack();
      await recordCampaignExportDeadLetter(
        env,
        payload,
        failure,
        message.attempts,
      );
      await alerts.notify({
        worker: "campaign-export-worker",
        severity: "critical",
        message: `Campaign export ${payload.jobId} moved to dead letter`,
        kind: "campaign_export.dead_letter",
        context: {
          campaignId: payload.campaignId,
          attempts: message.attempts,
          retryable: failure.retryable,
        },
      });
    }
  }
}

async function processCampaignExportMessage(
  env: ExportWorkerEnv,
  message: CampaignExportQueueMessage,
  metrics: MetricsDispatcher,
  logger: ReturnType<typeof createWorkerContext>["logger"],
) {
  const db = getWorkerDb(env);
  const job = await db
    .select()
    .from(campaignExportJobs)
    .where(eq(campaignExportJobs.id, message.jobId))
    .limit(1)
    .then((rows) => rows[0] as CampaignExportJob | undefined);

  if (!job) {
    logger.warn("Campaign export job not found", { jobId: message.jobId });
    return;
  }

  if (job.status === "completed") {
    logger.info("Campaign export job already completed");
    return;
  }

  const now = new Date();
  await db
    .update(campaignExportJobs)
    .set({
      status: "processing",
      startedAt: now,
      errorCode: null,
      errorMessage: null,
    })
    .where(eq(campaignExportJobs.id, message.jobId));

  try {
    const result = await generatePatientDataExport(
      {
        patientId: message.patientId,
        campaignId: message.campaignId,
        requestedBy: message.requestedBy,
        includeDocuments: message.includeDocuments,
        includeBiomarkers: message.includeBiomarkers,
        includeTimeline: message.includeTimeline,
        metadata: message.metadata ?? undefined,
      },
      db,
    );

    await db
      .update(campaignExportJobs)
      .set({
        status: "completed",
        recordCount: result.recordCount,
        completedAt: new Date(),
      })
      .where(eq(campaignExportJobs.id, message.jobId));

    metrics.record("campaign_export.completed", {
      dims: {
        campaignId: message.campaignId,
      },
      values: {
        recordCount: result.recordCount,
      },
    });
  } catch (error) {
    const exportError =
      error instanceof DataExportError
        ? error
        : new DataExportError("Unexpected export failure.", 500);

    await db
      .update(campaignExportJobs)
      .set({
        status: "failed",
        errorCode:
          exportError instanceof DataExportError
            ? "DATA_EXPORT_ERROR"
            : "ERROR",
        errorMessage: exportError.message,
        completedAt: new Date(),
      })
      .where(eq(campaignExportJobs.id, message.jobId));

    const retryable = !(error instanceof DataExportError);
    throw new CampaignExportWorkerError(exportError.message, retryable);
  }
}

async function handleFetch(
  request: Request,
  env: ExportWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "campaign-export-worker",
    request,
    env,
    execution,
  );

  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "campaign-exports",
    logger: context.logger,
  });

  const composed = async () => {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      const db = getWorkerDb(env);
      const queued = await db
        .select({ count: campaignExportJobs.id })
        .from(campaignExportJobs)
        .where(eq(campaignExportJobs.status, "queued"))
        .then((rows) => rows[0]?.count ?? 0);

      return jsonResponse({
        status: "ok" as const,
        queuedJobs: queued,
        queueBound: Boolean(context.bindings.queues.campaignExport),
      });
    }

    throw new HttpError(404, "Not Found");
  };

  const start = context.now();
  try {
    const response = await composed();
    metrics.httpRequest({
      method: request.method,
      path: new URL(request.url).pathname,
      status: response.status,
      durationMs: context.now() - start,
    });
    return response;
  } catch (error) {
    const failure =
      error instanceof HttpError ? error : new HttpError(500, "Internal Error");
    metrics.httpRequest({
      method: request.method,
      path: new URL(request.url).pathname,
      status: failure.status,
      durationMs: context.now() - start,
      error: failure.message,
    });
    return jsonResponse(
      { status: "error", message: failure.message },
      { status: failure.status },
    );
  }
}

export default {
  async fetch(
    request: Request,
    env: ExportWorkerEnv,
    execution: ExecutionContext,
  ) {
    return handleFetch(request, env, execution);
  },
  async queue(
    batch: MessageBatch<CampaignExportQueueMessage>,
    env: ExportWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },
};
type CampaignExportJob = typeof campaignExportJobs.$inferSelect;

function computeExportRetryDelay(attempt: number): number {
  if (attempt <= 0) {
    return 0;
  }
  const index = Math.min(attempt - 1, EXPORT_RETRY_SCHEDULE_SECONDS.length - 1);
  return EXPORT_RETRY_SCHEDULE_SECONDS[index] ?? 0;
}

async function recordCampaignExportDeadLetter(
  env: ExportWorkerEnv,
  payload: CampaignExportQueueMessage,
  error: Error,
  attempts: number,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db.insert(integrationDeadLetters).values({
    id: crypto.randomUUID(),
    queueName: CAMPAIGN_EXPORT_QUEUE_NAME,
    payload: JSON.stringify({
      jobId: payload.jobId,
      campaignId: payload.campaignId,
      patientId: payload.patientId,
      requestedBy: payload.requestedBy,
      metadata: payload.metadata ?? null,
    }),
    lastError: error.message,
    attempts,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
}
