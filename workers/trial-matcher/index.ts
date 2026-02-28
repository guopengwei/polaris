import { GoogleGenAI } from "@google/genai";
import type { Env as WorkerEnv } from "@workers/shared/bindings";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import type { WorkerLogger } from "@workers/shared/logger";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertSingleTrialAssessmentMessage,
  assertTrialMatchingMessage,
  createTrialMatchingContinuationMessage,
  enqueueTrialMatchingMessage,
  extractContinuation,
  normalizeQueueLanguage,
  type SingleTrialAssessmentQueueMessage,
  type TrialMatchingQueueMessage,
} from "@workers/shared/queues";
import { GlobalApiRateLimiter } from "@workers/shared/rate-limit";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq, inArray } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { ZodError } from "zod";
import type * as schema from "~/lib/database/schema";
import {
  clinicalTrialMatches,
  patientContextSnapshots,
  trialMatchingJobs,
} from "~/lib/database/schema";

import { deleteCheckpoint, loadCheckpoint, saveCheckpoint } from "./checkpoint";
import { TrialMatcherEngine } from "./engine";

export type TrialMatcherWorkerEnv = WorkerEnv & {
  GEMINI_API_KEY?: string;
};

const TRIAL_MATCHING_QUEUE_NAME = "TRIAL_MATCHING_QUEUE";
const MAX_QUEUE_ATTEMPTS = 5;
const RETRY_DELAY_SECONDS = 120;

const THERAPY_FOCUS_NOTE =
  "Trial matcher scope:\n" +
  "- Include only INTERVENTIONAL trials with primary purpose TREATMENT.\n" +
  "- Exclude observational studies, registries, and natural history studies.\n" +
  "- Exclude diagnostic/screening/prevention studies.\n" +
  "- Focus on targeted therapy, immunotherapy, or cell therapy.\n" +
  "- Ignore other modalities unless combined with these therapies.\n" +
  "- Prefer trials matching the patient's cancer type.\n" +
  "- Treat basket 'solid tumor' trials as relevant only when a matching " +
  "biomarker/target is present.";

function computeRetryDelaySeconds(attempts: number): number {
  const exponent = Math.max(attempts - 1, 0);
  const baseDelay = RETRY_DELAY_SECONDS * 2 ** exponent;
  const capped = Math.min(baseDelay, 15 * 60);
  // Add small jitter to avoid synchronized retry spikes.
  const jittered = Math.round(capped * (0.9 + Math.random() * 0.2));
  return Math.max(1, jittered);
}

function parseStatusCodeFromError(message: string): number | null {
  const match = message.match(/(?:^|[\s(=:])([1-5]\d{2})(?=$|[\s),.:;\]])/);
  const codeSegment = match?.[1];
  if (!codeSegment) return null;
  const code = Number.parseInt(codeSegment, 10);
  return Number.isNaN(code) ? null : code;
}

function isTerminalTrialMatcherError(error: Error): boolean {
  if (error instanceof ZodError) {
    return true;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes("trial matching job not found") ||
    message.includes("no patient context snapshot available") ||
    message.includes("gemini_api_key is not configured") ||
    message.includes("binding is not configured")
  );
}

function isRetryableTrialMatcherError(error: Error): boolean {
  if (isTerminalTrialMatcherError(error)) {
    return false;
  }

  const isRetryableStatusCode = (code: number) =>
    code >= 500 || code === 429 || code === 408 || code === 499;

  if (error instanceof TypeError) {
    return true;
  }

  const statusCode = parseStatusCodeFromError(error.message);
  if (typeof statusCode === "number") {
    return isRetryableStatusCode(statusCode);
  }

  const message = error.message.toLowerCase();
  if (
    message.includes("timeout") ||
    message.includes("timed out") ||
    message.includes("network") ||
    message.includes("connection") ||
    message.includes("fetch failed") ||
    message.includes("temporarily unavailable")
  ) {
    return true;
  }

  // Unknown failures are treated as retryable to avoid dropping jobs that may
  // recover on the next attempt.
  return true;
}

