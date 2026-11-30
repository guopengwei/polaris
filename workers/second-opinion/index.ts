import { createAlertDispatcher } from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import {
  buildDeidentifiedResearchBrief,
  GoogleGroundedEvidenceTransformer,
  GoogleInteractionsGroundedEvidenceCollector,
  type GroundedClaimV1,
  type GroundedEvidenceBundleV1,
  GroundedEvidenceError,
  isGroundedEvidenceBundleV1,
} from "@workers/shared/grounded-evidence";
import { resolveGuidelineContent } from "@workers/shared/guideline-content";
import { jsonResponse } from "@workers/shared/http";
import {
  LanguageGenerationError,
  shouldApplyLanguageGuardrail,
} from "@workers/shared/language-guardrail";
import { isLlmJobRuntimeV2SecondOpinionEnabled } from "@workers/shared/llm-jobs/flags";
import { createSecondOpinionOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import {
  claimLlmJob,
  LlmJobEarlyDeliveryError,
  rescheduleLlmJob,
  terminalizeLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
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
import {
  loadLatestSnapshot,
  loadSnapshotByHash,
} from "@workers/shared/patient-snapshot";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertSecondOpinionMessage,
  llmJobQueueMessageSchema,
  type SecondOpinionQueueMessage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { Router } from "@workers/shared/router";
import { and, eq, inArray } from "drizzle-orm";
import { analysisArtifactId } from "~/lib/analysis-report/artifact-identity";
import { getRequestedAnalysisReportVersions } from "~/lib/analysis-report/versioning";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  guidelineJobs,
  integrationDeadLetters,
  secondOpinionReports,
} from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { SecondOpinionPayload } from "~/lib/second-opinion/contract";
import {
  completePersistedAnalysisReportUpgradeByJob,
  releaseFailedAnalysisReportUpgradeJob,
} from "~/lib/services/analysis-report-upgrade.server";
import { hydrateSecondOpinionMessageFromCanonicalJob } from "./queue-payload";
import { computeSecondOpinionRetryPlan } from "./retry";
import {
  createSecondOpinionClient,
  createSecondOpinionJobImpl,
  DEFAULT_SECOND_OPINION_HASH,
  findAnalysisRun,
  loadJob,
  loadSecondOpinion,
  MAX_JOB_LATENCY_MS,
  normaliseSecondOpinionLanguage,
  performSecondOpinion,
  SECOND_OPINION_MAX_ATTEMPTS,
  SECOND_OPINION_MODEL,
  SECOND_OPINION_QUESTIONS,
  SECOND_OPINION_QUEUE_NAME,
  type SecondOpinionRouteContext,
  type SecondOpinionScheduleRequest,
  type SecondOpinionWorkerEnv,
  serializeSecondOpinion,
  updateSecondOpinionStage,
  upsertSecondOpinion,
} from "./shared";
import {
  STALE_SECOND_OPINION_ERROR,
  sweepStaleSecondOpinionJobs,
} from "./sweeper";

const router = new Router<SecondOpinionWorkerEnv>();
type SecondOpinionJobRow = typeof guidelineJobs.$inferSelect;
const SECOND_OPINION_RUNTIME_V2_RETRY_DELAY_SECONDS = 15;
const SECOND_OPINION_RUNTIME_V2_LEASE_MS = 10 * 60_000;

const composedFetchHandler: Handler<SecondOpinionWorkerEnv> = composeMiddleware(
  (context) => router.handle(context),
  [
    createErrorMiddleware<SecondOpinionWorkerEnv>(),
    createRequestMetricsMiddleware<SecondOpinionWorkerEnv>({
      scope: "second-opinion",
    }),
  ],
);

router.get("/health", handleHealth);
router.post("/v1/guidelines/second-opinion", handleRunSecondOpinion);
router.get("/v1/guidelines/second-opinion", handleGetSecondOpinion);
router.post(
  "/v1/guidelines/jobs/second-opinion",
  handleScheduleSecondOpinionJob,
);

async function handleHealth(_context: SecondOpinionRouteContext) {
  return jsonResponse({ status: "ok" as const });
}

function isSecondOpinionRuntimeV2Enabled(env: SecondOpinionWorkerEnv): boolean {
  return isLlmJobRuntimeV2SecondOpinionEnabled(env);
}

async function handleRunSecondOpinion(context: SecondOpinionRouteContext) {
  ensureAuthorized(context);
  const { patientId, guidelineId, contextHash, questions, force, language } =
    await parseJsonBody<{
      patientId: string;
      guidelineId: string;
      contextHash?: string;
      questions?: unknown[];
      force?: boolean;
      language?: string;
    }>(context.request, {
      patientId: "string",
      guidelineId: "string",
      contextHash: "string?",
      questions: "array?",
      force: "boolean?",
      language: "string?",
    });

  const resolvedLanguage = normaliseSecondOpinionLanguage(language);
  const versions = getRequestedAnalysisReportVersions(
    context.env,
    "second_opinion",
  );
  const customQuestions = normaliseQuestionInput(questions);
  const questionSet = buildQuestionSet(customQuestions);
  const questionHash = await deriveQuestionHash(questionSet, resolvedLanguage);

  const snapshot = contextHash
    ? await loadSnapshotByHash(context, patientId, contextHash)
    : await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(
      404,
      contextHash
        ? "No context snapshot found for provided hash"
        : "No context snapshot available for patient",
      {
        code: "snapshot_missing",
        expose: true,
      },
    );
  }

  const analysis = await findAnalysisRun(context, {
    patientId,
    guidelineId,
    contextHash: snapshot.inputHash,
    language: resolvedLanguage,
    versions: getRequestedAnalysisReportVersions(context.env, "guideline"),
  });
  const existing = await loadSecondOpinion(
    context,
    patientId,
    guidelineId,
    snapshot.inputHash,
    questionHash,
    resolvedLanguage,
    versions,
    { requireCurrentEvidence: true, analysisRunId: analysis?.id ?? null },
  );
  const serializedExisting = existing ? serializeSecondOpinion(existing) : null;
  if (
    existing?.status === "completed" &&
    !force &&
    serializedExisting?.report
  ) {
    return jsonResponse({
      cached: true as const,
      report: serializedExisting,
    });
  }

  if (versions.schemaVersion === 2 && !analysis) {
    throw new HttpError(
      409,
      "A current guideline analysis is required before second opinion",
      { code: "report_dependency_upgrade_required", expose: true },
    );
  }
  if (
    context.env.GROUNDED_EVIDENCE_V1_SECOND_OPINION === "true" &&
    versions.promptVersion >= 3
  ) {
    throw new HttpError(
      409,
      "Grounded second opinion must use the scheduled report workflow",
      { code: "grounded_workflow_required", expose: true },
    );
  }

  const logger = context.logger.child({
    channel: "second-opinion",
    patientId,
    guidelineId,
    contextHash: snapshot.inputHash,
  });
  const gemini = createSecondOpinionClient(context);
  const startedAt = Date.now();
  const guidelineContent = resolveGuidelineContent(guidelineId);
  const payload = await performSecondOpinion(
    gemini,
    snapshot.summary ?? "",
    resolveAnalysisPayload(analysis ?? null, snapshot.summary ?? ""),
    guidelineId,
    guidelineContent,
    resolvedLanguage,
    { questions: questionSet, promptVersion: versions.promptVersion },
  );
  const latencyMs = Date.now() - startedAt;

  const stored = await upsertSecondOpinion(
    context,
    {
      patientId,
      guidelineId,
      contextHash: snapshot.inputHash,
      questionHash,
      questions: questionSet,
      analysisRunId: analysis?.id ?? null,
      payload,
      latencyMs,
      language: resolvedLanguage,
      versions,
    },
    logger,
  );

  return jsonResponse({
    cached: false as const,
    report: serializeSecondOpinion(stored),
  });
}

