import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { createAlertDispatcher } from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { createGeminiClient } from "@workers/shared/gemini";
import {
  resolveCaregiverGuideContent,
  resolveGuidelineContent,
} from "@workers/shared/guideline-content";
import { jsonResponse } from "@workers/shared/http";
import { shouldApplyLanguageGuardrail } from "@workers/shared/language-guardrail";
import { isLlmJobRuntimeV2GuidelineEnabled } from "@workers/shared/llm-jobs/flags";
import {
  claimLlmJob,
  completeLlmJob,
  createLlmJob,
  ensureClaimableLlmJob,
  failLlmJob,
  rescheduleLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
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
  type SnapshotRecord,
} from "@workers/shared/patient-snapshot";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertGuidelineMessage,
  assertLlmJobQueueMessage,
  createGuidelineQueueMessage,
  createLlmJobQueueMessage,
  type GuidelineQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { Router } from "@workers/shared/router";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  integrationDeadLetters,
  type llmJobs,
} from "~/lib/database/schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import {
  getNccnGuidelineAliasHints,
  NCCN_GUIDELINE_IDS,
  resolveCanonicalNccnGuidelineId,
} from "~/lib/guidelines/nccn-data.server";
import { getLanguageName } from "~/lib/i18n/language-names";
import {
  buildGuidelineRecommendationFallback,
  extractGuidelineRecommendations,
  type GuidelineRecommendation,
  mergeGuidelineRecommendations,
} from "./recommendations";
import {
  computeGuidelineRetryPlan,
  GUIDELINE_MAX_JOB_LATENCY_MS,
} from "./retry";
import {
  type GuidelineAnalysisAudience,
  type GuidelineAnalysisRow,
  type GuidelineRouteContext,
  type GuidelineWorkerEnv,
  loadAnalysisRun,
  MODEL_NAME,
  performGuidelineAnalysis,
  upsertAnalysisRun,
} from "./shared";

type GuidelineJobRow = typeof guidelineJobs.$inferSelect;

type LanguageContext = {
  languageRequest?: string | null;
  languageRequestSource?: string | null;
  languageStoredPreference?: string | null;
  languageEffectiveSource?: string | null;
};

type GuidelineScheduleJobResult = {
  id: string;
  contextHash: string | null;
  cached: boolean;
  queued: boolean;
  result?: unknown;
};

function normalizeGuidelineAudience(value: unknown): GuidelineAnalysisAudience {
  return value === "caregiver" ? "caregiver" : "patient";
}

function normalizeSuppliedJobId(jobId: string | undefined): string | undefined {
  const normalized = jobId?.trim();
  return normalized ? normalized : undefined;
}

function resolveCaregiverGuideContentForAudience(
  audience: GuidelineAnalysisAudience,
): string | undefined {
  return audience === "caregiver" ? resolveCaregiverGuideContent() : undefined;
}

const DEFAULT_RECOMMENDATION_LIMIT = 5;
const GUIDELINE_QUEUE_NAME = "polaris-guideline";
const GUIDELINE_RUNTIME_V2_RETRY_DELAY_SECONDS = 30;
const GUIDELINE_RUNTIME_V2_LEASE_MS = 10 * 60_000;

function boundRecommendationLimit(limit: number): number {
  return Math.max(1, Math.min(Math.trunc(limit), DEFAULT_RECOMMENDATION_LIMIT));
}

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

function isGuidelineRuntimeV2Enabled(env: GuidelineWorkerEnv): boolean {
  return isLlmJobRuntimeV2GuidelineEnabled(env);
}