export default {
  async fetch(
    request: Request,
    env: TrialMatcherWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "trial-matcher-worker",
      request,
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "trial-matcher",
      logger: context.logger,
    });

    const startedAt = context.now();
    const path = new URL(request.url).pathname;
    try {
      const response =
        path === "/health"
          ? new Response(
              JSON.stringify({ status: "ok", service: "trial-matcher" }),
              { headers: { "content-type": "application/json" } },
            )
          : new Response("Not found", { status: 404 });

      metrics.httpRequest({
        method: request.method,
        path,
        status: response.status,
        durationMs: context.now() - startedAt,
        traceId: context.traceId,
        requestId: context.requestId,
      });
      return response;
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      metrics.httpRequest({
        method: request.method,
        path,
        status: 500,
        durationMs: context.now() - startedAt,
        traceId: context.traceId,
        requestId: context.requestId,
        error: failure.message,
      });
      context.logger.error("Trial matcher fetch failed", {
        path,
        error: failure.message,
      });
      return new Response("Internal error", { status: 500 });
    }
  },

  async queue(
    batch: MessageBatch<
      TrialMatchingQueueMessage | SingleTrialAssessmentQueueMessage
    >,
    env: TrialMatcherWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "trial-matcher-worker",
      new Request("https://queue.internal"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "trial-matcher",
      logger: context.logger.child({ channel: "queue" }),
    });

    for (const msg of batch.messages) {
      const startedAt = Date.now();
      // Detect message type by presence of trialId field
      const body = msg.body as Record<string, unknown>;
      const isSingleTrialAssessment =
        "trialId" in body && typeof body.trialId === "string";
      let traceId: string | undefined =
        typeof body.traceId === "string" ? body.traceId : undefined;
      const jobType = isSingleTrialAssessment
        ? "single-trial-assessment"
        : "trial-matching";

      try {
        if (isSingleTrialAssessment) {
          const payload = assertSingleTrialAssessmentMessage(msg.body);
          traceId = payload.traceId;
          await processSingleTrialAssessment(context, payload);
        } else {
          const payload = assertTrialMatchingMessage(msg.body);
          traceId = payload.traceId;
          await processTrialMatchingJob(context, payload);
        }
        msg.ack();
        metrics.queueJob({
          queue: TRIAL_MATCHING_QUEUE_NAME,
          jobType,
          status: "succeeded",
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId,
          requestId: context.requestId,
        });
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        const retryable = isRetryableTrialMatcherError(failure);
        const shouldRetry = retryable && msg.attempts < MAX_QUEUE_ATTEMPTS;
        const status = shouldRetry ? "processing" : "failed";
        const jobId = typeof body.jobId === "string" ? body.jobId : null;

        context.logger.error("Trial matching job failed", {
          jobId: body.jobId,
          patientId: body.patientId,
          error: failure.message,
          retryable,
          attempts: msg.attempts,
        });
        metrics.queueJob({
          queue: TRIAL_MATCHING_QUEUE_NAME,
          jobType,
          status,
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId,
          requestId: context.requestId,
          error: failure.message,
        });

        if (shouldRetry) {
          const delaySeconds = computeRetryDelaySeconds(msg.attempts);
          msg.retry({ delaySeconds });
          context.logger.warn("Retrying trial matcher job", {
            jobId,
            patientId: body.patientId,
            attempts: msg.attempts,
            delaySeconds,
            error: failure.message,
          });
          continue;
        }

        if (jobId) {
          const db = getWorkerDb(context.env);
          // Mark job as failed first — this is the critical write that
          // prevents the job from being stuck in "processing" forever.
          try {
            await db
              .update(trialMatchingJobs)
              .set({
                status: "failed",
                lastError: failure.message.substring(0, 500),
                completedAt: new Date(),
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(trialMatchingJobs.id, jobId),
                  inArray(trialMatchingJobs.status, [
                    "pending",
                    "queued",
                    "processing",
                  ]),
                ),
              );
          } catch (statusError) {
            context.logger.error("Failed to mark trial matcher job as failed", {
              jobId,
              error:
                statusError instanceof Error
                  ? statusError.message
                  : String(statusError),
            });
          }
          // Refund credits separately — non-critical, best-effort.
          try {
            await finalizeJobPayment(db, jobId, "trial_matcher", false);
          } catch (paymentError) {
            context.logger.error("Failed to finalize trial matcher payment", {
              jobId,
              error:
                paymentError instanceof Error
                  ? paymentError.message
                  : String(paymentError),
            });
          }
        }

        msg.ack();
        context.logger.error(
          "Trial matcher job failed permanently; message acknowledged",
          {
            jobId,
            patientId: body.patientId,
            attempts: msg.attempts,
            retryable,
            error: failure.message,
          },
        );
      }
    }
  },
};