async function handleGetSecondOpinion(context: SecondOpinionRouteContext) {
  ensureAuthorized(context);
  const url = new URL(context.request.url);
  const patientId = url.searchParams.get("patientId");
  const guidelineId = url.searchParams.get("guidelineId");
  if (!patientId || !guidelineId) {
    throw new HttpError(400, "patientId and guidelineId are required", {
      code: "missing_params",
      expose: true,
    });
  }
  const contextHash = url.searchParams.get("contextHash") ?? undefined;
  const resolvedLanguage = normaliseSecondOpinionLanguage(
    url.searchParams.get("language"),
  );
  const versions = getRequestedAnalysisReportVersions(
    context.env,
    "second_opinion",
  );
  let questionHash = url.searchParams.get("questionHash");
  if (!questionHash) {
    questionHash =
      resolvedLanguage === "en"
        ? DEFAULT_SECOND_OPINION_HASH
        : await deriveQuestionHash(buildQuestionSet([]), resolvedLanguage);
  }

  const record = await loadSecondOpinion(
    context,
    patientId,
    guidelineId,
    contextHash,
    questionHash,
    resolvedLanguage,
    versions,
  );
  if (!record) {
    throw new HttpError(404, "Second opinion not found", {
      code: "second_opinion_missing",
      expose: true,
    });
  }

  if (record.status === "pending") {
    throw new HttpError(409, "Second opinion is still processing", {
      code: "second_opinion_pending",
      expose: true,
    });
  }

  if (record.status === "failed") {
    throw new HttpError(500, "Second opinion failed", {
      code: "second_opinion_failed",
      expose: true,
    });
  }

  const serialized = serializeSecondOpinion(record);
  if (!serialized.report) {
    throw new HttpError(500, "Second opinion report is invalid", {
      code: "second_opinion_invalid",
      expose: true,
    });
  }

  return jsonResponse({
    cached: true as const,
    report: serialized,
  });
}

async function handleScheduleSecondOpinionJob(
  context: SecondOpinionRouteContext,
) {
  ensureAuthorized(context);
  const {
    jobId,
    patientId,
    guidelineId,
    contextHash,
    questions,
    force,
    language,
    recoveryDeadLetterId,
    recoveryOriginalJobId,
  } = await parseJsonBody<SecondOpinionScheduleRequest>(context.request, {
    jobId: "string?",
    patientId: "string",
    guidelineId: "string",
    contextHash: "string?",
    questions: "array?",
    force: "boolean?",
    language: "string?",
    recoveryDeadLetterId: "string?",
    recoveryOriginalJobId: "string?",
  });

  const resolvedLanguage = normaliseSecondOpinionLanguage(language);
  const customQuestions = normaliseQuestionInput(questions);
  const questionSet = buildQuestionSet(customQuestions);
  const questionHash = await deriveQuestionHash(questionSet, resolvedLanguage);

  const job = await createSecondOpinionJobImpl(context, {
    jobId,
    patientId,
    guidelineId,
    contextHash,
    questions: customQuestions,
    questionHash,
    force,
    language: resolvedLanguage,
    recoveryDeadLetterId,
    recoveryOriginalJobId,
  });

  if (job.cached) {
    return jsonResponse({
      jobId: job.id,
      queued: false as const,
      cached: true as const,
      contextHash: job.contextHash,
    });
  }

  if (job.id && !job.queued) {
    return jsonResponse({
      jobId: job.id,
      queued: false as const,
      cached: false as const,
      contextHash: job.contextHash,
    });
  }

  return jsonResponse({
    jobId: job.id,
    queued: true as const,
    cached: false as const,
    contextHash: job.contextHash,
  });
}