function hydrateGuidelineMessageFromCanonicalJob(
  job: typeof llmJobs.$inferSelect,
): GuidelineQueueMessage {
  const payload = safeParseObject(job.payload) ?? {};
  const typeCandidate =
    typeof payload.type === "string" ? payload.type : job.jobType;
  const type = typeCandidate;
  if (type !== "recommendation" && type !== "analysis") {
    throw new Error(`Unsupported canonical guideline job type: ${job.jobType}`);
  }

  const guidelineId =
    typeof payload.guidelineId === "string" ? payload.guidelineId : undefined;
  const contextHash =
    typeof payload.contextHash === "string" ? payload.contextHash : undefined;
  const limit =
    typeof payload.limit === "number" ? Math.trunc(payload.limit) : undefined;
  const force = typeof payload.force === "boolean" ? payload.force : undefined;
  const language =
    typeof payload.language === "string"
      ? payload.language
      : normalizeQueueLanguage(null);
  const audience = normalizeGuidelineAudience(payload.audience);

  const rawMetadata =
    payload.metadata && typeof payload.metadata === "object"
      ? (payload.metadata as Record<string, unknown>)
      : undefined;

  return createGuidelineQueueMessage({
    jobId: job.id,
    type,
    patientId: job.patientId,
    audience,
    guidelineId,
    contextHash,
    limit,
    force,
    language,
    traceId: job.traceId ?? crypto.randomUUID(),
    queuedAt: Date.now(),
    metadata: rawMetadata,
  });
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
    let payload: GuidelineQueueMessage | null = null;
    let canonicalGuard: {
      jobId: string;
      attempt: number;
      traceId: string;
    } | null = null;

    if (runtimeV2Enabled) {
      try {
        const canonicalMessage = assertLlmJobQueueMessage(message.body);
        if (canonicalMessage.worker !== "guideline") {
          message.ack();
          logger.warn("Skipping non-guideline canonical queue message", {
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
            worker: "guideline",
            traceId: canonicalMessage.traceId,
            leaseMs: GUIDELINE_RUNTIME_V2_LEASE_MS,
          },
          {
            metrics,
            logger,
            requestId: baseContext.requestId,
            traceId: canonicalMessage.traceId,
          },
        );

        if (!claimed || !claimed.job.traceId) {
          metrics.record("llm_job.stale_write_skipped", {
            dims: {
              worker: "guideline",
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
            "Skipping stale canonical guideline queue message (claim did not acquire row)",
            {
              messageId: message.id,
              jobId: canonicalMessage.jobId,
            },
          );
          continue;
        }

        payload = hydrateGuidelineMessageFromCanonicalJob(claimed.job);
        canonicalGuard = {
          jobId: claimed.job.id,
          attempt: claimed.job.attempt,
          traceId: claimed.job.traceId,
        };
      } catch {
        // Fallback to legacy payload parsing.
      }
    }

    if (!payload) {
      try {
        const parsed = assertGuidelineMessage(message.body);
        payload = {
          ...parsed,
          language: normalizeQueueLanguage(parsed.language),
        };
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        logger.error("Invalid guideline queue payload", {
          messageId: message.id,
          error: failure.message,
        });
        message.ack();
        continue;
      }
    }

    const routeContext = Object.freeze({
      ...baseContext,
      request: new Request(`https://queue.internal/guideline/${payload.jobId}`),
      params: {},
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
        message.attempts,
      );

      if (canonicalGuard) {
        const completed = await completeLlmJob(
          db,
          {
            jobId: canonicalGuard.jobId,
            attempt: canonicalGuard.attempt,
            traceId: canonicalGuard.traceId,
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

      message.ack();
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
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      const job = await loadGuidelineJob(routeContext, payload.jobId);
      if (!job) {
        jobLogger.error("Guideline job missing after failure", {
          error: failure.message,
        });
        message.ack();
        continue;
      }

      const retryPlan = determineRetryPlan(job);
      await markGuidelineJobFailure(
        routeContext,
        job,
        failure,
        retryPlan,
        payload.type,
      );

      if (canonicalGuard) {
        if (retryPlan.retry) {
          const retryDelaySeconds =
            retryPlan.delaySeconds ?? GUIDELINE_RUNTIME_V2_RETRY_DELAY_SECONDS;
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
          const failedCanonical = await failLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
              error: failure.message,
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
        );
        await markGuidelineAnalysisRunFailure(routeContext, {
          patientId: job.patientId,
          guidelineId: job.guidelineId,
          audience: normalizeGuidelineAudience(
            payload.audience ?? job.audience,
          ),
          contextHash: job.contextHash,
          language: job.language,
          previous: previousRun,
        });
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
      if (!retryPlan.retry) {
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

      if (
        retryPlan.retry &&
        retryPlan.delaySeconds &&
        retryPlan.delaySeconds > 0
      ) {
        message.retry({ delaySeconds: retryPlan.delaySeconds });
        jobLogger.warn("Retrying guideline job", {
          error: failure.message,
          delaySeconds: retryPlan.delaySeconds,
        });
        continue;
      }

      if (retryPlan.retry) {
        message.retry();
        jobLogger.warn("Retrying guideline job immediately", {
          error: failure.message,
        });
        continue;
      }

      message.ack();
      jobLogger.error("Guideline job moved to dead letter", {
        error: failure.message,
      });
      await recordGuidelineDeadLetter(routeContext, job, payload, failure);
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

  switch (payload.type) {
    case "recommendation": {
      const result = await runRecommendationJob(context, job, payload, logger);
      return markGuidelineJobCompleted(
        context,
        job,
        { result, resultId: null },
        "recommendation",
      );
    }
    case "analysis": {
      const analysis = await runAnalysisJob(
        context,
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
  );

  if (analysis?.status !== "completed") {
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
    { resultId: analysis.id, result: serializeAnalysis(analysis) },
    "analysis",
  );
}

async function runRecommendationJob(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  payload: GuidelineQueueMessage,
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
) {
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
    throw new Error("No context snapshot available for recommendations");
  }
  const client = createGeminiClient(context);
  const recommendations = await createGuidelineRecommendations(
    client,
    snapshot.summary,
    payload.limit ?? DEFAULT_RECOMMENDATION_LIMIT,
    logger,
    payload.language,
  );
  logger.info("Generated guideline recommendations", {
    count: recommendations.length,
  });
  return {
    patientId: job.patientId,
    contextHash: snapshot.inputHash,
    recommendations,
  };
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
  const existing = await loadAnalysisRun(
    context,
    job.patientId,
    canonicalGuidelineId,
    snapshot.inputHash,
    jobLanguage,
    audience,
  );
  if (existing?.status === "completed" && !payload.force) {
    logger.info("Returning cached guideline analysis", {
      analysisId: existing.id,
    });
    return existing;
  }

  // Ensure an analysis record exists so the UI can show stage progress during
  // queue processing (e.g. before a completed analysis is available).
  await ensureGuidelineAnalysisRunSeed(context, {
    patientId: job.patientId,
    guidelineId: canonicalGuidelineId,
    audience,
    snapshot,
    language: jobLanguage,
  });

  // If the last attempt failed permanently, reset to pending so the UI reflects
  // the new attempt instead of showing a stale failure state while queued.
  if (existing?.status === "failed") {
    await resetFailedGuidelineAnalysisRun(context, {
      patientId: job.patientId,
      guidelineId: canonicalGuidelineId,
      contextHash: snapshot.inputHash,
      language: jobLanguage,
      audience,
    });
  }

  const startedAt = Date.now();
  const client = createGeminiClient(context);

  await updateGuidelineAnalysisStage(context, {
    patientId: job.patientId,
    guidelineId: canonicalGuidelineId,
    contextHash: snapshot.inputHash,
    language: jobLanguage,
    audience,
    stage: "loading_context",
  });

  await updateGuidelineAnalysisStage(context, {
    patientId: job.patientId,
    guidelineId: canonicalGuidelineId,
    contextHash: snapshot.inputHash,
    language: jobLanguage,
    audience,
    stage: "analyzing_compliance",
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
    }
  }

  const stored = await upsertAnalysisRun(
    context,
    {
      patientId: job.patientId,
      guidelineId: canonicalGuidelineId,
      audience,
      snapshot,
      language: jobLanguage,
      payload: analysis,
      latencyMs: Date.now() - startedAt,
    },
    logger,
  );
  return stored;
}

async function ensureGuidelineAnalysisRunSeed(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    audience: GuidelineAnalysisAudience;
    snapshot: SnapshotRecord;
    language: string;
  },
): Promise<void> {
  const db = getWorkerDb(context.env);
  const now = new Date();
  await db
    .insert(guidelineAnalysisRuns)
    .values({
      id: crypto.randomUUID(),
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      audience: input.audience,
      snapshotId: input.snapshot.id,
      contextHash: input.snapshot.inputHash,
      language: normalizeQueueLanguage(input.language),
      summary: null,
      sections: null,
      analysis: "{}",
      model: MODEL_NAME,
      status: "pending",
      currentStage: "initializing",
      latencyMs: 0,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
}

async function updateGuidelineAnalysisStage(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    audience: GuidelineAnalysisAudience;
    contextHash: string;
    language: string;
    stage: "loading_context" | "analyzing_compliance";
  },
): Promise<void> {
  const db = getWorkerDb(context.env);
  await db
    .update(guidelineAnalysisRuns)
    .set({ currentStage: input.stage, updatedAt: new Date() })
    .where(
      and(
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.audience, input.audience),
        eq(guidelineAnalysisRuns.contextHash, input.contextHash),
        eq(guidelineAnalysisRuns.language, input.language),
      ),
    );
}

async function resetFailedGuidelineAnalysisRun(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    audience: GuidelineAnalysisAudience;
    contextHash: string;
    language: string;
  },
): Promise<void> {
  const db = getWorkerDb(context.env);
  const now = new Date();
  await db
    .update(guidelineAnalysisRuns)
    .set({
      status: "pending",
      currentStage: "initializing",
      updatedAt: now,
    })
    .where(
      and(
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.audience, input.audience),
        eq(guidelineAnalysisRuns.contextHash, input.contextHash),
        eq(guidelineAnalysisRuns.language, input.language),
        eq(guidelineAnalysisRuns.status, "failed"),
      ),
    );
}

async function markGuidelineAnalysisRunFailure(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    audience: GuidelineAnalysisAudience;
    contextHash: string;
    language: string;
    previous: GuidelineAnalysisRow | null;
  },
): Promise<void> {
  const db = getWorkerDb(context.env);
  const now = new Date();

  if (input.previous?.status === "completed") {
    // Preserve the last completed analysis if a forced refresh fails.
    await db
      .update(guidelineAnalysisRuns)
      .set({ currentStage: "completed", updatedAt: now })
      .where(
        and(
          eq(guidelineAnalysisRuns.patientId, input.patientId),
          eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
          eq(guidelineAnalysisRuns.audience, input.audience),
          eq(guidelineAnalysisRuns.contextHash, input.contextHash),
          eq(guidelineAnalysisRuns.language, input.language),
        ),
      );
    return;
  }

  await db
    .update(guidelineAnalysisRuns)
    .set({ status: "failed", updatedAt: now })
    .where(
      and(
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.audience, input.audience),
        eq(guidelineAnalysisRuns.contextHash, input.contextHash),
        eq(guidelineAnalysisRuns.language, input.language),
      ),
    );
}

function determineRetryPlan(job: GuidelineJobRow): {
  retry: boolean;
  delaySeconds?: number;
} {
  return computeGuidelineRetryPlan({
    queuedAt: job.queuedAt,
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
  });
}

async function markGuidelineJobProcessing(
  context: GuidelineRouteContext,
  jobId: string,
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env);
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
  const startedAt = job.startedAt ?? now;
  const attempts = (job.attempts ?? 0) + 1;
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

async function markGuidelineJobCompleted(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  result: { result?: unknown; resultId?: string | null },
  jobType?: "recommendation" | "analysis",
): Promise<GuidelineJobRow> {
  const db = getWorkerDb(context.env);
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
  const serviceType =
    jobType === "recommendation"
      ? "guideline_recommendation"
      : "guideline_analysis";
  await finalizeJobPayment(db, job.id, serviceType, true);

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

async function markGuidelineJobFailure(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  error: Error,
  plan: { retry: boolean; delaySeconds?: number },
  jobType?: "recommendation" | "analysis",
): Promise<void> {
  const db = getWorkerDb(context.env);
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
  if (!plan.retry) {
    const serviceType =
      jobType === "recommendation"
        ? "guideline_recommendation"
        : "guideline_analysis";
    await finalizeJobPayment(db, job.id, serviceType, false);
  }
}

async function recordGuidelineDeadLetter(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
  payload: GuidelineQueueMessage,
  error: Error,
): Promise<void> {
  const db = getWorkerDb(context.env);
  const now = new Date();
  await db.insert(integrationDeadLetters).values({
    id: crypto.randomUUID(),
    queueName: GUIDELINE_QUEUE_NAME,
    payload: JSON.stringify({
      jobId: job.id,
      type: job.type,
      payload,
    }),
    lastError: error.message,
    attempts: job.attempts,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
}

async function loadGuidelineJob(
  context: GuidelineRouteContext,
  jobId: string,
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.id, jobId))
    .limit(1);
  return records[0] ?? null;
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
    const db = getWorkerDb(context.env);
    const sweep = await sweepStuckLlmJobs(db, queue, {
      worker: "guideline",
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

export default {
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

async function handleRecommendGuidelines(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const { patientId, limit, language } = await parseJsonBody<{
    patientId: string;
    limit?: number;
    language?: string;
  }>(context.request, {
    patientId: "string",
    limit: "number?",
    language: "string?",
  });

  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(404, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const client = createGeminiClient(context);
  const recommendations = await createGuidelineRecommendations(
    client,
    snapshot.summary,
    limit ?? DEFAULT_RECOMMENDATION_LIMIT,
    context.logger,
    language,
  );

  return jsonResponse({
    patientId,
    contextHash: snapshot.inputHash,
    recommendations,
  });
}

async function handleAnalyzeGuideline(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const {
    patientId,
    guidelineId,
    force,
    language,
    audience: rawAudience,
  } = await parseJsonBody<{
    patientId: string;
    guidelineId: string;
    force?: boolean;
    language?: string;
    audience?: string;
  }>(context.request, {
    patientId: "string",
    guidelineId: "string",
    force: "boolean?",
    language: "string?",
    audience: "string?",
  });
  const canonicalGuidelineId =
    resolveCanonicalNccnGuidelineId(guidelineId) ?? guidelineId;
  const audience = normalizeGuidelineAudience(rawAudience);

  const guidelineContent = resolveGuidelineContent(canonicalGuidelineId);
  if (!guidelineContent) {
    throw new HttpError(400, "Unknown guideline identifier", {
      code: "guideline_unknown",
      expose: true,
    });
  }
  const caregiverGuideContent =
    resolveCaregiverGuideContentForAudience(audience);

  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(404, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const resolvedLanguage = normalizeQueueLanguage(language);

  const existing = await loadAnalysisRun(
    context,
    patientId,
    canonicalGuidelineId,
    snapshot.inputHash,
    resolvedLanguage,
    audience,
  );
  if (existing?.status === "completed" && !force) {
    return jsonResponse({
      cached: true as const,
      run: serializeAnalysis(existing),
    });
  }

  const logger = context.logger.child({
    patientId,
    guidelineId: canonicalGuidelineId,
    contextHash: snapshot.inputHash,
  });
  const startedAt = Date.now();
  const client = createGeminiClient(context);
  const analysis = await performGuidelineAnalysis(
    client,
    snapshot.summary,
    canonicalGuidelineId,
    guidelineContent,
    logger,
    resolvedLanguage,
    {
      audience,
      caregiverGuideContent,
      executiveSummaryLength: "expanded",
    },
  );
  const latencyMs = Date.now() - startedAt;

  const stored = await upsertAnalysisRun(
    context,
    {
      patientId,
      guidelineId: canonicalGuidelineId,
      audience,
      snapshot,
      language: resolvedLanguage,
      payload: analysis,
      latencyMs,
    },
    logger,
  );

  return jsonResponse({
    cached: false as const,
    run: serializeAnalysis(stored),
  });
}

async function handleGetGuidelineAnalysis(context: GuidelineRouteContext) {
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
  const language = url.searchParams.get("language") ?? undefined;
  const audience = normalizeGuidelineAudience(url.searchParams.get("audience"));

  const run = await loadAnalysisRun(
    context,
    patientId,
    guidelineId,
    contextHash,
    language,
    audience,
  );
  if (!run) {
    throw new HttpError(404, "Guideline analysis not found", {
      code: "analysis_missing",
      expose: true,
    });
  }

  if (run.status === "pending") {
    throw new HttpError(409, "Guideline analysis is still processing", {
      code: "analysis_pending",
      expose: true,
    });
  }

  if (run.status === "failed") {
    throw new HttpError(500, "Guideline analysis failed", {
      code: "analysis_failed",
      expose: true,
    });
  }

  return jsonResponse({ run: serializeAnalysis(run) });
}

function ensureAuthorized(context: GuidelineRouteContext) {
  const expected = (context.env as Env & { API_AUTH_TOKEN?: string })
    .API_AUTH_TOKEN;
  if (!expected) {
    throw new HttpError(500, "API authentication not configured", {
      code: "guideline_auth_missing",
      expose: false,
    });
  }

  const provided =
    context.request.headers.get("x-api-key") ??
    extractBearerToken(context.request.headers.get("authorization"));
  if (!provided || !timingSafeEqual(expected, provided)) {
    throw new HttpError(401, "Unauthorized", {
      code: "guideline_auth_invalid",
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

async function loadLatestRecommendationJob(
  context: GuidelineRouteContext,
  patientId: string,
  contextHash: string,
  limit: number,
  language?: string,
): Promise<(GuidelineJobRow & { result: unknown | null }) | null> {
  const db = getWorkerDb(context.env);
  const resolvedLanguage = normalizeQueueLanguage(language);
  const boundedLimit = Math.max(
    1,
    Math.min(limit, DEFAULT_RECOMMENDATION_LIMIT),
  );
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.contextHash, contextHash),
        eq(guidelineJobs.type, "recommendation"),
        eq(guidelineJobs.language, resolvedLanguage),
        eq(guidelineJobs.status, "completed"),
      ),
    )
    .orderBy(desc(guidelineJobs.completedAt))
    .limit(10);

  const job = records.find((record) => {
    const payload = safeParseJson<{ limit?: number }>(record.payload);
    const jobLimit = Math.max(
      1,
      Math.min(
        payload?.limit ?? DEFAULT_RECOMMENDATION_LIMIT,
        DEFAULT_RECOMMENDATION_LIMIT,
      ),
    );
    return jobLimit === boundedLimit;
  });

  if (!job) return null;
  let parsed: unknown | null = null;
  if (job.result) {
    try {
      parsed = JSON.parse(job.result);
    } catch {
      parsed = null;
    }
  }
  return { ...job, result: parsed } as GuidelineJobRow & {
    result: unknown | null;
  };
}

async function loadLatestInFlightRecommendationJob(
  context: GuidelineRouteContext,
  patientId: string,
  contextHash: string,
  limit: number,
  language?: string,
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env);
  const resolvedLanguage = normalizeQueueLanguage(language);
  const boundedLimit = Math.max(
    1,
    Math.min(limit, DEFAULT_RECOMMENDATION_LIMIT),
  );

  const records = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.contextHash, contextHash),
        eq(guidelineJobs.type, "recommendation"),
        eq(guidelineJobs.language, resolvedLanguage),
        inArray(guidelineJobs.status, ["queued", "processing"]),
      ),
    )
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(10);

  const job = records.find((record) => {
    const payload = safeParseJson<{ limit?: number }>(record.payload);
    const jobLimit = Math.max(
      1,
      Math.min(
        payload?.limit ?? DEFAULT_RECOMMENDATION_LIMIT,
        DEFAULT_RECOMMENDATION_LIMIT,
      ),
    );

    if (jobLimit !== boundedLimit) return false;
    return (
      Date.now() - record.queuedAt.getTime() <= GUIDELINE_MAX_JOB_LATENCY_MS
    );
  });

  return job ?? null;
}

async function loadLatestInFlightAnalysisJob(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    language?: string;
    force: boolean;
    audience: GuidelineAnalysisAudience;
  },
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env);
  const resolvedLanguage = normalizeQueueLanguage(input.language);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, input.patientId),
        eq(guidelineJobs.guidelineId, input.guidelineId),
        eq(guidelineJobs.audience, input.audience),
        eq(guidelineJobs.contextHash, input.contextHash),
        eq(guidelineJobs.type, "analysis"),
        eq(guidelineJobs.language, resolvedLanguage),
        inArray(guidelineJobs.status, ["queued", "processing"]),
      ),
    )
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(10);

  const job = records.find((record) => {
    const payload = safeParseJson<{ force?: boolean }>(record.payload);
    const jobForce = Boolean(payload?.force);
    if (jobForce !== input.force) return false;
    return (
      Date.now() - record.queuedAt.getTime() <= GUIDELINE_MAX_JOB_LATENCY_MS
    );
  });

  return job ?? null;
}

async function loadLatestCompletedAnalysisJob(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    language?: string;
    audience: GuidelineAnalysisAudience;
  },
): Promise<(GuidelineJobRow & { result: unknown | null }) | null> {
  const db = getWorkerDb(context.env);
  const resolvedLanguage = normalizeQueueLanguage(input.language);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, input.patientId),
        eq(guidelineJobs.guidelineId, input.guidelineId),
        eq(guidelineJobs.audience, input.audience),
        eq(guidelineJobs.contextHash, input.contextHash),
        eq(guidelineJobs.type, "analysis"),
        eq(guidelineJobs.language, resolvedLanguage),
        eq(guidelineJobs.status, "completed"),
      ),
    )
    .orderBy(desc(guidelineJobs.completedAt))
    .limit(1);

  const job = records[0];
  if (!job) return null;

  let parsed: unknown | null = null;
  if (job.result) {
    try {
      parsed = JSON.parse(job.result);
    } catch {
      parsed = null;
    }
  }

  return { ...job, result: parsed } as GuidelineJobRow & {
    result: unknown | null;
  };
}