async function processTrialMatchingJob(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: TrialMatchingQueueMessage,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    patientId: message.patientId,
  });

  const [job] = await db
    .select()
    .from(trialMatchingJobs)
    .where(eq(trialMatchingJobs.id, message.jobId))
    .limit(1);

  if (!job) {
    throw new Error("Trial matching job not found");
  }

  if (job.status === "failed" || job.status === "completed") {
    logger.warn("Skipping trial matching job already in terminal state", {
      currentStatus: job.status,
    });
    return;
  }

  const continuation = extractContinuation(message);
  const queue = context.env.TRIAL_MATCHING_QUEUE;

  // If no queue binding or no phase metadata, fall back to legacy single-phase
  if (!queue || !continuation) {
    await processTrialMatchingLegacy(context, message);
    return;
  }

  const phase = continuation.phase;
  logger.info("Processing trial matching phase", { phase });

  if (phase === "search") {
    await processSearchPhase(context, message, queue);
  } else if (phase === "assess") {
    await processAssessPhase(context, message, continuation, queue);
  } else if (phase === "finalize") {
    await processFinalizePhase(context, message);
  } else {
    // Unknown phase — fall back to legacy
    await processTrialMatchingLegacy(context, message);
  }
}

function buildMatchTrialsInput(
  message: TrialMatchingQueueMessage,
  focusedSummary: string,
  language: string,
) {
  const searchOverrides =
    message.metadata && "searchOverrides" in message.metadata
      ? (message.metadata.searchOverrides as Record<string, unknown>)
      : undefined;
  const strictLocation =
    typeof message.metadata?.strictLocation === "boolean"
      ? message.metadata.strictLocation
      : false;

  return {
    patientId: message.patientId,
    contextSummary: focusedSummary,
    contextHash: message.contextHash,
    language,
    searchOverrides: searchOverrides
      ? {
          condition:
            typeof searchOverrides.condition === "string"
              ? searchOverrides.condition
              : undefined,
          biomarkers: Array.isArray(searchOverrides.biomarkers)
            ? searchOverrides.biomarkers
                .map((entry) => (typeof entry === "string" ? entry : ""))
                .filter(Boolean)
            : undefined,
          mutationKeywords: Array.isArray(searchOverrides.mutationKeywords)
            ? searchOverrides.mutationKeywords
                .map((entry) => (typeof entry === "string" ? entry : ""))
                .filter(Boolean)
            : undefined,
          keywords: Array.isArray(searchOverrides.keywords)
            ? searchOverrides.keywords
                .map((entry) => (typeof entry === "string" ? entry : ""))
                .filter(Boolean)
            : undefined,
          negativeKeywords: Array.isArray(searchOverrides.negativeKeywords)
            ? searchOverrides.negativeKeywords
                .map((entry) => (typeof entry === "string" ? entry : ""))
                .filter(Boolean)
            : undefined,
          cancerSubtype:
            typeof searchOverrides.cancerSubtype === "string"
              ? searchOverrides.cancerSubtype
              : undefined,
          treatmentStatus:
            typeof searchOverrides.treatmentStatus === "string"
              ? searchOverrides.treatmentStatus
              : undefined,
          location:
            typeof searchOverrides.location === "string"
              ? searchOverrides.location
              : undefined,
          therapyFocus:
            searchOverrides.therapyFocus === "targeted" ||
            searchOverrides.therapyFocus === "immunotherapy" ||
            searchOverrides.therapyFocus === "cell" ||
            searchOverrides.therapyFocus === "any"
              ? (searchOverrides.therapyFocus as
                  | "targeted"
                  | "immunotherapy"
                  | "cell"
                  | "any")
              : undefined,
        }
      : undefined,
    strictLocation,
    assessmentLimit: message.assessmentLimit,
  };
}

function createEngine(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  db: ReturnType<typeof getWorkerDb>,
  logger: WorkerLogger,
  cache?: EncryptedLlmCache,
) {
  const client = createGeminiClient(context.env);
  const globalRateLimiter = new GlobalApiRateLimiter(
    context.env.DB,
    logger.child({ scope: "ctgov-rate-limit" }),
    {
      bucketKey: "trial-matcher:ctgov",
      minIntervalMs: 1000,
      maxSleepChunkMs: 300,
    },
  );
  return new TrialMatcherEngine(
    client.google,
    db,
    logger,
    globalRateLimiter,
    cache,
  );
}