async function handleQueue(
  batch: MessageBatch<unknown>,
  env: SecondOpinionWorkerEnv,
  execution: ExecutionContext,
) {
  const baseContext = createWorkerContext(
    "second-opinion-worker",
    new Request("https://queue.internal/second-opinion"),
    env,
    execution,
  );
  const logger = baseContext.logger.child({ channel: "queue" });
  const metrics = createMetricsDispatcher({
    dataset: baseContext.bindings.metrics,
    scope: "second-opinion",
    logger,
  });
  const alerts = createAlertDispatcher(env, logger, "second-opinion-worker");
  const db = getWorkerDb(env);
  const runtimeV2Enabled = isSecondOpinionRuntimeV2Enabled(env);

  for (const message of batch.messages) {
    let payload: SecondOpinionQueueMessage | null = null;
    let canonicalGuard: {
      jobId: string;
      attempt: number;
      traceId: string;
    } | null = null;

    const canonicalParse = runtimeV2Enabled
      ? llmJobQueueMessageSchema.safeParse(message.body)
      : null;
    if (canonicalParse?.success) {
      const canonicalMessage = canonicalParse.data;
      try {
        if (canonicalMessage.worker !== "second-opinion") {
          message.ack();
          logger.warn("Skipping non-second-opinion canonical queue message", {
            messageId: message.id,
            worker: canonicalMessage.worker,
            jobId: canonicalMessage.jobId,
          });
          continue;
        }

        const claimed = await claimLlmJob(
          db,
          {
            jobId: canonicalMessage.jobId,
            worker: "second-opinion",
            traceId: canonicalMessage.traceId,
            dispatchGeneration: canonicalMessage.dispatchGeneration,
            leaseMs: SECOND_OPINION_RUNTIME_V2_LEASE_MS,
            ownerTerminalizer: createSecondOpinionOwnerTerminalizer(db),
          },
          {
            metrics,
            logger,
            requestId: baseContext.requestId,
            traceId: canonicalMessage.traceId,
          },
        );

        if (claimed?.kind !== "claimed" || !claimed.job.traceId) {
          metrics.record("llm_job.stale_write_skipped", {
            dims: {
              worker: "second-opinion",
              jobType: canonicalMessage.jobType,
              phase: canonicalMessage.phase,
              status: "claim_conflict",
            },
            values: { count: 1 },
            traceId: canonicalMessage.traceId,
            requestId: baseContext.requestId,
          });
          message.ack();
          logger.info(
            "Skipping stale canonical second-opinion queue message (claim did not acquire row)",
            {
              messageId: message.id,
              jobId: canonicalMessage.jobId,
            },
          );
          continue;
        }

        canonicalGuard = {
          jobId: claimed.job.id,
          attempt: claimed.job.attempt,
          traceId: claimed.job.traceId,
        };
        payload = hydrateSecondOpinionMessageFromCanonicalJob(claimed.job);
      } catch (error) {
        if (canonicalGuard) {
          await terminalizeLlmJob(db, {
            ...canonicalGuard,
            owner: createSecondOpinionOwnerTerminalizer(db),
            outcome: {
              status: "failed",
              code: "second_opinion_payload_invalid",
            },
          });
          logger.error("Invalid stored second-opinion job payload", {
            failureCode: "second_opinion_payload_invalid",
            traceId: canonicalMessage.traceId,
          });
          message.ack();
        } else {
          const early = error instanceof LlmJobEarlyDeliveryError;
          message.retry({
            delaySeconds: early
              ? error.retryDelaySeconds
              : SECOND_OPINION_RUNTIME_V2_RETRY_DELAY_SECONDS,
          });
          logger.warn("Retrying canonical second-opinion claim", {
            failureCode: early ? "early_delivery" : "canonical_claim_failed",
            traceId: canonicalMessage.traceId,
          });
        }
        continue;
      }
    }

    if (!payload) {
      try {
        const parsed = assertSecondOpinionMessage(message.body);
        payload = {
          ...parsed,
          language: normaliseSecondOpinionLanguage(parsed.language),
        };
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        logger.error("Invalid second opinion queue payload", {
          messageId: message.id,
          error: failure.message,
        });
        message.ack();
        continue;
      }
    }

    const routeContext = Object.freeze({
      ...baseContext,
      request: new Request(
        `https://queue.internal/second-opinion/${payload.jobId}`,
      ),
      params: {},
      executionGuard: canonicalGuard,
    }) as SecondOpinionRouteContext;

    const jobLogger = logger.child({
      jobId: payload.jobId,
      messageId: message.id,
      attempts: message.attempts,
      traceId: payload.traceId,
      llmJobId: canonicalGuard?.jobId ?? null,
    });

    const startedAt = Date.now();

    try {
      const completedJob = await processSecondOpinionJob(
        routeContext,
        payload,
        jobLogger,
        metrics,
        canonicalGuard?.attempt ?? message.attempts,
      );

      if (canonicalGuard) {
        const completed = await terminalizeLlmJob(
          db,
          {
            jobId: canonicalGuard.jobId,
            attempt: canonicalGuard.attempt,
            traceId: canonicalGuard.traceId,
            owner: createSecondOpinionOwnerTerminalizer(db),
            outcome: { status: "completed" },
          },
          {
            metrics,
            logger: jobLogger,
            requestId: routeContext.requestId,
            traceId: payload.traceId,
          },
        );
        if (!completed) {
          jobLogger.warn("Skipped stale canonical completion write", {
            jobId: canonicalGuard.jobId,
            attempt: canonicalGuard.attempt,
          });
        }
      }

      if (completedJob.resultId) {
        await enqueueReportPdfJob({
          queue: routeContext.bindings.queues.pdf,
          logger: jobLogger,
          reportType: "second-opinion",
          reportId: completedJob.resultId,
          patientId: completedJob.patientId,
          language: payload.language,
          traceId: payload.traceId,
          metadata: {
            sourceJobId: completedJob.id,
          },
        });
      }

      message.ack();
      metrics.queueJob({
        queue: SECOND_OPINION_QUEUE_NAME,
        jobType: "second-opinion",
        status: "succeeded",
        durationMs:
          completedJob.completedAt && completedJob.queuedAt
            ? completedJob.completedAt.getTime() -
              completedJob.queuedAt.getTime()
            : Date.now() - startedAt,
        attempts: completedJob.attempts,
        traceId: payload.traceId,
        requestId: routeContext.requestId,
      });
      jobLogger.info("Second opinion job completed", {
        durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      const job = await loadJob(routeContext, payload.jobId);
      if (!job) {
        jobLogger.error("Second opinion job missing after failure", {
          error: failure.message,
        });
        message.ack();
        continue;
      }

      const retryPlan = determineRetryPlan(job, failure, message.attempts);
      await markSecondOpinionJobFailure(routeContext, job, failure, retryPlan);

      if (canonicalGuard) {
        if (retryPlan.retry) {
          const retryDelaySeconds =
            retryPlan.delaySeconds ??
            SECOND_OPINION_RUNTIME_V2_RETRY_DELAY_SECONDS;
          const availableAt = new Date(Date.now() + retryDelaySeconds * 1000);
          const rescheduled = await rescheduleLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
              availableAt,
              error: failure.message,
            },
            {
              metrics,
              logger: jobLogger,
              requestId: routeContext.requestId,
              traceId: payload.traceId,
            },
          );
          if (!rescheduled) {
            jobLogger.warn("Skipped stale canonical retry write", {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
            });
          }
        } else {
          const failedCanonical = await terminalizeLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
              owner: createSecondOpinionOwnerTerminalizer(db),
              outcome: { status: "failed", code: failure.message },
            },
            {
              metrics,
              logger: jobLogger,
              requestId: routeContext.requestId,
              traceId: payload.traceId,
            },
          );
          if (!failedCanonical) {
            jobLogger.warn("Skipped stale canonical failure write", {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
            });
          }
        }
      }

      if (
        !retryPlan.retry &&
        job.guidelineId &&
        job.contextHash &&
        job.questionHash
      ) {
        await markSecondOpinionReportFailure(routeContext, {
          executionId: job.id,
          patientId: job.patientId,
          guidelineId: job.guidelineId,
          contextHash: job.contextHash,
          questionHash: job.questionHash,
          language: job.language,
          versions: {
            promptVersion: job.promptVersion,
            schemaVersion: job.schemaVersion,
          },
        });
      }

      metrics.queueJob({
        queue: SECOND_OPINION_QUEUE_NAME,
        jobType: "second-opinion",
        status: retryPlan.retry ? "processing" : "failed",
        durationMs: Date.now() - startedAt,
        attempts: job.attempts,
        traceId: payload.traceId,
        requestId: routeContext.requestId,
        error: failure.message,
      });

      if (!retryPlan.retry) {
        await recordSecondOpinionDeadLetter(
          routeContext,
          job,
          payload,
          failure,
        );
        try {
          await alerts.notify({
            worker: "second-opinion-worker",
            severity: "warning",
            message: "Second opinion job failed permanently",
            kind: "second_opinion.job_failed",
            context: {
              jobId: job.id,
              attempts: job.attempts,
              error: failure.message,
            },
          });
        } catch (alertError) {
          jobLogger.warn("Second-opinion dead-letter alert failed", {
            error:
              alertError instanceof Error
                ? alertError.message
                : String(alertError),
          });
        }
        message.ack();
        continue;
      }

      if (retryPlan.delaySeconds && retryPlan.delaySeconds > 0) {
        message.retry({ delaySeconds: retryPlan.delaySeconds });
        jobLogger.warn("Retrying second opinion job", {
          error: failure.message,
          delaySeconds: retryPlan.delaySeconds,
        });
      } else {
        message.retry();
        jobLogger.warn("Retrying second opinion job immediately", {
          error: failure.message,
        });
      }
    }
  }
}