async function loadGuidelineJobById(
  context: GuidelineRouteContext,
  jobId: string,
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.id, jobId))
    .limit(1);
  return records[0] ?? null;
}

function assertSuppliedGuidelineJobMatches(
  job: GuidelineJobRow,
  expected:
    | {
        type: "recommendation";
        patientId: string;
        contextHash: string;
        language: string;
        limit: number;
      }
    | {
        type: "analysis";
        patientId: string;
        guidelineId: string;
        audience: GuidelineAnalysisAudience;
        contextHash: string;
        language: string;
        force: boolean;
      },
) {
  const payload = safeParseJson<Record<string, unknown>>(job.payload) ?? {};
  const storedLanguage = normalizeQueueLanguage(job.language);
  const expectedLanguage = normalizeQueueLanguage(expected.language);
  const storedRecommendationLimit =
    typeof payload.limit === "number"
      ? boundRecommendationLimit(payload.limit)
      : undefined;
  const storedAnalysisForce = payload.force === true;
  const mismatched =
    job.type !== expected.type ||
    job.patientId !== expected.patientId ||
    job.contextHash !== expected.contextHash ||
    storedLanguage !== expectedLanguage ||
    (expected.type === "recommendation" &&
      storedRecommendationLimit !== boundRecommendationLimit(expected.limit)) ||
    (expected.type === "analysis" &&
      (job.guidelineId !== expected.guidelineId ||
        job.audience !== expected.audience ||
        storedAnalysisForce !== expected.force));

  if (mismatched) {
    throw new HttpError(
      409,
      "Supplied jobId belongs to another guideline job",
      {
        code: "guideline_job_id_conflict",
        expose: true,
      },
    );
  }
}