async function resolveCache(context: WorkerContext<TrialMatcherWorkerEnv>) {
  try {
    return await EncryptedLlmCache.fromEnv(context.env);
  } catch (error) {
    context.logger.warn("LLM cache unavailable, proceeding without cache", {
      error: error instanceof Error ? error.message : String(error),
    });
    return undefined;
  }
}

async function processSearchPhase(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: TrialMatchingQueueMessage,
  queue: Queue,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    patientId: message.patientId,
  });

  const snapshot = await loadSnapshot(db, message);
  if (!snapshot || !snapshot.summary) {
    throw new Error("No patient context snapshot available for trial matching");
  }

  const startedAt = new Date();
  await db
    .update(trialMatchingJobs)
    .set({
      status: "processing",
      startedAt,
      updatedAt: startedAt,
      lastError: null,
      matchCount: 0,
    })
    .where(eq(trialMatchingJobs.id, message.jobId));

  const cache = await resolveCache(context);
  const engine = createEngine(context, db, logger, cache);

  const focusedSummary = applyTherapyFocus(snapshot.summary);
  const language = normalizeQueueLanguage(message.language);
  const input = buildMatchTrialsInput(message, focusedSummary, language);

  const result = await engine.runSearchPhase(input);

  if (result.trials.length === 0 || result.assessmentBatches.length === 0) {
    // No trials or nothing to assess — complete immediately
    const completedAt = new Date();
    await db
      .update(trialMatchingJobs)
      .set({
        status: "completed",
        matchCount: result.provisionalCount,
        completedAt,
        updatedAt: completedAt,
      })
      .where(eq(trialMatchingJobs.id, message.jobId));
    await finalizeJobPayment(db, message.jobId, "trial_matcher", true);

    await enqueueReportPdfJob({
      queue: context.bindings.queues.pdf,
      logger,
      reportType: "trial-search",
      reportId: message.jobId,
      patientId: message.patientId,
      language,
      traceId: message.traceId,
      metadata: {
        contextHash: message.contextHash,
        matchCount: result.provisionalCount,
      },
    });

    return;
  }

  // Save checkpoint to KV
  const kv = context.env.APP_KV;
  const kvKey = `trial-checkpoint:${message.jobId}`;
  await saveCheckpoint(kv, message.jobId, {
    searchTerms: result.searchTerms,
    trials: result.trials,
    pendingAssessments: result.pendingAssessments,
    assessmentBatches: result.assessmentBatches,
    assessedResults: {},
    currentBatchIndex: 0,
    contextSummary: focusedSummary,
    contextHash: message.contextHash,
    language,
    patientId: message.patientId,
    searchOverrides: message.metadata?.searchOverrides as
      | Record<string, unknown>
      | undefined,
    strictLocation:
      typeof message.metadata?.strictLocation === "boolean"
        ? message.metadata.strictLocation
        : undefined,
    assessmentLimit: message.assessmentLimit,
    preAssessmentReasons: result.preAssessmentReasons,
  });

  // Enqueue first assess batch
  const continuation = createTrialMatchingContinuationMessage(message, {
    phase: "assess",
    kvCheckpointKey: kvKey,
    assessBatchIndex: 0,
    totalBatches: result.assessmentBatches.length,
  });
  await enqueueTrialMatchingMessage(queue, continuation);

  logger.info("Search phase complete, enqueued assess:0", {
    trials: result.trials.length,
    batches: result.assessmentBatches.length,
    provisional: result.provisionalCount,
  });
}

