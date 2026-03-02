import { createAlertDispatcher } from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { resolveGuidelineContent } from "@workers/shared/guideline-content";
import { jsonResponse } from "@workers/shared/http";
import { shouldApplyLanguageGuardrail } from "@workers/shared/language-guardrail";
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
  type SecondOpinionQueueMessage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { Router } from "@workers/shared/router";
import { and, eq, inArray } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  guidelineJobs,
  integrationDeadLetters,
  secondOpinionReports,
} from "~/lib/database/schema";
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
  SECOND_OPINION_QUESTIONS,
  SECOND_OPINION_QUEUE_NAME,
  type SecondOpinionRouteContext,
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

  const existing = await loadSecondOpinion(
    context,
    patientId,
    guidelineId,
    snapshot.inputHash,
    questionHash,
    resolvedLanguage,
  );
  if (existing?.status === "completed" && !force) {
    return jsonResponse({
      cached: true as const,
      report: serializeSecondOpinion(existing),
    });
  }

  const analysis = await findAnalysisRun(context, {
    patientId,
    guidelineId,
    contextHash: snapshot.inputHash,
    language: resolvedLanguage,
  });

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

  return jsonResponse({
    cached: true as const,
    report: serializeSecondOpinion(record),
  });
}

async function handleScheduleSecondOpinionJob(
  context: SecondOpinionRouteContext,
) {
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
  const customQuestions = normaliseQuestionInput(questions);
  const questionSet = buildQuestionSet(customQuestions);
  const questionHash = await deriveQuestionHash(questionSet, resolvedLanguage);

  const job = await createSecondOpinionJobImpl(context, {
    patientId,
    guidelineId,
    contextHash,
    questions: customQuestions,
    questionHash,
    force,
    language: resolvedLanguage,
  });

  if (job.cached) {
    return jsonResponse({
      jobId: null,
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
  batch: MessageBatch<SecondOpinionQueueMessage>,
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

  for (const message of batch.messages) {
    let payload: SecondOpinionQueueMessage;
    try {
      const parsed = assertSecondOpinionMessage(message.body);
      payload = {
        ...parsed,
        language: normaliseSecondOpinionLanguage(parsed.language),
      };
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      logger.error("Invalid second opinion queue payload", {
        messageId: message.id,
        error: failure.message,
      });
      message.ack();
      continue;
    }

    const routeContext = Object.freeze({
      ...baseContext,
      request: new Request(
        `https://queue.internal/second-opinion/${payload.jobId}`,
      ),
      params: {},
    }) as SecondOpinionRouteContext;

    const jobLogger = logger.child({
      jobId: payload.jobId,
      messageId: message.id,
      attempts: message.attempts,
      traceId: payload.traceId,
    });

    const startedAt = Date.now();

    try {
      const completedJob = await processSecondOpinionJob(
        routeContext,
        payload,
        jobLogger,
        metrics,
        message.attempts,
      );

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

      if (
        !retryPlan.retry &&
        job.guidelineId &&
        job.contextHash &&
        job.questionHash
      ) {
        await markSecondOpinionReportFailure(routeContext, {
          patientId: job.patientId,
          guidelineId: job.guidelineId,
          contextHash: job.contextHash,
          questionHash: job.questionHash,
          language: job.language,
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
        await message.ack();
        await recordSecondOpinionDeadLetter(
          routeContext,
          job,
          payload,
          failure,
        );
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
  const db = getWorkerDb(context.env);
  const sweep = await sweepStaleSecondOpinionJobs(db, {
    nowMs: event.scheduledTime,
  });

  if (sweep.sweptJobs > 0 || sweep.reportsMarkedFailed > 0) {
    logger.warn("Marked stale second-opinion jobs as failed", {
      reason: STALE_SECOND_OPINION_ERROR,
      sweptJobs: sweep.sweptJobs,
      reportsMarkedFailed: sweep.reportsMarkedFailed,
      maxJobLatencyMs: MAX_JOB_LATENCY_MS,
    });
    return;
  }

  logger.info("Second-opinion stale-job sweep completed", {
    sweptJobs: 0,
    reportsMarkedFailed: 0,
    maxJobLatencyMs: MAX_JOB_LATENCY_MS,
  });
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

async function markSecondOpinionReportFailure(
  context: SecondOpinionRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    questionHash: string;
    language: string;
  },
): Promise<void> {
  const db = getWorkerDb(context.env);
  const now = new Date();
  await db
    .update(secondOpinionReports)
    .set({ status: "failed", updatedAt: now })
    .where(
      and(
        eq(secondOpinionReports.patientId, input.patientId),
        eq(secondOpinionReports.guidelineId, input.guidelineId),
        eq(secondOpinionReports.contextHash, input.contextHash),
        eq(secondOpinionReports.questionHash, input.questionHash),
        eq(secondOpinionReports.language, input.language),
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
    patientId: job.patientId,
    guidelineId,
    contextHash,
    language: jobLanguage,
  });

  await updateSecondOpinionStage(context, {
    patientId: job.patientId,
    guidelineId,
    contextHash,
    questionHash,
    currentStage: "loading_analysis",
    language: jobLanguage,
  });

  const questionSet = buildQuestionSet(payload.questions ?? []);

  // Stage: Generating opinion
  await updateSecondOpinionStage(context, {
    patientId: job.patientId,
    guidelineId,
    contextHash,
    questionHash,
    currentStage: "generating_opinion",
    language: jobLanguage,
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
  );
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
      { strictLanguage: true },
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
    }
  }

  const latencyMs = Date.now() - startedAt;

  // Stage: Completed
  return upsertSecondOpinion(
    context,
    {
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
    },
    logger,
  );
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
  const attempts = (job.attempts ?? 0) + 1;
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
    await finalizeJobPayment(db, job.id, "second_opinion", false);
  }
}

async function recordSecondOpinionDeadLetter(
  context: SecondOpinionRouteContext,
  job: SecondOpinionJobRow,
  payload: SecondOpinionQueueMessage,
  error: Error,
) {
  const db = getWorkerDb(context.env);
  const now = new Date();
  await db.insert(integrationDeadLetters).values({
    id: crypto.randomUUID(),
    queueName: SECOND_OPINION_QUEUE_NAME,
    payload: JSON.stringify({ jobId: job.id, payload }),
    lastError: error.message,
    attempts: job.attempts,
    status: "pending",
    createdAt: now,
    updatedAt: now,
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
    batch: MessageBatch<SecondOpinionQueueMessage>,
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