async function handleScheduled(
  event: ScheduledEvent,
  env: SecondOpinionWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "second-opinion-worker",
    new Request("https://scheduled.internal/second-opinion"),
    env,
    execution,
  );
  const logger = context.logger.child({
    channel: "scheduled",
    cron: event.cron,
  });
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "second-opinion",
    logger,
  });
  const startedAt = Date.now();
  const queue = context.env.SECOND_OPINION_QUEUE;
  const runtimeV2Enabled = isSecondOpinionRuntimeV2Enabled(context.env);

  if (!queue) {
    const error = new Error(
      "Second opinion queue binding missing for scheduled sweep",
    );
    logger.error(
      "Second-opinion stuck-job sweep cannot run without queue binding",
      {
        error: error.message,
      },
    );
    metrics.record("second_opinion.stuck_job_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: error.message,
    });
    throw error;
  }

  try {
    const db = getWorkerDb(context.env, context.executionGuard);
    const sweep = runtimeV2Enabled
      ? await (async () => {
          const canonicalSweep = await recoverAndSweepLlmJobs(db, queue, {
            worker: "second-opinion",
            ownerTerminalizer: createSecondOpinionOwnerTerminalizer(db),
            nowMs: event.scheduledTime,
            maxProcessingStalenessMs: MAX_JOB_LATENCY_MS,
            metrics,
            requestId: context.requestId,
            traceId: context.traceId,
          });
          const legacySweep = await sweepStaleSecondOpinionJobs(db, {
            nowMs: event.scheduledTime,
            maxLatencyMs: MAX_JOB_LATENCY_MS,
            skipCanonicalOwned: true,
          });
          return {
            requeued: canonicalSweep.requeued,
            markedFailed: canonicalSweep.markedFailed + legacySweep.sweptJobs,
            reportsMarkedFailed: legacySweep.reportsMarkedFailed,
          };
        })()
      : await (async () => {
          const legacySweep = await sweepStaleSecondOpinionJobs(db, {
            nowMs: event.scheduledTime,
            maxLatencyMs: MAX_JOB_LATENCY_MS,
          });
          return {
            requeued: 0,
            markedFailed: legacySweep.sweptJobs,
            reportsMarkedFailed: legacySweep.reportsMarkedFailed,
          };
        })();

    metrics.record("second_opinion.stuck_job_sweep", {
      dims: { status: "succeeded" },
      values: {
        durationMs: Date.now() - startedAt,
        requeued: sweep.requeued,
        markedFailed: sweep.markedFailed,
      },
      traceId: context.traceId,
      requestId: context.requestId,
    });

    if (sweep.requeued > 0 || sweep.markedFailed > 0) {
      logger.warn("Second-opinion stale-job sweep completed with changes", {
        reason: STALE_SECOND_OPINION_ERROR,
        runtimeV2Enabled,
        requeued: sweep.requeued,
        sweptJobs: sweep.markedFailed,
        reportsMarkedFailed: sweep.reportsMarkedFailed,
        maxJobLatencyMs: MAX_JOB_LATENCY_MS,
      });
      return;
    }

    logger.info("Second-opinion stale-job sweep completed", {
      runtimeV2Enabled,
      requeued: 0,
      sweptJobs: 0,
      reportsMarkedFailed: 0,
      maxJobLatencyMs: MAX_JOB_LATENCY_MS,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.error("Second-opinion stale-job sweep failed", {
      error: failure.message,
      stack: failure.stack,
    });
    metrics.record("second_opinion.stuck_job_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: failure.message,
    });
    throw failure;
  }
}