async function processAssessPhase(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: TrialMatchingQueueMessage,
  cont: { assessBatchIndex?: number; totalBatches?: number },
  queue: Queue,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    patientId: message.patientId,
  });

  const kv = context.env.APP_KV;
  const checkpoint = await loadCheckpoint(kv, message.jobId);
  if (!checkpoint) {
    throw new Error(
      "Checkpoint not found in KV — may have expired. Marking job failed.",
    );
  }

  const batchIndex = cont.assessBatchIndex ?? checkpoint.currentBatchIndex;
  const batch = checkpoint.assessmentBatches[batchIndex];
  if (!batch || batch.length === 0) {
    logger.warn("Empty assessment batch, skipping to next", { batchIndex });
  } else {
    const cache = await resolveCache(context);
    const engine = createEngine(context, db, logger, cache);

    const batchResults = await engine.runAssessBatch(
      batch,
      checkpoint.contextSummary,
      checkpoint.searchTerms,
      checkpoint.language,
    );

    // Merge results into checkpoint
    for (const [key, value] of Object.entries(batchResults)) {
      checkpoint.assessedResults[key] = value;
    }
  }

  checkpoint.currentBatchIndex = batchIndex + 1;
  await saveCheckpoint(kv, message.jobId, checkpoint);

  // Update matchCount with assessed-so-far count
  const assessedCount = Object.keys(checkpoint.assessedResults).length;
  await db
    .update(trialMatchingJobs)
    .set({
      matchCount: assessedCount,
      updatedAt: new Date(),
    })
    .where(eq(trialMatchingJobs.id, message.jobId));

  const totalBatches = checkpoint.assessmentBatches.length;
  if (checkpoint.currentBatchIndex < totalBatches) {
    // More batches to process
    const next = createTrialMatchingContinuationMessage(message, {
      phase: "assess",
      kvCheckpointKey: `trial-checkpoint:${message.jobId}`,
      assessBatchIndex: checkpoint.currentBatchIndex,
      totalBatches,
    });
    await enqueueTrialMatchingMessage(queue, next);
    logger.info("Assess batch complete, enqueued next", {
      completedBatch: batchIndex,
      nextBatch: checkpoint.currentBatchIndex,
      totalBatches,
      assessedSoFar: assessedCount,
    });
  } else {
    // All batches done — enqueue finalize
    const finalize = createTrialMatchingContinuationMessage(message, {
      phase: "finalize",
      kvCheckpointKey: `trial-checkpoint:${message.jobId}`,
    });
    await enqueueTrialMatchingMessage(queue, finalize);
    logger.info("All assess batches complete, enqueued finalize", {
      totalBatches,
      totalAssessed: assessedCount,
    });
  }
}

async function processFinalizePhase(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: TrialMatchingQueueMessage,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    patientId: message.patientId,
  });

  const kv = context.env.APP_KV;
  const checkpoint = await loadCheckpoint(kv, message.jobId);
  if (!checkpoint) {
    throw new Error(
      "Checkpoint not found in KV — may have expired. Marking job failed.",
    );
  }

  const cache = await resolveCache(context);
  const engine = createEngine(context, db, logger, cache);

  const input = buildMatchTrialsInput(
    message,
    checkpoint.contextSummary,
    checkpoint.language,
  );

  const matchCount = await engine.runFinalizePhase(
    input,
    checkpoint.trials,
    checkpoint.assessedResults,
    checkpoint.pendingAssessments,
    checkpoint.preAssessmentReasons,
  );

  const completedAt = new Date();
  await db
    .update(trialMatchingJobs)
    .set({
      status: "completed",
      matchCount,
      completedAt,
      updatedAt: completedAt,
    })
    .where(eq(trialMatchingJobs.id, message.jobId));

  await finalizeJobPayment(db, message.jobId, "trial_matcher", true);

  await enqueueReportPdfJob({
    queue: context.bindings.queues.pdf,
    logger,
    reportType: "trial-search",
    reportId: message.jobId,
    patientId: message.patientId,
    language: checkpoint.language,
    traceId: message.traceId,
    metadata: {
      contextHash: message.contextHash,
      matchCount,
    },
  });

  await deleteCheckpoint(kv, message.jobId);

  logger.info("Finalize phase complete", { matchCount });
}

/**
 * Legacy single-phase processing — used when no queue producer binding
 * is available or when the message has no phase metadata.
 */
