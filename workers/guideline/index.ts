import { createAlertDispatcher } from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { createGeminiClient } from "@workers/shared/gemini";
import { resolveGuidelineContent } from "@workers/shared/guideline-content";
import { jsonResponse } from "@workers/shared/http";
import {
  LanguageGenerationError,
  shouldApplyLanguageGuardrail,
} from "@workers/shared/language-guardrail";
import { consumeLlmJobDelivery } from "@workers/shared/llm-jobs/delivery";
import { createGuidelineOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import type {
  LlmJobDeliveryOutcome,
  LlmJobWriteGuard,
} from "@workers/shared/llm-jobs/types";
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
import { loadSnapshotByHash } from "@workers/shared/patient-snapshot";
import {
  assertGuidelineMessage,
  type GuidelineQueueMessage,
  llmJobQueueMessageSchema,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { Router } from "@workers/shared/router";
import { withStagingMaintenance } from "@workers/shared/staging-maintenance";
import { analysisArtifactId } from "~/lib/analysis-report/artifact-identity";
import { resolveCanonicalNccnGuidelineId } from "~/lib/guidelines/nccn-data.server";
import { hydrateGuidelineMessageFromCanonicalJob } from "./canonical-message";
import {
  handleAnalyzeGuideline,
  handleGetGuidelineAnalysis,
  handleRecommendGuidelines,
  handleScheduleAnalysisJob,
  handleScheduleRecommendationJob,
  serializeAnalysis,
} from "./handlers";
import {
  determineRetryPlan,
  ensureGuidelineAnalysisRunSeed,
  type GuidelineJobRow,
  loadGuidelineJob,
  markGuidelineAnalysisRunFailure,
  markGuidelineJobCompleted,
  markGuidelineJobFailure,
  markGuidelineJobProcessing,
  recordGuidelineDeadLetter,
  resetFailedGuidelineAnalysisRun,
  updateGuidelineAnalysisStage,
} from "./persistence";
import { runGuidelineRecommendationJob } from "./recommendation-job";
import {
  GUIDELINE_MAX_JOB_LATENCY_MS,
  isGuidelineRecommendationNoResult,
} from "./retry";
import {
  type GuidelineAnalysisRow,
  type GuidelineRouteContext,
  type GuidelineWorkerEnv,
  loadAnalysisRun,
  performGuidelineAnalysis,
  upsertAnalysisRun,
} from "./shared";
import {
  GUIDELINE_QUEUE_NAME,
  GUIDELINE_RUNTIME_V2_LEASE_MS,
  GUIDELINE_RUNTIME_V2_RETRY_DELAY_SECONDS,
  isGuidelineRuntimeV2Enabled,
  normalizeGuidelineAudience,
  resolveCaregiverGuideContentForAudience,
} from "./utils";

const router = new Router<GuidelineWorkerEnv>();

const composedFetchHandler: Handler<GuidelineWorkerEnv> = composeMiddleware(
  (context) => router.handle(context),
  [
    createErrorMiddleware<GuidelineWorkerEnv>(),
    createRequestMetricsMiddleware<GuidelineWorkerEnv>({ scope: "guideline" }),
  ],
);

router.get("/health", handleHealth);
router.post("/v1/guidelines/recommend", handleRecommendGuidelines);
router.post("/v1/guidelines/analyze", handleAnalyzeGuideline);
router.get("/v1/guidelines/analysis", handleGetGuidelineAnalysis);
router.post("/v1/guidelines/jobs/recommend", handleScheduleRecommendationJob);
router.post("/v1/guidelines/jobs/analyze", handleScheduleAnalysisJob);
// Queue handler registered in export default

async function handleHealth(_context: GuidelineRouteContext) {
  return jsonResponse({ status: "ok" as const });
}

async function handleQueue(
  batch: MessageBatch<unknown>,
  env: GuidelineWorkerEnv,
  execution: ExecutionContext,
) {
  const baseContext = createWorkerContext(
    "guideline-worker",
    new Request("https://queue.internal/guideline"),
    env,
    execution,
  );
  const logger = baseContext.logger.child({ channel: "queue" });
  const metrics = createMetricsDispatcher({
    dataset: baseContext.bindings.metrics,
    scope: "guideline",
    logger,
  });
  const alerts = createAlertDispatcher(env, logger, "guideline-worker");
  const db = getWorkerDb(env);
  const runtimeV2Enabled = isGuidelineRuntimeV2Enabled(env);

  for (const message of batch.messages) {
    if (runtimeV2Enabled) {
      const canonical = llmJobQueueMessageSchema.safeParse(message.body);
      if (canonical.success) {
        await consumeLlmJobDelivery(
          db,
          message,
          canonical.data,
          {
            worker: "guideline",
            leaseMs: GUIDELINE_RUNTIME_V2_LEASE_MS,
            retryDelaySeconds: GUIDELINE_RUNTIME_V2_RETRY_DELAY_SECONDS,
            owner: createGuidelineOwnerTerminalizer(db),
            async execute(job, guard) {
              let payload: GuidelineQueueMessage;
              try {
                payload = hydrateGuidelineMessageFromCanonicalJob(job);
              } catch {
                return { status: "failed", code: "guideline_payload_invalid" };
              }
              return execute(
                message,
                payload,
                {
                  ...guard,
                  dispatchGeneration: job.dispatchGeneration,
                },
                job.leaseExpiresAt?.getTime(),
              );
            },
          },
          {
            metrics,
            logger,
            requestId: baseContext.requestId,
            traceId: canonical.data.traceId,
          },
        );
        continue;
      }
    }
    let payload: GuidelineQueueMessage;
    try {
      const parsed = assertGuidelineMessage(message.body);
      payload = {
        ...parsed,
        language: normalizeQueueLanguage(parsed.language),
      };
    } catch (error) {
      logger.error("Invalid guideline queue payload", {
        messageId: message.id,
        error,
      });
      message.ack();
      continue;
    }
    const outcome = await execute(message, payload, null);
    await outcome.afterCommit?.();
    if (outcome.status === "retry") {
      if (outcome.delaySeconds)
        message.retry({ delaySeconds: outcome.delaySeconds });
      else message.retry();
    } else {
      message.ack();
    }
  }

  async function execute(
    message: Message<unknown>,
    payload: GuidelineQueueMessage,
    canonicalGuard: (LlmJobWriteGuard & { dispatchGeneration: number }) | null,
    deadlineAt?: number,
  ): Promise<LlmJobDeliveryOutcome> {
    const routeContext = Object.freeze({
      ...baseContext,
      request: new Request(`https://queue.internal/guideline/${payload.jobId}`),
      params: {},
      executionGuard: canonicalGuard,
      deadlineAt,
    }) as GuidelineRouteContext;

    const jobLogger = logger.child({
      jobId: payload.jobId,
      type: payload.type,
      messageId: message.id,
      attempts: message.attempts,
      traceId: payload.traceId,
      llmJobId: canonicalGuard?.jobId ?? null,
    });

    const startedAt = Date.now();

    try {
      const completedJob = await processGuidelineJob(
        routeContext,
        payload,
        jobLogger,
        metrics,
        canonicalGuard?.attempt ?? message.attempts,
      );

      if (canonicalGuard && completedJob.status !== "completed") {
        return { status: "failed", code: "guideline_owner_not_completed" };
      }
      return {
        status: "completed",
        resultRef: completedJob.resultId ?? undefined,
        afterCommit: async () => {
          if (payload.type === "analysis" && completedJob.resultId) {
            await enqueueReportPdfJob({
              queue: routeContext.bindings.queues.pdf,
              logger: jobLogger,
              reportType: "guideline",
              reportId: completedJob.resultId,
              patientId: completedJob.patientId,
              language: payload.language,
              traceId: payload.traceId,
              metadata: {
                sourceJobId: completedJob.id,
              },
            });
          }

          metrics.queueJob({
            queue: GUIDELINE_QUEUE_NAME,
            jobType: payload.type,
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
          jobLogger.info("Guideline job completed", {
            durationMs: Date.now() - startedAt,
          });
        },
      };
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      const job = await loadGuidelineJob(routeContext, payload.jobId);
      if (!job) {
        jobLogger.error("Guideline job missing after failure", {
          error: failure.message,
        });
        return { status: "failed", code: "guideline_owner_missing" };
      }

      const retryPlan = determineRetryPlan(job, failure);
      if (!canonicalGuard || retryPlan.retry) {
        await markGuidelineJobFailure(
          routeContext,
          job,
          failure,
          retryPlan,
          payload.type,
        );
      }

      const expectedNoResult = isGuidelineRecommendationNoResult(failure);
      const afterCommit = async () => {
        // Only mark the analysis run as failed once the job is permanently failed.
        // Transient errors should keep the run pending so the UI reflects retries.
        if (
          payload.type === "analysis" &&
          !retryPlan.retry &&
          job.guidelineId &&
          job.contextHash
        ) {
          const previousRun = await loadAnalysisRun(
            routeContext,
            job.patientId,
            job.guidelineId,
            job.contextHash,
            job.language,
            normalizeGuidelineAudience(payload.audience ?? job.audience),
            {
              promptVersion: job.promptVersion,
              schemaVersion: job.schemaVersion,
            },
          );
          await markGuidelineAnalysisRunFailure(
            routeContext,
            {
              executionId: job.id,
              patientId: job.patientId,
              guidelineId: job.guidelineId,
              audience: normalizeGuidelineAudience(
                payload.audience ?? job.audience,
              ),
              contextHash: job.contextHash,
              language: job.language,
              previous: previousRun,
              versions: {
                promptVersion: job.promptVersion,
                schemaVersion: job.schemaVersion,
              },
            },
            canonicalGuard?.dispatchGeneration,
          );
        }

        if (!retryPlan.retry && !expectedNoResult) {
          await recordGuidelineDeadLetter(
            routeContext,
            job,
            payload,
            failure,
            canonicalGuard?.dispatchGeneration,
          );
        }

        metrics.queueJob({
          queue: GUIDELINE_QUEUE_NAME,
          jobType: payload.type,
          status: retryPlan.retry ? "processing" : "failed",
          durationMs: Date.now() - startedAt,
          attempts: job.attempts,
          traceId: payload.traceId,
          requestId: routeContext.requestId,
          error: failure.message,
        });
        if (!retryPlan.retry && !expectedNoResult) {
          await alerts.notify({
            worker: "guideline-worker",
            severity: "warning",
            message: "Guideline job failed permanently",
            kind: "guideline.job_failed",
            context: {
              jobId: job.id,
              type: job.type,
              attempts: job.attempts,
              error: failure.message,
            },
          });
        }

        if (retryPlan.retry) {
          jobLogger.warn("Retrying guideline job", {
            error: failure.message,
            delaySeconds: retryPlan.delaySeconds,
          });
          return;
        }
        if (expectedNoResult) {
          jobLogger.info(
            "Guideline recommendation found no applicable result",
            { code: failure.code },
          );
          return;
        }
        jobLogger.error("Guideline job moved to dead letter", {
          error: failure.message,
        });
        try {
          await alerts.notify({
            worker: "guideline-worker",
            severity: "critical",
            message: "Guideline job moved to dead letter",
            kind: "guideline.dead_letter",
            context: {
              jobId: job.id,
              type: job.type,
              attempts: job.attempts,
              error: failure.message,
            },
          });
        } catch (alertError) {
          jobLogger.warn("Guideline dead-letter alert failed", {
            error:
              alertError instanceof Error
                ? alertError.message
                : String(alertError),
          });
        }
      };
      return retryPlan.retry
        ? {
            status: "retry",
            code: failure.message,
            delaySeconds: retryPlan.delaySeconds,
            afterCommit,
          }
        : { status: "failed", code: failure.message, afterCommit };
    }
  }
}

async function processGuidelineJob(
  context: GuidelineRouteContext,
  payload: GuidelineQueueMessage,
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
  metrics: MetricsDispatcher,
  messageAttempts: number,
): Promise<GuidelineJobRow> {
  const existingJob = await loadGuidelineJob(context, payload.jobId);
  if (!existingJob) {
    throw new Error(`Guideline job ${payload.jobId} not found`);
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

  const recoveredAnalysisJob = await recoverCompletedAnalysisJob(
    context,
    existingJob,
    payload,
    logger,
  );
  if (recoveredAnalysisJob) {
    return recoveredAnalysisJob;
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

  const job = await markGuidelineJobProcessing(context, payload.jobId);
  if (!job) {
    throw new Error(`Guideline job ${payload.jobId} not found`);
  }
  if (!job.contextHash) {
    throw new Error(`Guideline job ${payload.jobId} missing context hash`);
  }
  const elapsedMs = Date.now() - job.queuedAt.getTime();
  if (elapsedMs > GUIDELINE_MAX_JOB_LATENCY_MS) {
    throw new Error("Guideline job exceeded max latency window");
  }

  const providerContext = {
    ...context,
    deadlineAt: Math.min(
      context.deadlineAt ?? Number.POSITIVE_INFINITY,
      job.queuedAt.getTime() + GUIDELINE_MAX_JOB_LATENCY_MS,
    ),
  };
  switch (payload.type) {
    case "recommendation": {
      const result = await runGuidelineRecommendationJob(
        providerContext,
        job,
        payload,
        logger,
      );
      return markGuidelineJobCompleted(
        context,
        job,
        { result, resultId: null },
        "recommendation",
        result.recommendations.length === 0 ? "not_applicable" : "result",
      );
    }
    case "analysis": {
      const analysis = await runAnalysisJob(
        providerContext,
        job,
        payload,
        logger,
        metrics,
      );
      return markGuidelineJobCompleted(
        context,
        job,
        { resultId: analysis.id, result: serializeAnalysis(analysis) },
        "analysis",
      );
    }
    default:
      throw new Error(`Unsupported guideline job type: ${payload.type}`);
  }
}

async function recoverCompletedAnalysisJob(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  payload: GuidelineQueueMessage,
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
): Promise<GuidelineJobRow | null> {
  if (payload.type !== "analysis") {
    return null;
  }

  const guidelineId = payload.guidelineId ?? job.guidelineId;
  if (!guidelineId || !job.contextHash) {
    return null;
  }

  const canonicalGuidelineId =
    resolveCanonicalNccnGuidelineId(guidelineId) ?? guidelineId;
  const audience = normalizeGuidelineAudience(payload.audience ?? job.audience);
  const language = normalizeQueueLanguage(payload.language ?? job.language);
  const analysis = await loadAnalysisRun(
    context,
    job.patientId,
    canonicalGuidelineId,
    job.contextHash,
    language,
    audience,
    { promptVersion: job.promptVersion, schemaVersion: job.schemaVersion },
    { artifactId: analysisArtifactId("guideline", job.id) },
  );
  const serializedAnalysis = analysis ? serializeAnalysis(analysis) : null;

  if (analysis?.status !== "completed" || !serializedAnalysis?.analysis) {
    return null;
  }

  const analysisGeneratedAt =
    analysis.generatedAt?.getTime() ?? analysis.updatedAt?.getTime() ?? 0;
  const jobQueuedAt = job.queuedAt.getTime();
  if (payload.force && analysisGeneratedAt < jobQueuedAt) {
    return null;
  }

  logger.info("Recovering completed guideline analysis for pending job", {
    analysisId: analysis.id,
    jobStatus: job.status,
    jobAttempts: job.attempts ?? 0,
  });

  return markGuidelineJobCompleted(
    context,
    job,
    { resultId: analysis.id, result: serializedAnalysis },
    "analysis",
  );
}

async function runAnalysisJob(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  payload: GuidelineQueueMessage,
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
  metrics: MetricsDispatcher,
): Promise<GuidelineAnalysisRow> {
  const guidelineId = payload.guidelineId;
  if (!guidelineId) {
    throw new Error("Guideline analysis job missing guidelineId");
  }
  const canonicalGuidelineId =
    resolveCanonicalNccnGuidelineId(guidelineId) ?? guidelineId;
  const audience = normalizeGuidelineAudience(payload.audience ?? job.audience);
  const guidelineContent = resolveGuidelineContent(canonicalGuidelineId);
  if (!guidelineContent) {
    throw new Error(`Unknown guideline identifier: ${guidelineId}`);
  }
  const caregiverGuideContent =
    resolveCaregiverGuideContentForAudience(audience);

  const contextHash = job.contextHash;
  if (!contextHash) {
    throw new Error("Guideline job missing context hash");
  }
  const snapshot = await loadSnapshotByHash(
    context,
    job.patientId,
    contextHash,
  );
  if (!snapshot) {
    throw new Error("No context snapshot available for analysis");
  }

  const jobLanguage = normalizeQueueLanguage(payload.language);
  const versions = {
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
  };
  const existing = await loadAnalysisRun(
    context,
    job.patientId,
    canonicalGuidelineId,
    snapshot.inputHash,
    jobLanguage,
    audience,
    versions,
    { requireCurrentEvidence: true },
  );
  const serializedExisting = existing ? serializeAnalysis(existing) : null;
  if (
    existing?.status === "completed" &&
    !payload.force &&
    serializedExisting?.analysis
  ) {
    logger.info("Returning cached guideline analysis", {
      analysisId: existing.id,
    });
    return existing;
  }

  // Ensure an analysis record exists so the UI can show stage progress during
  // queue processing (e.g. before a completed analysis is available).
  await ensureGuidelineAnalysisRunSeed(context, {
    executionId: job.id,
    patientId: job.patientId,
    guidelineId: canonicalGuidelineId,
    audience,
    snapshot,
    language: jobLanguage,
    versions,
  });

  // If the last attempt failed permanently, reset to pending so the UI reflects
  // the new attempt instead of showing a stale failure state while queued.
  if (existing?.status === "failed") {
    await resetFailedGuidelineAnalysisRun(context, {
      executionId: job.id,
      patientId: job.patientId,
      guidelineId: canonicalGuidelineId,
      contextHash: snapshot.inputHash,
      language: jobLanguage,
      audience,
      versions,
    });
  }

  const startedAt = Date.now();
  const client = createGeminiClient(context);

  await updateGuidelineAnalysisStage(context, {
    executionId: job.id,
    patientId: job.patientId,
    guidelineId: canonicalGuidelineId,
    contextHash: snapshot.inputHash,
    language: jobLanguage,
    audience,
    stage: "loading_context",
    versions,
  });

  await updateGuidelineAnalysisStage(context, {
    executionId: job.id,
    patientId: job.patientId,
    guidelineId: canonicalGuidelineId,
    contextHash: snapshot.inputHash,
    language: jobLanguage,
    audience,
    stage: "analyzing_compliance",
    versions,
  });

  let analysis = await performGuidelineAnalysis(
    client,
    snapshot.summary,
    canonicalGuidelineId,
    guidelineContent,
    logger,
    jobLanguage,
    {
      audience,
      caregiverGuideContent,
      executiveSummaryLength: "expanded",
      promptVersion: versions.promptVersion,
    },
  );
  const guardrailText = [
    analysis.executiveSummary ?? "",
    analysis.diagnosis?.oneLineSummary ?? "",
  ]
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n\n");
  const guardrail = shouldApplyLanguageGuardrail(guardrailText, jobLanguage);
  if (guardrail.apply) {
    logger.warn(
      "Guideline analysis language mismatch detected; retrying once",
      {
        expectedLanguage: jobLanguage,
        reason: guardrail.reason,
      },
    );
    metrics.record("language.guardrail.triggered", {
      dims: {
        worker: "guideline",
        artifact: "analysis",
        expectedLanguage: jobLanguage,
        reason: guardrail.reason,
        action: "retry",
      },
      traceId: payload.traceId,
      requestId: context.requestId,
    });

    const retryStartedAt = Date.now();
    const retried = await performGuidelineAnalysis(
      client,
      snapshot.summary,
      canonicalGuidelineId,
      guidelineContent,
      logger,
      jobLanguage,
      {
        audience,
        caregiverGuideContent,
        strictLanguage: true,
        executiveSummaryLength: "expanded",
        promptVersion: versions.promptVersion,
      },
    );

    const retriedText = [
      retried.executiveSummary ?? "",
      retried.diagnosis?.oneLineSummary ?? "",
    ]
      .map((value) => value.trim())
      .filter(Boolean)
      .join("\n\n");
    const retryGuardrail = shouldApplyLanguageGuardrail(
      retriedText,
      jobLanguage,
    );

    if (!retryGuardrail.apply) {
      analysis = retried;
      metrics.record("language.guardrail.corrected", {
        dims: {
          worker: "guideline",
          artifact: "analysis",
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
          worker: "guideline",
          artifact: "analysis",
          expectedLanguage: jobLanguage,
          action: "retry",
        },
        traceId: payload.traceId,
        requestId: context.requestId,
        error: `retry_still_mismatched:${retryGuardrail.reason}`,
      });
      logger.warn("Guideline guardrail retry still mismatched", {
        expectedLanguage: jobLanguage,
        reason: retryGuardrail.reason,
      });
      throw new LanguageGenerationError(
        jobLanguage,
        "guideline-analysis",
        retryGuardrail.reason,
      );
    }
  }

  const stored = await upsertAnalysisRun(
    context,
    {
      executionId: job.id,
      patientId: job.patientId,
      guidelineId: canonicalGuidelineId,
      audience,
      snapshot,
      language: jobLanguage,
      payload: analysis,
      latencyMs: Date.now() - startedAt,
      versions,
    },
    logger,
  );
  return stored;
}

async function handleScheduled(
  event: ScheduledEvent,
  env: GuidelineWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "guideline-worker",
    new Request("https://scheduled.internal/guideline"),
    env,
    execution,
  );
  const logger = context.logger.child({
    channel: "scheduled",
    cron: event.cron,
  });
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "guideline",
    logger,
  });
  const startedAt = Date.now();
  const queue = context.env.GUIDELINE_QUEUE;
  const runtimeV2Enabled = isGuidelineRuntimeV2Enabled(context.env);

  if (!queue) {
    const error = new Error(
      "Guideline queue binding missing for scheduled sweep",
    );
    logger.error("Guideline stuck-job sweep cannot run without queue binding", {
      error: error.message,
    });
    metrics.record("guideline.stuck_job_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: error.message,
    });
    throw error;
  }

  if (!runtimeV2Enabled) {
    logger.info("Guideline stuck-job sweep skipped (runtime-v2 disabled)", {
      runtimeV2Enabled,
    });
    metrics.record("guideline.stuck_job_sweep", {
      dims: { status: "skipped" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
    });
    return;
  }

  try {
    const db = getWorkerDb(context.env, context.executionGuard);
    const sweep = await recoverAndSweepLlmJobs(db, queue, {
      worker: "guideline",
      ownerTerminalizer: createGuidelineOwnerTerminalizer(db),
      nowMs: event.scheduledTime,
      maxProcessingStalenessMs: GUIDELINE_MAX_JOB_LATENCY_MS,
      metrics,
      requestId: context.requestId,
      traceId: context.traceId,
    });

    metrics.record("guideline.stuck_job_sweep", {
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
      logger.warn("Guideline stuck-job sweep completed with changes", {
        runtimeV2Enabled,
        requeued: sweep.requeued,
        markedFailed: sweep.markedFailed,
      });
      return;
    }

    logger.info("Guideline stuck-job sweep completed", {
      runtimeV2Enabled,
      requeued: 0,
      markedFailed: 0,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.error("Guideline stuck-job sweep failed", {
      error: failure.message,
      stack: failure.stack,
    });
    metrics.record("guideline.stuck_job_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: failure.message,
    });
    throw failure;
  }
}

const handlers = {
  async fetch(
    request: Request,
    env: GuidelineWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "guideline-worker",
      request,
      env,
      execution,
    );
    return composedFetchHandler(context);
  },
  async queue(
    batch: MessageBatch<unknown>,
    env: GuidelineWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },
  async scheduled(
    event: ScheduledEvent,
    env: GuidelineWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleScheduled(event, env, execution);
  },
};

export default withStagingMaintenance("guideline", handlers);