async function processSecondOpinionJob(
  context: SecondOpinionRouteContext,
  payload: SecondOpinionQueueMessage,
  logger: ReturnType<SecondOpinionRouteContext["logger"]["child"]>,
  metrics: MetricsDispatcher,
  messageAttempts: number,
): Promise<SecondOpinionJobRow> {
  const existingJob = await loadJob(context, payload.jobId);
  if (!existingJob) {
    throw new Error(`Second opinion job ${payload.jobId} not found`);
  }

  // Idempotency guard: queue messages can be delivered more than once. Avoid
  // regressing status or re-running work for already-finalized jobs.
  if (existingJob.status === "completed" || existingJob.status === "failed") {
    logger.info("Skipping duplicate queue message for finalized job", {
      status: existingJob.status,
      messageAttempts,
      recordedAttempts: existingJob.attempts ?? 0,
    });
    return existingJob;
  }

  const recoveredSecondOpinionJob = await recoverCompletedSecondOpinionJob(
    context,
    existingJob,
    payload,
    logger,
  );
  if (recoveredSecondOpinionJob) {
    return recoveredSecondOpinionJob;
  }

  // If the job is already marked as processing and this delivery attempt is not
  // newer than what we've recorded, treat it as a concurrent duplicate.
  if (
    !context.executionGuard &&
    existingJob.status === "processing" &&
    messageAttempts <= (existingJob.attempts ?? 0)
  ) {
    logger.info("Skipping duplicate queue message for in-flight job", {
      messageAttempts,
      recordedAttempts: existingJob.attempts ?? 0,
    });
    return existingJob;
  }

  const job = await markSecondOpinionJobProcessing(context, payload.jobId);
  if (!job) {
    throw new Error(`Second opinion job ${payload.jobId} not found`);
  }
  if (job.type !== "second-opinion") {
    throw new Error(`Job ${payload.jobId} has invalid type ${job.type}`);
  }
  if (!job.contextHash) {
    throw new Error(`Second opinion job ${payload.jobId} missing context hash`);
  }
  const elapsedMs = Date.now() - job.queuedAt.getTime();
  if (elapsedMs > MAX_JOB_LATENCY_MS) {
    throw new Error("Second opinion job exceeded max latency window");
  }

  const result = await runSecondOpinionJob(
    context,
    job,
    payload,
    logger,
    metrics,
  );
  return markSecondOpinionJobCompleted(context, job, {
    resultId: result.id,
    result: serializeSecondOpinion(result),
  });
}

async function recoverCompletedSecondOpinionJob(
  context: SecondOpinionRouteContext,
  job: SecondOpinionJobRow,
  payload: SecondOpinionQueueMessage,
  logger: ReturnType<SecondOpinionRouteContext["logger"]["child"]>,
): Promise<SecondOpinionJobRow | null> {
  if (job.type !== "second-opinion") {
    return null;
  }

  const guidelineId = payload.guidelineId ?? job.guidelineId;
  const contextHash = payload.contextHash ?? job.contextHash;
  const questionHash = payload.questionHash ?? job.questionHash;
  if (!guidelineId || !contextHash || !questionHash) {
    return null;
  }

  const language = normaliseSecondOpinionLanguage(
    payload.language ?? job.language,
  );
  const report = await loadSecondOpinion(
    context,
    job.patientId,
    guidelineId,
    contextHash,
    questionHash,
    language,
    {
      promptVersion: job.promptVersion,
      schemaVersion: job.schemaVersion,
    },
    { artifactId: analysisArtifactId("second_opinion", job.id) },
  );
  const serializedReport = report ? serializeSecondOpinion(report) : null;

  if (report?.status !== "completed" || !serializedReport?.report) {
    return null;
  }

  const reportGeneratedAt =
    report.generatedAt?.getTime() ?? report.updatedAt?.getTime() ?? 0;
  const jobQueuedAt = job.queuedAt.getTime();
  if (payload.force && reportGeneratedAt < jobQueuedAt) {
    return null;
  }

  logger.info("Recovering completed second-opinion report for pending job", {
    reportId: report.id,
    jobStatus: job.status,
    jobAttempts: job.attempts ?? 0,
  });

  return markSecondOpinionJobCompleted(context, job, {
    resultId: report.id,
    result: serializedReport,
  });
}

async function markSecondOpinionReportFailure(
  context: SecondOpinionRouteContext,
  input: {
    executionId: string;
    patientId: string;
    guidelineId: string;
    contextHash: string;
    questionHash: string;
    language: string;
    versions: { promptVersion: number; schemaVersion: number };
  },
): Promise<void> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();
  await db
    .update(secondOpinionReports)
    .set({ status: "failed", updatedAt: now })
    .where(
      and(
        eq(
          secondOpinionReports.id,
          analysisArtifactId("second_opinion", input.executionId),
        ),
        eq(secondOpinionReports.patientId, input.patientId),
        eq(secondOpinionReports.guidelineId, input.guidelineId),
        eq(secondOpinionReports.contextHash, input.contextHash),
        eq(secondOpinionReports.questionHash, input.questionHash),
        eq(secondOpinionReports.language, input.language),
        eq(secondOpinionReports.promptVersion, input.versions.promptVersion),
        eq(secondOpinionReports.schemaVersion, input.versions.schemaVersion),
        inArray(secondOpinionReports.status, ["pending", "failed"]),
      ),
    );
}