async function processTrialMatchingLegacy(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: TrialMatchingQueueMessage,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    patientId: message.patientId,
  });

  const snapshot = await loadSnapshot(db, message);
  if (!snapshot || !snapshot.summary) {
    throw new Error("No patient context snapshot available for trial matching");
  }

  const startedAt = new Date();
  await db
    .update(trialMatchingJobs)
    .set({
      status: "processing",
      startedAt,
      updatedAt: startedAt,
      lastError: null,
      matchCount: 0,
    })
    .where(eq(trialMatchingJobs.id, message.jobId));

  const cache = await resolveCache(context);
  const engine = createEngine(context, db, logger, cache);

  const focusedSummary = applyTherapyFocus(snapshot.summary);
  const language = normalizeQueueLanguage(message.language);
  const input = buildMatchTrialsInput(message, focusedSummary, language);
  const matchCount = await engine.matchTrials(input);

  const completedAt = new Date();
  await db
    .update(trialMatchingJobs)
    .set({
      status: "completed",
      matchCount,
      completedAt,
      updatedAt: completedAt,
    })
    .where(eq(trialMatchingJobs.id, message.jobId));

  // Finalize payment - confirm credit usage on success
  await finalizeJobPayment(db, message.jobId, "trial_matcher", true);

  await enqueueReportPdfJob({
    queue: context.bindings.queues.pdf,
    logger,
    reportType: "trial-search",
    reportId: message.jobId,
    patientId: message.patientId,
    language,
    traceId: message.traceId,
    metadata: {
      contextHash: message.contextHash,
      matchCount,
    },
  });
}

async function processSingleTrialAssessment(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: SingleTrialAssessmentQueueMessage,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    trialId: message.trialId,
    nctId: message.nctId,
    patientId: message.patientId,
  });

  logger.info("Processing single trial assessment");

  // Load patient context snapshot
  const snapshot = await loadSnapshotForSingleAssessment(db, message);
  if (!snapshot || !snapshot.summary) {
    throw new Error(
      "No patient context snapshot available for trial assessment",
    );
  }

  // Create engine
  const client = createGeminiClient(context.env);
  const engine = new TrialMatcherEngine(client.google, db, logger);

  // Run assessment
  const focusedSummary = applyTherapyFocus(snapshot.summary);
  const language = normalizeQueueLanguage(message.language);
  const result = await engine.assessSingleTrial({
    trialId: message.trialId,
    nctId: message.nctId,
    contextSummary: focusedSummary,
    contextHash: message.contextHash,
    language,
  });

  // Update the trial match record
  await db
    .update(clinicalTrialMatches)
    .set({
      decision: result.decision,
      rationale: result.rationale,
      matchedCriteria: JSON.stringify(result.matchedCriteria),
      missingInformation: JSON.stringify(result.missingInformation),
      rankingScore: result.rankingScore,
      matchedAt: new Date(),
    })
    .where(
      and(
        eq(clinicalTrialMatches.id, message.trialId),
        eq(clinicalTrialMatches.patientId, message.patientId),
      ),
    );

  await finalizeJobPayment(db, message.jobId, "trial_matcher", true);

  logger.info("Single trial assessment completed", {
    decision: result.decision,
    rankingScore: result.rankingScore,
  });
}

async function loadSnapshotForSingleAssessment(
  db: DrizzleD1Database<typeof schema>,
  message: SingleTrialAssessmentQueueMessage,
) {
  const snapshotFromId = message.snapshotId
    ? await loadSnapshotById(db, message.patientId, message.snapshotId)
    : null;
  if (snapshotFromId) {
    return snapshotFromId;
  }

  return loadSnapshotByHash(db, message.patientId, message.contextHash);
}

async function loadSnapshot(
  db: DrizzleD1Database<typeof schema>,
  message: TrialMatchingQueueMessage,
) {
  const snapshotFromId = message.snapshotId
    ? await loadSnapshotById(db, message.patientId, message.snapshotId)
    : null;
  if (snapshotFromId) {
    return snapshotFromId;
  }

  return loadSnapshotByHash(db, message.patientId, message.contextHash);
}

async function loadSnapshotById(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
  snapshotId: string,
) {
  const [snapshot] = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.id, snapshotId),
        eq(patientContextSnapshots.patientId, patientId),
      ),
    )
    .limit(1);
  return snapshot ?? null;
}

async function loadSnapshotByHash(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
  contextHash: string,
) {
  const [snapshot] = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, contextHash),
      ),
    )
    .limit(1);
  return snapshot ?? null;
}

function applyTherapyFocus(summary: string): string {
  if (summary.includes(THERAPY_FOCUS_NOTE)) {
    return summary;
  }
  const trimmed = summary.trim();
  if (!trimmed) return THERAPY_FOCUS_NOTE;
  return `${trimmed}\n\n${THERAPY_FOCUS_NOTE}`;
}

function createGeminiClient(env: TrialMatcherWorkerEnv): {
  google: GoogleGenAI;
} {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured for trial matcher");
  }
  const google = new GoogleGenAI({ apiKey });
  return { google };
}