async function resolveExistingSuppliedGuidelineJob(
  context: GuidelineRouteContext,
  input:
    | {
        jobId?: string;
        type: "recommendation";
        patientId: string;
        contextHash: string;
        language: string;
        limit: number;
      }
    | {
        jobId?: string;
        type: "analysis";
        patientId: string;
        guidelineId: string;
        audience: GuidelineAnalysisAudience;
        contextHash: string;
        language: string;
        force: boolean;
      },
): Promise<GuidelineScheduleJobResult | null> {
  const suppliedJobId = normalizeSuppliedJobId(input.jobId);
  if (!suppliedJobId) return null;

  const existingJob = await loadGuidelineJobById(context, suppliedJobId);
  if (!existingJob) return null;

  assertSuppliedGuidelineJobMatches(existingJob, input);
  return reuseSuppliedGuidelineJob(context, existingJob);
}

async function reuseSuppliedGuidelineJob(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
): Promise<GuidelineScheduleJobResult> {
  if (job.status !== "completed") {
    await enqueueGuidelineJobMessage(context, job);
  }

  const parsedResult =
    job.status === "completed" && job.result ? safeParseJson(job.result) : null;

  return {
    id: job.id,
    contextHash: job.contextHash,
    cached: job.status === "completed",
    queued: job.status !== "completed",
    ...(parsedResult !== null ? { result: parsedResult } : {}),
  };
}