async function runSecondOpinionJob(
  context: SecondOpinionRouteContext,
  job: SecondOpinionJobRow,
  payload: SecondOpinionQueueMessage,
  logger: ReturnType<SecondOpinionRouteContext["logger"]["child"]>,
  metrics: MetricsDispatcher,
) {
  const guidelineId = job.guidelineId ?? payload.guidelineId;
  if (!guidelineId) {
    throw new Error("Second opinion job missing guidelineId");
  }

  const contextHash = job.contextHash ?? payload.contextHash;
  if (!contextHash) {
    throw new Error("Second opinion job missing context hash");
  }

  const questionHash = payload.questionHash ?? job.questionHash;
  if (!questionHash) {
    throw new Error("Second opinion job missing question hash");
  }

  const jobLanguage = normaliseSecondOpinionLanguage(
    payload.language ?? job.language,
  );
  const versions = {
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
  };
  const guidelineContent = resolveGuidelineContent(guidelineId);

  // Load snapshot first (needed for analysis)
  const snapshot = await loadSnapshotByHash(
    context,
    job.patientId,
    contextHash,
  );
  if (!snapshot) {
    throw new Error("No context snapshot available for second opinion");
  }

  const analysis = await findAnalysisRun(context, {
    analysisRunId: payload.analysisRunId,
    audience: payload.analysisRunId ? undefined : "patient",
    patientId: job.patientId,
    guidelineId,
    contextHash,
    language: jobLanguage,
    versions:
      payload.analysisVersions ??
      (versions.schemaVersion === 2
        ? { promptVersion: 2, schemaVersion: 2 }
        : versions),
  });
  if (
    payload.snapshotId &&
    (snapshot.id !== payload.snapshotId ||
      analysis?.snapshotId !== payload.snapshotId)
  )
    throw new Error("SECOND_OPINION_SNAPSHOT_MISMATCH");
  if (versions.schemaVersion === 2 && !analysis) {
    throw new Error(
      "Current second-opinion generation requires current guideline analysis",
    );
  }

  await updateSecondOpinionStage(context, {
    executionId: job.id,
    patientId: job.patientId,
    guidelineId,
    contextHash,
    questionHash,
    currentStage: "loading_analysis",
    language: jobLanguage,
    versions,
  });

  const questionSet = buildQuestionSet(payload.questions ?? []);

  // Stage: Generating opinion
  await updateSecondOpinionStage(context, {
    executionId: job.id,
    patientId: job.patientId,
    guidelineId,
    contextHash,
    questionHash,
    currentStage: "generating_opinion",
    language: jobLanguage,
    versions,
  });

  const gemini = createSecondOpinionClient(context);
  const startedAt = Date.now();
  let secondOpinion = await performSecondOpinion(
    gemini,
    snapshot.summary ?? "",
    resolveAnalysisPayload(analysis ?? null, snapshot.summary ?? ""),
    guidelineId,
    guidelineContent,
    jobLanguage,
    { questions: questionSet, promptVersion: versions.promptVersion },
  );
  let grounding:
    | {
        status: "verified" | "partial";
        failureCode?: GroundedEvidenceError["code"];
        bundle?: GroundedEvidenceBundleV1;
        claims?: GroundedClaimV1[];
      }
    | undefined;
  if (
    context.env.GROUNDED_EVIDENCE_V1_SECOND_OPINION === "true" &&
    versions.promptVersion >= 3
  ) {
    try {
      const storedPayload = safeParseObject(job.payload) ?? {};
      let bundle = isGroundedEvidenceBundleV1(
        storedPayload.groundedEvidenceBundle,
      )
        ? storedPayload.groundedEvidenceBundle
        : null;
      if (!bundle) {
        const apiKey = context.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
        const collector = new GoogleInteractionsGroundedEvidenceCollector({
          apiKey,
        });
        bundle = await collector.collect({
          model: SECOND_OPINION_MODEL,
          prompt: buildSecondOpinionExternalEvidencePrompt({
            analysis: resolveAnalysisPayload(
              analysis ?? null,
              snapshot.summary ?? "",
            ),
            language: jobLanguage,
          }),
        });
        await getWorkerDb(context.env, context.executionGuard)
          .update(guidelineJobs)
          .set({
            payload: JSON.stringify({
              ...storedPayload,
              groundedEvidenceBundle: bundle,
            }),
            updatedAt: new Date(),
          })
          .where(eq(guidelineJobs.id, job.id));
      }
      const transformer = new GoogleGroundedEvidenceTransformer(
        gemini.google as never,
      );
      const claims = await transformer.transform(bundle, {
        model: SECOND_OPINION_MODEL,
        allowedTopics: [
          "treatment_alternative",
          "trial",
          "emerging_therapy",
          "care_team_question",
        ],
      });
      grounding = { status: "verified", bundle, claims };
    } catch (error) {
      if (!(error instanceof GroundedEvidenceError)) throw error;
      grounding = { status: "partial", failureCode: error.code };
      logger.warn("Second opinion external evidence was not assessed", {
        failureCode: error.code,
      });
    }
  }
  const guardrailText = [
    secondOpinion.executiveSummary ?? "",
    secondOpinion.candidAssessment ?? "",
  ]
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n\n");
  const guardrail = shouldApplyLanguageGuardrail(guardrailText, jobLanguage);
  if (guardrail.apply) {
    logger.warn("Second opinion language mismatch detected; retrying once", {
      expectedLanguage: jobLanguage,
      reason: guardrail.reason,
    });
    metrics.record("language.guardrail.triggered", {
      dims: {
        worker: "second-opinion",
        artifact: "payload",
        expectedLanguage: jobLanguage,
        reason: guardrail.reason,
        action: "retry",
      },
      traceId: payload.traceId,
      requestId: context.requestId,
    });

    const retryStartedAt = Date.now();
    const retried = await performSecondOpinion(
      gemini,
      snapshot.summary ?? "",
      resolveAnalysisPayload(analysis ?? null, snapshot.summary ?? ""),
      guidelineId,
      guidelineContent,
      jobLanguage,
      {
        strictLanguage: true,
        questions: questionSet,
        promptVersion: versions.promptVersion,
      },
    );

    const retriedText = [
      retried.executiveSummary ?? "",
      retried.candidAssessment ?? "",
    ]
      .map((value) => value.trim())
      .filter(Boolean)
      .join("\n\n");
    const retryGuardrail = shouldApplyLanguageGuardrail(
      retriedText,
      jobLanguage,
    );

    if (!retryGuardrail.apply) {
      secondOpinion = retried;
      metrics.record("language.guardrail.corrected", {
        dims: {
          worker: "second-opinion",
          artifact: "payload",
          expectedLanguage: jobLanguage,
          action: "retry",
        },
        values: {
          durationMs: Date.now() - retryStartedAt,
        },
        traceId: payload.traceId,
        requestId: context.requestId,
      });
    } else {
      metrics.record("language.guardrail.failed", {
        dims: {
          worker: "second-opinion",
          artifact: "payload",
          expectedLanguage: jobLanguage,
          action: "retry",
        },
        traceId: payload.traceId,
        requestId: context.requestId,
        error: `retry_still_mismatched:${retryGuardrail.reason}`,
      });
      logger.warn("Second opinion guardrail retry still mismatched", {
        expectedLanguage: jobLanguage,
        reason: retryGuardrail.reason,
      });
      throw new LanguageGenerationError(
        jobLanguage,
        "second-opinion",
        retryGuardrail.reason,
      );
    }
  }

  if (
    grounding?.status === "verified" &&
    grounding.bundle &&
    grounding.claims
  ) {
    secondOpinion = applySecondOpinionExternalClaims(
      secondOpinion,
      grounding.claims,
      { queries: grounding.bundle.queries, language: jobLanguage },
    );
  } else if (grounding?.status === "partial") {
    secondOpinion = applySecondOpinionRecordOnlyPartial(
      secondOpinion,
      jobLanguage,
    );
  }

  const latencyMs = Date.now() - startedAt;

  // Stage: Completed
  return upsertSecondOpinion(
    context,
    {
      executionId: job.id,
      patientId: job.patientId,
      guidelineId,
      contextHash,
      questionHash,
      questions: questionSet,
      analysisRunId: analysis?.id ?? null,
      payload: secondOpinion,
      latencyMs,
      currentStage: "completed",
      language: jobLanguage,
      versions,
      grounding,
    },
    logger,
  );
}

