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
import { withStagingMaintenance } from "@workers/shared/staging-maintenance";
import { and, eq, isNull, lte, or } from "drizzle-orm";

import {
  campaignExportJobs,
  integrationDeadLetters,
} from "~/lib/database/schema";
import { recoverPendingCampaignExportDispatches } from "~/lib/services/campaign-exports.server";
import { DataExportError } from "~/lib/services/errors";
import { generatePatientDataExport } from "~/lib/services/patient-data-export.server";

export type ExportWorkerEnv = Env & {
  RESEARCH_EXPORT_RELEASE_APPROVED?: string;
};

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

      await recordCampaignExportDeadLetter(
        env,
        payload,
        failure,
        message.attempts,
      );
      await getWorkerDb(env)
        .update(campaignExportJobs)
        .set({
          status: "failed",
          leaseExpiresAt: null,
          executionToken: null,
          completedAt: new Date(),
        })
        .where(
          and(
            eq(campaignExportJobs.id, payload.jobId),
            eq(campaignExportJobs.status, "queued"),
          ),
        );
      message.ack();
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

  if (job.status === "canceled") {
    logger.info("Campaign export job canceled");
    return;
  }

  if (job.status === "failed") {
    await recordCampaignExportDeadLetter(
      env,
      message,
      new Error(job.errorCode ?? "export_failed"),
      job.executionAttempts,
    );
    return;
  }
  if (
    job.status === "processing" &&
    job.leaseExpiresAt &&
    job.leaseExpiresAt > new Date()
  )
    throw new CampaignExportWorkerError("export_lease_active");
  if (job.availableAt && job.availableAt > new Date())
    throw new CampaignExportWorkerError("export_retry_not_due");
  if (job.executionAttempts >= MAX_EXPORT_ATTEMPTS)
    throw new CampaignExportWorkerError("export_attempts_exhausted", false);

  if (job.patientId && job.patientId !== message.patientId) {
    logger.error("Campaign export job patient mismatch");

    await db
      .update(campaignExportJobs)
      .set({
        status: "failed",
        errorCode: "PATIENT_MISMATCH",
        errorMessage: null,
        completedAt: new Date(),
      })
      .where(
        and(
          eq(campaignExportJobs.id, message.jobId),
          eq(campaignExportJobs.status, job.status),
        ),
      );

    return;
  }

  // New queue deliveries are wake-ups; the admitted scope remains in D1.
  if (job.requestBinding) {
    let admitted: CampaignExportQueueMessage;
    try {
      admitted = assertCampaignExportMessage(JSON.parse(job.payload ?? ""));
    } catch {
      throw new CampaignExportWorkerError("export_admission_missing", false);
    }
    if (
      admitted.jobId !== job.id ||
      admitted.patientId !== job.patientId ||
      admitted.requestedBy !== job.requestedBy ||
      admitted.campaignId !== job.campaignId ||
      typeof admitted.metadata?.consentRevision !== "string"
    ) {
      throw new CampaignExportWorkerError("export_admission_mismatch", false);
    }
    message = admitted;
  }

  const now = new Date();
  const executionToken = crypto.randomUUID();
  const claimResult = await db
    .update(campaignExportJobs)
    .set({
      status: "processing",
      executionToken,
      patientId: message.patientId,
      executionAttempts: job.executionAttempts + 1,
      leaseExpiresAt: new Date(now.getTime() + 15 * 60_000),
      startedAt: now,
      queueEnqueuedAt: job.queueEnqueuedAt ?? now,
      lastDispatchError: null,
      errorCode: null,
      errorMessage: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(campaignExportJobs.id, message.jobId),
        or(
          eq(campaignExportJobs.status, "queued"),
          and(
            eq(campaignExportJobs.status, "processing"),
            or(
              isNull(campaignExportJobs.leaseExpiresAt),
              lte(campaignExportJobs.leaseExpiresAt, now),
            ),
          ),
        ),
        eq(campaignExportJobs.executionAttempts, job.executionAttempts),
      ),
    );

  const claimChanges = resolveD1Changes(claimResult);
  if (claimChanges === 0) {
    logger.info("Campaign export job already claimed");
    return;
  }

  const refreshed = await db
    .select({ status: campaignExportJobs.status })
    .from(campaignExportJobs)
    .where(eq(campaignExportJobs.id, message.jobId))
    .limit(1)
    .then((rows) => rows[0]?.status ?? null);

  if (refreshed === "canceled") {
    logger.info("Campaign export job canceled before processing started");
    return;
  }

  try {
    const result = await generatePatientDataExport(
      {
        patientId: message.patientId,
        campaignId: message.campaignId,
        requestedBy: message.requestedBy,
        includeDocuments: message.includeDocuments,
        includeBiomarkers: message.includeBiomarkers,
        includeTimeline: message.includeTimeline,
        metadata: {
          ...(message.metadata ?? {}),
          jobId: message.jobId,
        },
        execution: { jobId: message.jobId, token: executionToken },
        releaseApproved:
          env.RESEARCH_EXPORT_RELEASE_APPROVED?.trim().toLowerCase() === "true",
      },
      db,
    );

    // The publication trigger already closed this execution in the same
    // statement as audit and reward. Never write another outcome on replay.
    const completed = await db.query.campaignExportJobs.findFirst({
      columns: { id: true },
      where: and(
        eq(campaignExportJobs.id, message.jobId),
        eq(campaignExportJobs.status, "completed"),
        eq(campaignExportJobs.patientId, message.patientId),
        eq(campaignExportJobs.campaignId, message.campaignId),
        eq(campaignExportJobs.recordCount, result.recordCount),
      ),
    });
    if (!completed) throw new Error("export_completion_unconfirmed");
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
        : new DataExportError("unexpected_error", 500);

    const failed = await db
      .update(campaignExportJobs)
      .set({
        status:
          exportError.code === "consent_required"
            ? "canceled"
            : !(error instanceof DataExportError) &&
                job.executionAttempts + 1 < MAX_EXPORT_ATTEMPTS
              ? "queued"
              : "failed",
        executionToken: null,
        leaseExpiresAt: null,
        availableAt: new Date(
          Date.now() +
            computeExportRetryDelay(job.executionAttempts + 2) * 1000,
        ),
        queueEnqueuedAt: null,
        errorCode:
          exportError.code === "consent_required"
            ? "CONSENT_REVOKED"
            : exportError.code,
        errorMessage: null,
        completedAt: new Date(),
      })
      .where(
        and(
          eq(campaignExportJobs.id, message.jobId),
          eq(campaignExportJobs.status, "processing"),
          eq(campaignExportJobs.executionToken, executionToken),
        ),
      );

    if (resolveD1Changes(failed) === 0) return;
    if (exportError.code === "consent_required") {
      logger.info("Campaign export canceled (consent revoked)");
      metrics.record("campaign_export.canceled", {
        dims: { campaignId: message.campaignId },
        values: { count: 1 },
      });
      return;
    }

    const retryable =
      !(error instanceof DataExportError) &&
      job.executionAttempts + 1 < MAX_EXPORT_ATTEMPTS;
    throw new CampaignExportWorkerError(exportError.code, retryable);
  }
}

function resolveD1Changes(result: unknown): number | null {
  if (!result || typeof result !== "object") {
    return null;
  }

  const meta = (result as { meta?: unknown }).meta;
  if (meta && typeof meta === "object") {
    const changes = (meta as { changes?: unknown }).changes;
    if (typeof changes === "number" && Number.isFinite(changes)) {
      return changes;
    }
  }

  const directChanges = (result as { changes?: unknown }).changes;
  if (typeof directChanges === "number" && Number.isFinite(directChanges)) {
    return directChanges;
  }

  return null;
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
      return jsonResponse({ status: "ok" as const });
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

const handlers = {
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
  async scheduled(event: ScheduledEvent, env: ExportWorkerEnv) {
    await recoverPendingCampaignExportDispatches(env, {
      now: new Date(event.scheduledTime),
      database: getWorkerDb(env),
    });
  },
};

export default withStagingMaintenance("campaign-exports", handlers);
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
  await db
    .insert(integrationDeadLetters)
    .values({
      id: `export:${payload.jobId}`,
      queueName: CAMPAIGN_EXPORT_QUEUE_NAME,
      payload: JSON.stringify({ jobId: payload.jobId }),
      lastError: error.message,
      attempts,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
}