async function enqueueGuidelineJobMessage(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
): Promise<void> {
  if (job.type !== "recommendation" && job.type !== "analysis") {
    throw new HttpError(409, "Supplied jobId is not a guideline worker job", {
      code: "guideline_job_type_conflict",
      expose: true,
    });
  }

  const queue = context.env.GUIDELINE_QUEUE;
  if (!queue) {
    throw new HttpError(503, "Guideline queue is not configured", {
      code: "guideline_queue_missing",
    });
  }

  const payload = safeParseJson<Record<string, unknown>>(job.payload) ?? {};
  const rawLimit = payload.limit;
  const limit =
    job.type === "recommendation" && typeof rawLimit === "number"
      ? boundRecommendationLimit(rawLimit)
      : undefined;
  const force = typeof payload.force === "boolean" ? payload.force : undefined;
  const languageContext =
    payload.languageContext && typeof payload.languageContext === "object"
      ? (payload.languageContext as Record<string, unknown>)
      : undefined;

  if (isGuidelineRuntimeV2Enabled(context.env)) {
    const db = getWorkerDb(context.env);
    const ensured = await ensureClaimableLlmJob(db, {
      id: job.id,
      worker: "guideline",
      jobType: job.type,
      patientId: job.patientId,
      requestedBy: job.patientId,
      phase: "default",
      priority: "interactive",
      maxAttempts: job.maxAttempts ?? 5,
      payload: {
        type: job.type,
        audience: normalizeGuidelineAudience(job.audience),
        guidelineId: job.guidelineId ?? undefined,
        contextHash: job.contextHash ?? undefined,
        force,
        limit,
        language: job.language,
        metadata: languageContext ? { languageContext } : undefined,
      },
      availableAt: new Date(),
      queuedAt: new Date(),
      legacyTable: "guideline_jobs",
      legacyJobId: job.id,
    });
    if (!ensured.shouldEnqueue) {
      return;
    }

    await queue.send(
      createLlmJobQueueMessage({
        jobId: job.id,
        worker: "guideline",
        jobType: job.type,
        phase: ensured.job.phase,
        attempt: ensured.job.attempt,
      }),
    );
    return;
  }

  await queue.send(
    createGuidelineQueueMessage({
      jobId: job.id,
      type: job.type,
      patientId: job.patientId,
      audience: normalizeGuidelineAudience(job.audience),
      guidelineId: job.guidelineId ?? undefined,
      contextHash: job.contextHash ?? undefined,
      limit,
      force,
      language: job.language,
      metadata: languageContext ? { languageContext } : undefined,
    }),
  );
}