function buildSecondOpinionExternalEvidencePrompt(input: {
  analysis: string;
  language: string;
}) {
  const brief = buildDeidentifiedResearchBrief(input.analysis);
  return [
    "Use Google Search to find current external evidence relevant only to treatment alternatives, trials, emerging therapies, and questions for the treating team.",
    "Answer in natural text with a provider citation on every clinical statement.",
    "Do not assess diagnosis, patient facts, or current-care alignment. Do not provide treatment directives or dosing.",
    `Response language: ${input.language}.`,
    `De-identified clinical brief: ${brief}`,
  ].join("\n\n");
}

export function applySecondOpinionExternalClaims(
  payload: SecondOpinionPayload,
  claims: GroundedClaimV1[],
  input: { queries: string[]; language?: string },
): SecondOpinionPayload {
  const notAssessed = getMergedDictionary(
    normaliseSecondOpinionLanguage(input.language),
  ).dashboard.biomarkers.status.notAssessed;
  const alternatives = claims.filter(
    (claim) => claim.topic === "treatment_alternative",
  );
  const trials = claims.filter((claim) => claim.topic === "trial");
  const emerging = claims.filter((claim) => claim.topic === "emerging_therapy");
  const questions = claims.filter(
    (claim) => claim.topic === "care_team_question",
  );
  return {
    ...payload,
    treatmentReview: {
      ...payload.treatmentReview,
      alternativeOptions: alternatives.map((claim) => ({
        name: claim.statement,
        rationale: claim.citedText,
        evidenceLevel: claim.sourceRefs.join(", "),
        tradeoffs: notAssessed,
        confidence: "moderate",
      })),
      clinicalTrialMatching: trials.map((claim) => ({
        indication: claim.statement,
        biomarkers: [],
        keywords: input.queries,
      })),
      emergingTherapies: emerging.map((claim) => ({
        therapy: claim.statement,
        status: claim.sourceRefs.join(", "),
        relevance: claim.citedText,
      })),
    },
    questionsForOncologist: [
      ...payload.questionsForOncologist,
      ...questions.map((claim) => ({
        question: claim.statement,
        priority: "important" as const,
        context: claim.citedText,
      })),
    ],
  };
}

export function applySecondOpinionRecordOnlyPartial(
  payload: SecondOpinionPayload,
  language = "en",
): SecondOpinionPayload {
  const notAssessed = getMergedDictionary(
    normaliseSecondOpinionLanguage(language),
  ).dashboard.biomarkers.status.notAssessed;
  return {
    ...payload,
    assessmentStatus: "partial",
    treatmentReview: {
      ...payload.treatmentReview,
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    executiveSummary: `${payload.executiveSummary}\n\n${notAssessed}`,
  };
}

function determineRetryPlan(
  job: SecondOpinionJobRow,
  error?: Error,
  messageAttempts?: number,
): {
  retry: boolean;
  delaySeconds?: number;
} {
  return computeSecondOpinionRetryPlan({
    queuedAt: job.queuedAt,
    attempts: job.attempts,
    messageAttempts,
    maxAttempts: job.maxAttempts ?? SECOND_OPINION_MAX_ATTEMPTS,
    error,
  });
}

async function markSecondOpinionJobProcessing(
  context: SecondOpinionRouteContext,
  jobId: string,
): Promise<SecondOpinionJobRow | null> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.id, jobId))
    .limit(1);
  const job = records[0];
  if (!job) {
    return null;
  }
  const now = new Date();
  const attempts = context.executionGuard?.attempt ?? (job.attempts ?? 0) + 1;
  const startedAt = job.startedAt ?? now;
  await db
    .update(guidelineJobs)
    .set({
      status: "processing",
      attempts,
      startedAt,
      updatedAt: now,
      nextAttemptAt: null,
      lastError: null,
    })
    .where(eq(guidelineJobs.id, jobId));
  return {
    ...job,
    status: "processing",
    attempts,
    startedAt,
    updatedAt: now,
    nextAttemptAt: null,
    lastError: null,
  };
}

async function markSecondOpinionJobCompleted(
  context: SecondOpinionRouteContext,
  job: SecondOpinionJobRow,
  result: { resultId?: string | null; result?: unknown },
): Promise<SecondOpinionJobRow> {
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();
  let resultJson = job.result ?? null;
  if (result.result !== undefined) {
    try {
      resultJson = JSON.stringify(result.result);
    } catch {
      resultJson = null;
    }
  }
  const resultId = result.resultId ?? job.resultId ?? null;
  await db
    .update(guidelineJobs)
    .set({
      status: "completed",
      result: resultJson,
      resultId,
      completedAt: now,
      updatedAt: now,
      lastError: null,
      nextAttemptAt: null,
    })
    .where(eq(guidelineJobs.id, job.id));

  // Finalize payment - confirm credit usage on success
  await completePersistedAnalysisReportUpgradeByJob({
    database: db,
    engine: "second_opinion",
    jobId: job.id,
    generatedVersions: {
      promptVersion: job.promptVersion ?? 1,
      schemaVersion: job.schemaVersion ?? 1,
    },
    completedAt: now.toISOString(),
  });
  if (!context.executionGuard)
    await finalizeJobPayment(db, job.id, "second_opinion", true);

  return {
    ...job,
    status: "completed",
    result: resultJson,
    resultId,
    completedAt: now,
    updatedAt: now,
    lastError: null,
    nextAttemptAt: null,
  };
}

