import { GoogleGenAI } from "@google/genai";
import type { Env as WorkerEnv } from "@workers/shared/bindings";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertSingleTrialAssessmentMessage,
  assertTrialMatchingMessage,
  normalizeQueueLanguage,
  type SingleTrialAssessmentQueueMessage,
  type TrialMatchingQueueMessage,
} from "@workers/shared/queues";
import { GlobalApiRateLimiter } from "@workers/shared/rate-limit";
import { and, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { ZodError } from "zod";
import type * as schema from "~/lib/database/schema";
import {
  clinicalTrialMatches,
  patientContextSnapshots,
  trialMatchingJobs,
} from "~/lib/database/schema";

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
          try {
            const db = getWorkerDb(context.env);
            await finalizeJobPayment(db, jobId, "trial_matcher", false);
            await db
              .update(trialMatchingJobs)
              .set({
                status: "failed",
                lastError: failure.message.substring(0, 500),
                updatedAt: new Date(),
              })
              .where(eq(trialMatchingJobs.id, jobId));
          } catch (finalizationError) {
            context.logger.error("Failed to finalize trial matcher payment", {
              jobId,
              error:
                finalizationError instanceof Error
                  ? finalizationError.message
                  : String(finalizationError),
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

  const client = createGeminiClient(context.env);
  const cache = await (async () => {
    try {
      return await EncryptedLlmCache.fromEnv(context.env);
    } catch (error) {
      context.logger.warn("LLM cache unavailable, proceeding without cache", {
        error: error instanceof Error ? error.message : String(error),
      });
      return undefined;
    }
  })();
  const globalRateLimiter = new GlobalApiRateLimiter(
    context.env.DB,
    logger.child({ scope: "ctgov-rate-limit" }),
    {
      bucketKey: "trial-matcher:ctgov",
      minIntervalMs: 1000,
      maxSleepChunkMs: 300,
    },
  );
  const engine = new TrialMatcherEngine(
    client.google,
    db,
    logger,
    globalRateLimiter,
    cache,
  );

  const focusedSummary = applyTherapyFocus(snapshot.summary);
  const language = normalizeQueueLanguage(message.language);
  const searchOverrides =
    message.metadata && "searchOverrides" in message.metadata
      ? (message.metadata.searchOverrides as Record<string, unknown>)
      : undefined;
  const strictLocation =
    typeof message.metadata?.strictLocation === "boolean"
      ? message.metadata.strictLocation
      : false;
  const matchCount = await engine.matchTrials({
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
              ? searchOverrides.therapyFocus
              : undefined,
        }
      : undefined,
    strictLocation,
    assessmentLimit: message.assessmentLimit,
  });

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