function isGuidelineJobIdConflictError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes("guideline_jobs.id") ||
    message.includes("unique constraint failed: guideline_jobs.id")
  );
}

async function createGuidelineJob(
  context: GuidelineRouteContext,
  input:
    | {
        type: "recommendation";
        jobId?: string;
        patientId: string;
        limit: number;
        audience?: GuidelineAnalysisAudience;
        snapshot?: SnapshotRecord;
        language?: string;
        languageContext?: LanguageContext;
      }
    | {
        type: "analysis";
        jobId?: string;
        patientId: string;
        guidelineId: string;
        audience?: GuidelineAnalysisAudience;
        snapshot?: SnapshotRecord;
        force?: boolean;
        language?: string;
        languageContext?: LanguageContext;
      },
) {
  const db = getWorkerDb(context.env);
  const runtimeV2Enabled = isGuidelineRuntimeV2Enabled(context.env);
  const queue = context.env.GUIDELINE_QUEUE;
  if (!queue) {
    throw new HttpError(503, "Guideline queue is not configured", {
      code: "guideline_queue_missing",
    });
  }
  const snapshot =
    "snapshot" in input && input.snapshot
      ? input.snapshot
      : await loadLatestSnapshot(context, input.patientId);
  if (!snapshot) {
    throw new HttpError(400, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }
  const suppliedJobId = normalizeSuppliedJobId(input.jobId);
  const jobId = suppliedJobId ?? crypto.randomUUID();
  const now = new Date();
  const language = normalizeQueueLanguage(input.language);
  const audience = input.audience ?? "patient";
  const recommendationLimit =
    input.type === "recommendation"
      ? boundRecommendationLimit(input.limit)
      : undefined;
  const payload: Record<string, unknown> = {
    force: "force" in input ? (input.force ?? false) : undefined,
    limit: recommendationLimit,
    audience,
  };
  if (input.languageContext) {
    payload.languageContext = input.languageContext;
  }
  try {
    await db.insert(guidelineJobs).values({
      id: jobId,
      type: input.type,
      patientId: input.patientId,
      guidelineId: "guidelineId" in input ? input.guidelineId : null,
      audience,
      contextHash: snapshot.inputHash,
      language,
      status: "queued",
      attempts: 0,
      maxAttempts: 5,
      payload: JSON.stringify(payload),
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    if (suppliedJobId && isGuidelineJobIdConflictError(error)) {
      const existingJob = await loadGuidelineJobById(context, suppliedJobId);
      if (existingJob) {
        assertSuppliedGuidelineJobMatches(
          existingJob,
          input.type === "analysis"
            ? {
                type: "analysis",
                patientId: input.patientId,
                guidelineId: input.guidelineId,
                audience,
                contextHash: snapshot.inputHash,
                language,
                force: Boolean(input.force),
              }
            : {
                type: "recommendation",
                patientId: input.patientId,
                contextHash: snapshot.inputHash,
                language,
                limit: recommendationLimit ?? DEFAULT_RECOMMENDATION_LIMIT,
              },
        );
        return reuseSuppliedGuidelineJob(context, existingJob);
      }
    }
    throw error;
  }

  if (runtimeV2Enabled) {
    await createLlmJob(db, {
      id: jobId,
      worker: "guideline",
      jobType: input.type,
      patientId: input.patientId,
      requestedBy: input.patientId,
      phase: "default",
      priority: "interactive",
      maxAttempts: 5,
      payload: {
        type: input.type,
        audience,
        guidelineId: "guidelineId" in input ? input.guidelineId : undefined,
        contextHash: snapshot.inputHash,
        force: "force" in input ? (input.force ?? false) : undefined,
        limit: recommendationLimit,
        language,
        metadata: input.languageContext
          ? { languageContext: input.languageContext }
          : undefined,
      },
      availableAt: now,
      queuedAt: now,
      legacyTable: "guideline_jobs",
      legacyJobId: jobId,
    });
  }

  const message = createGuidelineQueueMessage({
    jobId,
    type: input.type,
    patientId: input.patientId,
    audience,
    guidelineId: "guidelineId" in input ? input.guidelineId : undefined,
    contextHash: snapshot.inputHash,
    limit: recommendationLimit,
    force: "force" in input ? input.force : undefined,
    language,
    metadata: input.languageContext
      ? { languageContext: input.languageContext }
      : undefined,
  });
  const canonicalMessage = createLlmJobQueueMessage({
    jobId,
    worker: "guideline",
    jobType: input.type,
    phase: "default",
    attempt: 0,
  });
  if (runtimeV2Enabled) {
    await queue.send(canonicalMessage);
  } else {
    await queue.send(message);
  }
  return {
    id: jobId,
    contextHash: snapshot.inputHash,
    cached: false,
    queued: true,
  };
}

function _createGuidelineGeminiClient(context: GuidelineRouteContext) {
  const apiKey = (context.env as Env & { GEMINI_API_KEY?: string })
    .GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError(500, "GEMINI_API_KEY is not configured", {
      code: "gemini_key_missing",
    });
  }
  return new GoogleGenAI({ apiKey });
}

async function createGuidelineRecommendations(
  client: GoogleGenAI,
  summary: string,
  limit: number,
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
  language?: string,
): Promise<GuidelineRecommendation[]> {
  const boundedLimit = Math.max(1, Math.min(limit, 5)); // Max 5 recommendations
  const guidelineNames = NCCN_GUIDELINE_IDS;
  const aliasHints = guidelineNames
    .map((guidelineId) => {
      const aliases = getNccnGuidelineAliasHints(guidelineId);
      if (aliases.length === 0) return null;
      return `- ${guidelineId}: ${aliases.join(", ")}`;
    })
    .filter((line): line is string => Boolean(line))
    .join("\n");
  const resolvedLanguage = normalizeQueueLanguage(language);
  const languageName = getLanguageName(resolvedLanguage);
  const languageInstruction =
    resolvedLanguage !== "en"
      ? `\n# LANGUAGE REQUIREMENT\nWrite the \`rationale\` values in ${languageName}. Do NOT translate \`guidelineId\` values (they must be exact matches from the provided list). Keep medical terminology (diagnoses, biomarkers, drug names) in English for accuracy.\n`
      : "";

  const prompt = `${languageInstruction}You are an oncology AI assistant. Based on the patient summary below, identify the top ${boundedLimit} most relevant NCCN clinical guidelines.

Patient Summary:
${summary}

Available NCCN Guidelines:
${guidelineNames.join(", ")}
${aliasHints ? `\nCommon legacy names and abbreviations:\n${aliasHints}` : ""}

Return ONLY a JSON array with the top ${boundedLimit} most relevant guidelines, ordered by relevance (most relevant first). The output MUST be valid JSON (no markdown, prose, comments, or trailing text) and must contain **exactly ${boundedLimit} objects** even if confidence is low. Format:
[
  {
    "guidelineId": "exact guideline name from the list above",
    "rationale": "brief 1-2 sentence explanation that cites patient facts supporting this match",
    "confidence": number between 0 and 1 (0.0 = not relevant, 1.0 = highly relevant; use up to 2 decimal places)
  }
]

Output requirements:
1. Response must be a JSON array with EXACTLY ${boundedLimit} objects. If fewer than ${boundedLimit} strong matches exist, fill the remaining slots with the best available guideline names and set confidence to <= 0.25 while explaining the uncertainty in the rationale.
2. Each \`guidelineId\` must be a case-sensitive match from the provided guideline list. Never invent or abbreviate names.
3. Do not repeat the same \`guidelineId\`. Deduplicate before responding.
4. The \`rationale\` must reference concrete details from the patient summary (diagnosis, biomarkers, stage, symptoms) rather than generic statements.
5. \`confidence\` must be a number (not a string) between 0 and 1, rounded to at most two decimal places, and monotonically non-increasing through the list.
6. Do not include any additional keys beyond \`guidelineId\`, \`rationale\`, and \`confidence\`.
7. Do NOT use tables in the rationale field.

Important:
- Use exact guideline names from the list
- The available guideline names are broad clinician guideline packages, so do not invent old stage-specific names.
- For multi-organ involvement (e.g., "adenocarcinoma of pancreas/stomach/duodenum"), identify the PRIMARY site and rank that guideline first
- Consider medical terminology and listed aliases/abbreviations when mapping patient diagnoses to current guideline names.
- Order by clinical relevance, not alphabetically`;

  try {
    const response = await client.models.generateContent({
      model: MODEL_NAME,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        maxOutputTokens: 65536,
        responseMimeType: "application/json",
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MEDIUM,
        },
      },
    });

    const raw = getResponseText(response);
    const parsed = parseGeminiJson<unknown>(raw);
    const validated = extractGuidelineRecommendations(
      parsed,
      guidelineNames,
      boundedLimit,
    );

    if (validated.length === 0) {
      logger.warn("Guideline recommendation LLM returned empty set", {
        reason: parsed ? "no_valid_recommendations" : "no_parsed_results",
        summaryLength: summary.length,
        rawResponse: raw ?? null,
      });
    }

    const fallback = buildGuidelineRecommendationFallback(
      summary,
      guidelineNames,
      boundedLimit,
      new Set(validated.map((recommendation) => recommendation.guidelineId)),
    );

    if (validated.length < boundedLimit) {
      logger.warn("Guideline recommendation fallback used", {
        modelCount: validated.length,
        fallbackCount: Math.max(0, boundedLimit - validated.length),
      });
    }

    return mergeGuidelineRecommendations(validated, fallback, boundedLimit);
  } catch (error) {
    // Log error and return fallback
    logger.error("Error generating guideline recommendations", {
      summaryLength: summary.length,
      error: error instanceof Error ? error.message : String(error),
    });

    return buildGuidelineRecommendationFallback(
      summary,
      guidelineNames,
      boundedLimit,
    );
  }
}