async function markSecondOpinionJobFailure(
  context: SecondOpinionRouteContext,
  job: SecondOpinionJobRow,
  error: Error,
  plan: { retry: boolean; delaySeconds?: number },
) {
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();
  await db
    .update(guidelineJobs)
    .set({
      status: plan.retry ? "queued" : "failed",
      lastError: error.message,
      nextAttemptAt:
        plan.retry && plan.delaySeconds
          ? new Date(now.getTime() + plan.delaySeconds * 1000)
          : null,
      completedAt: plan.retry ? null : now,
      updatedAt: now,
    })
    .where(eq(guidelineJobs.id, job.id));

  // Finalize payment - refund credit on actual failure (not retry)
  if (!plan.retry && !context.executionGuard) {
    await finalizeJobPayment(db, job.id, "second_opinion", false);
    await releaseFailedAnalysisReportUpgradeJob({
      database: db,
      engine: "second_opinion",
      jobId: job.id,
      error: error.message,
    });
  }
}

async function recordSecondOpinionDeadLetter(
  context: SecondOpinionRouteContext,
  job: SecondOpinionJobRow,
  payload: SecondOpinionQueueMessage,
  error: Error,
) {
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();
  const id = `second-opinion:${job.id}`;
  const values = {
    id,
    queueName: SECOND_OPINION_QUEUE_NAME,
    payload: JSON.stringify({ jobId: job.id, payload }),
    lastError: error.message,
    attempts: job.attempts,
    status: "pending" as const,
    createdAt: now,
    updatedAt: now,
  };
  await db
    .insert(integrationDeadLetters)
    .values(values)
    .onConflictDoUpdate({
      target: integrationDeadLetters.id,
      set: {
        payload: values.payload,
        lastError: values.lastError,
        attempts: values.attempts,
        updatedAt: now,
      },
    });
}

function normaliseQuestionInput(input?: unknown[]): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter((value) => value.length > 0);
}

function buildQuestionSet(source: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  const append = (entries: string[]) => {
    for (const entry of entries) {
      if (typeof entry !== "string") continue;
      const question = entry.trim();
      if (!question) continue;
      const key = question.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(question);
    }
  };

  append(SECOND_OPINION_QUESTIONS);
  append(source);
  return result;
}

async function deriveQuestionHash(
  questions: string[],
  language: string,
): Promise<string> {
  const normalizedLanguage = normaliseSecondOpinionLanguage(language);
  const languageKey = normalizedLanguage.toLowerCase();
  const trimmedQuestions = questions
    .map((question) => question.trim())
    .filter((question) => question.length > 0);

  const matchesDefaultSet =
    trimmedQuestions.length === SECOND_OPINION_QUESTIONS.length &&
    trimmedQuestions.every(
      (question, index) => question === SECOND_OPINION_QUESTIONS[index],
    );

  if (matchesDefaultSet && languageKey === "en") {
    return DEFAULT_SECOND_OPINION_HASH;
  }

  const payload = JSON.stringify({
    language: languageKey,
    questions: trimmedQuestions,
  });
  return sha256Hex(payload);
}

function resolveAnalysisPayload(
  analysis: {
    analysis: string | null;
    sections: string | null;
  } | null,
  snapshotSummary?: string | null,
): string {
  if (analysis?.analysis) return analysis.analysis;
  if (analysis?.sections) return analysis.sections;
  if (snapshotSummary) {
    return JSON.stringify({
      source: "patient_context_snapshot",
      summary: snapshotSummary,
    });
  }
  return "{}";
}

function ensureAuthorized(context: SecondOpinionRouteContext) {
  const expected = (context.env as Env & { API_AUTH_TOKEN?: string })
    .API_AUTH_TOKEN;
  if (!expected) {
    throw new HttpError(500, "API authentication not configured", {
      code: "second_opinion_auth_missing",
      expose: false,
    });
  }

  const provided =
    context.request.headers.get("x-api-key") ??
    extractBearerToken(context.request.headers.get("authorization"));
  if (!provided || !timingSafeEqual(expected, provided)) {
    throw new HttpError(401, "Unauthorized", {
      code: "second_opinion_auth_invalid",
      expose: true,
    });
  }
}

function extractBearerToken(header: string | null): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(/\s+/u);
  if (scheme?.toLowerCase() === "bearer" && token) {
    return token;
  }
  return null;
}

function timingSafeEqual(a: string, b: string) {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) {
    return false;
  }
  let result = 0;
  for (let index = 0; index < aBytes.length; index += 1) {
    result |= (aBytes[index] ?? 0) ^ (bBytes[index] ?? 0);
  }
  return result === 0;
}

async function parseJsonBody<T extends Record<string, unknown>>(
  request: Request,
  shape: Record<
    string,
    | "string"
    | "number"
    | "boolean"
    | "array"
    | "number?"
    | "boolean?"
    | "string?"
    | "array?"
  >,
): Promise<T> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new HttpError(400, "Body must be valid JSON", {
      code: "invalid_json",
      expose: true,
    });
  }
  if (!payload || typeof payload !== "object") {
    throw new HttpError(400, "Body must be a JSON object", {
      code: "invalid_body",
      expose: true,
    });
  }
  const result: Record<string, unknown> = {};
  for (const [key, type] of Object.entries(shape)) {
    const optional = type.endsWith("?");
    const base = optional ? type.slice(0, -1) : type;
    const value = (payload as Record<string, unknown>)[key];
    if (value === undefined || value === null) {
      if (!optional) {
        throw new HttpError(400, `Missing field "${key}"`, {
          code: "missing_field",
          expose: true,
        });
      }
      continue;
    }
    if (base === "string" && typeof value !== "string") {
      throw invalidField(key, "string");
    }
    if (base === "number" && typeof value !== "number") {
      throw invalidField(key, "number");
    }
    if (base === "boolean" && typeof value !== "boolean") {
      throw invalidField(key, "boolean");
    }
    if (base === "array" && !Array.isArray(value)) {
      throw invalidField(key, "array");
    }
    result[key] = value;
  }
  return result as T;
}

function invalidField(key: string, type: string) {
  return new HttpError(400, `Field "${key}" must be ${type}`, {
    code: "invalid_field",
    expose: true,
  });
}

export default {
  async fetch(
    request: Request,
    env: SecondOpinionWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "second-opinion-worker",
      request,
      env,
      execution,
    );
    return composedFetchHandler(context);
  },
  async queue(
    batch: MessageBatch<unknown>,
    env: SecondOpinionWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },
  async scheduled(
    event: ScheduledEvent,
    env: SecondOpinionWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleScheduled(event, env, execution);
  },
};