function serializeAnalysis(row: GuidelineAnalysisRow) {
  return {
    id: row.id,
    patientId: row.patientId,
    guidelineId: row.guidelineId,
    audience: row.audience,
    contextHash: row.contextHash,
    snapshotId: row.snapshotId,
    language: row.language,
    summary: row.summary,
    sections: safeParseJson(row.sections) ?? {},
    analysis: safeParseJson(row.analysis) ?? null,
    status: row.status,
    model: row.model,
    latencyMs: row.latencyMs,
    metadata: safeParseJson(row.metadata),
    generatedAt: toIsoString(row.generatedAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

function safeParseJson<T = unknown>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIsoString(value: Date | null) {
  if (!value) return null;
  return value.toISOString();
}

function guidelineJobJsonResponse(job: GuidelineScheduleJobResult) {
  const body: {
    jobId: string;
    queued: boolean;
    cached: boolean;
    contextHash: string | null;
    result?: unknown;
  } = {
    jobId: job.id,
    queued: job.queued,
    cached: job.cached,
    contextHash: job.contextHash,
  };
  if (job.result !== undefined) {
    body.result = job.result;
  }
  return jsonResponse(body);
}

async function handleScheduleRecommendationJob(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const {
    jobId,
    patientId,
    limit,
    language,
    languageRequest,
    languageRequestSource,
    languageStoredPreference,
    languageEffectiveSource,
  } = await parseJsonBody<{
    jobId?: string;
    patientId: string;
    limit?: number;
    language?: string;
    languageRequest?: string;
    languageRequestSource?: string;
    languageStoredPreference?: string;
    languageEffectiveSource?: string;
  }>(context.request, {
    jobId: "string?",
    patientId: "string",
    limit: "number?",
    language: "string?",
    languageRequest: "string?",
    languageRequestSource: "string?",
    languageStoredPreference: "string?",
    languageEffectiveSource: "string?",
  });
  const languageContext =
    languageRequest ||
    languageRequestSource ||
    languageStoredPreference ||
    languageEffectiveSource
      ? ({
          languageRequest: languageRequest ?? null,
          languageRequestSource: languageRequestSource ?? null,
          languageStoredPreference: languageStoredPreference ?? null,
          languageEffectiveSource: languageEffectiveSource ?? null,
        } satisfies LanguageContext)
      : undefined;
  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(400, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const requestedLimit = limit ?? DEFAULT_RECOMMENDATION_LIMIT;
  const boundedLimit = boundRecommendationLimit(requestedLimit);
  const normalizedLanguage = normalizeQueueLanguage(language);

  const suppliedJob = await resolveExistingSuppliedGuidelineJob(context, {
    jobId,
    type: "recommendation",
    patientId,
    contextHash: snapshot.inputHash,
    language: normalizedLanguage,
    limit: boundedLimit,
  });
  if (suppliedJob) {
    return guidelineJobJsonResponse(suppliedJob);
  }

  const inFlight = await loadLatestInFlightRecommendationJob(
    context,
    patientId,
    snapshot.inputHash,
    boundedLimit,
    language,
  );
  if (inFlight) {
    return jsonResponse({
      jobId: inFlight.id,
      queued: false as const,
      cached: false as const,
      contextHash: snapshot.inputHash,
    });
  }

  const existing = await loadLatestRecommendationJob(
    context,
    patientId,
    snapshot.inputHash,
    boundedLimit,
    language,
  );
  if (existing?.result) {
    return jsonResponse({
      jobId: existing.id,
      queued: false as const,
      cached: true as const,
      contextHash: snapshot.inputHash,
      result: existing.result,
    });
  }
  const job = await createGuidelineJob(context, {
    type: "recommendation",
    jobId,
    patientId,
    limit: boundedLimit,
    snapshot,
    language,
    languageContext,
  });
  return guidelineJobJsonResponse(job);
}

async function handleScheduleAnalysisJob(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const {
    jobId,
    patientId,
    guidelineId,
    force,
    language,
    audience: rawAudience,
    languageRequest,
    languageRequestSource,
    languageStoredPreference,
    languageEffectiveSource,
  } = await parseJsonBody<{
    jobId?: string;
    patientId: string;
    guidelineId: string;
    force?: boolean;
    language?: string;
    audience?: string;
    languageRequest?: string;
    languageRequestSource?: string;
    languageStoredPreference?: string;
    languageEffectiveSource?: string;
  }>(context.request, {
    jobId: "string?",
    patientId: "string",
    guidelineId: "string",
    force: "boolean?",
    language: "string?",
    audience: "string?",
    languageRequest: "string?",
    languageRequestSource: "string?",
    languageStoredPreference: "string?",
    languageEffectiveSource: "string?",
  });
  const languageContext =
    languageRequest ||
    languageRequestSource ||
    languageStoredPreference ||
    languageEffectiveSource
      ? ({
          languageRequest: languageRequest ?? null,
          languageRequestSource: languageRequestSource ?? null,
          languageStoredPreference: languageStoredPreference ?? null,
          languageEffectiveSource: languageEffectiveSource ?? null,
        } satisfies LanguageContext)
      : undefined;
  const audience = normalizeGuidelineAudience(rawAudience);
  if (!resolveGuidelineContent(guidelineId)) {
    throw new HttpError(400, "Unknown guideline identifier", {
      code: "guideline_unknown",
      expose: true,
    });
  }

  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(400, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const forceFlag = Boolean(force);
  const normalizedLanguage = normalizeQueueLanguage(language);

  const suppliedJob = await resolveExistingSuppliedGuidelineJob(context, {
    jobId,
    type: "analysis",
    patientId,
    guidelineId,
    audience,
    contextHash: snapshot.inputHash,
    language: normalizedLanguage,
    force: forceFlag,
  });
  if (suppliedJob) {
    return guidelineJobJsonResponse(suppliedJob);
  }

  if (!forceFlag) {
    const completedJob = await loadLatestCompletedAnalysisJob(context, {
      patientId,
      guidelineId,
      contextHash: snapshot.inputHash,
      language,
      audience,
    });
    if (completedJob?.result) {
      return jsonResponse({
        jobId: completedJob.id,
        queued: false as const,
        cached: true as const,
        contextHash: snapshot.inputHash,
        result: completedJob.result,
      });
    }

    const existingRun = await loadAnalysisRun(
      context,
      patientId,
      guidelineId,
      snapshot.inputHash,
      language,
      audience,
    );
    if (existingRun?.status === "completed") {
      return jsonResponse({
        jobId: existingRun.id,
        queued: false as const,
        cached: true as const,
        contextHash: snapshot.inputHash,
        result: serializeAnalysis(existingRun),
      });
    }
  }

  const inFlight = await loadLatestInFlightAnalysisJob(context, {
    patientId,
    guidelineId,
    contextHash: snapshot.inputHash,
    language,
    force: forceFlag,
    audience,
  });
  if (inFlight) {
    return jsonResponse({
      jobId: inFlight.id,
      queued: false as const,
      cached: false as const,
      contextHash: snapshot.inputHash,
    });
  }

  const job = await createGuidelineJob(context, {
    type: "analysis",
    jobId,
    patientId,
    guidelineId,
    audience,
    snapshot,
    force: forceFlag,
    language,
    languageContext,
  });
  return guidelineJobJsonResponse(job);
}
