import { GoogleGenAI } from "@google/genai";
import { recordExecutionAnalysisLineage } from "@workers/shared/analysis-lineage";
import type { Env as WorkerEnv } from "@workers/shared/bindings";
import { loadGuidelineContextSeed } from "@workers/shared/clinical-context-reuse";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { consumesClaimAttempt } from "@workers/shared/llm-jobs/attempt-policy";
import { consumeLlmJobDelivery } from "@workers/shared/llm-jobs/delivery";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { executionFence } from "@workers/shared/llm-jobs/execution-fence";
import { isLlmJobRuntimeV2TrialMatcherEnabled } from "@workers/shared/llm-jobs/flags";
import { createTrialMatcherOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import {
  renewLlmJobLease,
  rescheduleLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  loadSnapshotByHashFromDb,
  loadSnapshotByIdFromDb,
} from "@workers/shared/patient-snapshot";
import { finalizeJobPayment } from "@workers/shared/payment";
import { recordProviderFailure } from "@workers/shared/provider-diagnostics";
import {
  assertLlmJobQueueMessage,
  assertSingleTrialAssessmentMessage,
  assertTrialMatchingMessage,
  createLlmJobQueueMessage,
  createSingleTrialAssessmentQueueMessage,
  createTrialMatchingContinuationMessage,
  createTrialMatchingQueueMessage,
  enqueueTrialMatchingMessage,
  extractContinuation,
  type LlmJobQueueMessage,
  normalizeQueueLanguage,
  type SingleTrialAssessmentQueueMessage,
  type TrialMatchingQueueMessage,
} from "@workers/shared/queues";
import { GlobalApiRateLimiter } from "@workers/shared/rate-limit";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { getGovernedRetryDelaySeconds } from "@workers/shared/retry-policy";
import { withStagingMaintenance } from "@workers/shared/staging-maintenance";
import {
  loadTrialPublicationRows,
  loadTrialReassessmentSource,
} from "@workers/shared/trial-publication";
import { and, eq, exists, inArray, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { ZodError } from "zod/v3";
import { buildAnalysisReportManifestV2 } from "~/lib/analysis-report/normalization";
import type * as schema from "~/lib/database/schema";
import {
  clinicalTrialMatches,
  llmJobs,
  trialCandidateAssessments,
  trialMatchingJobs,
} from "~/lib/database/schema";
import type { Logger } from "~/lib/observability/logger";
import {
  completePersistedAnalysisReportUpgradeByJob,
  releaseFailedAnalysisReportUpgradeJob,
} from "~/lib/services/analysis-report-upgrade.server";
import { publishCurrentAssessmentAfterTrialMatching } from "~/lib/services/trial-candidate-assessment-auto-publication.server";
import { generateCurrentTrialCandidateAssessmentForPatient } from "~/lib/services/trial-candidate-assessment-request.server";
import { trialSearchCondition } from "~/lib/services/trial-matching/condition";
import {
  assessEligibilityBatch,
  createTrialCandidateAssessmentStore,
  finalizeEligibilityAssessment,
  planEligibilityAssessmentBatches,
  resolveTrialCandidateAssessmentStagingVersion,
  TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT,
} from "~/lib/trial-candidate-assessment";
import { releasedAssessmentFilter } from "~/lib/trial-candidate-assessment/persistence.server";
import { serializeTrialRanking } from "~/lib/trial-ranking-evidence";
import { TrialAssessmentBatcher } from "./assessment-batching";
import { processAssessmentPhase } from "./assessment-phase";
import { createWorkerTrialMatchCheckpointStore as createCheckpointStore } from "./checkpoint";
import { TRIAL_GUIDELINE_SEED_MAX_CHARS } from "./constants";
import { consumeCurrentTrialCandidateAssessment } from "./current-assessment-consumer";
import { ParallelTrialAssessmentStore } from "./parallel-assessment";
import { recordTrialPerformance } from "./performance";
import { TrialRankingPublication } from "./ranking-publication";
import { TrialMatchPhaseRunner } from "./runner";

export type TrialMatcherWorkerEnv = WorkerEnv & {
  ANALYSIS_REPORT_V2_TRIAL_MATCHER?: string;
  GEMINI_API_KEY?: string;
  LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string;
  TRIAL_ASSESSMENT_PARALLELISM?: string;
};

const TRIAL_MATCHING_QUEUE_NAME = "TRIAL_MATCHING_QUEUE";
const AUTOMATIC_ELIGIBILITY_ABSTENTION_RATIONALE =
  "The automatic assessment abstained; clinician review is required.";
const MAX_QUEUE_ATTEMPTS = 3;
const TRIAL_MATCHER_RUNTIME_V2_LEASE_MS = 15 * 60_000;
const SINGLE_TRIAL_ASSESSMENT_JOB_TYPE = "single-trial-assessment";

type CanonicalGuard = {
  jobId: string;
  attempt: number;
  maxAttempts: number;
  traceId: string;
};

type CanonicalRuntimeContext = {
  guard: CanonicalGuard;
  continuationPersisted?: boolean;
  phase: "search" | "assess" | "finalize";
};

class TrialMatcherOwnershipLostError extends Error {
  constructor() {
    super("trial_matcher_ownership_lost");
    this.name = "TrialMatcherOwnershipLostError";
  }
}

function createCanonicalOwnershipGuard(
  db: DrizzleD1Database<typeof schema>,
  canonicalRuntime: CanonicalRuntimeContext | null,
): (() => Promise<void>) | undefined {
  if (!canonicalRuntime) return undefined;

  return async () => {
    const renewed = await renewLlmJobLease(db, {
      jobId: canonicalRuntime.guard.jobId,
      attempt: canonicalRuntime.guard.attempt,
      traceId: canonicalRuntime.guard.traceId,
      leaseMs: TRIAL_MATCHER_RUNTIME_V2_LEASE_MS,
    });
    if (!renewed) {
      throw new TrialMatcherOwnershipLostError();
    }
  };
}

function isTrialMatcherRuntimeV2Enabled(env: TrialMatcherWorkerEnv): boolean {
  return isLlmJobRuntimeV2TrialMatcherEnabled(env);
}

async function finalizeFailedTrialMatchingJob(
  db: DrizzleD1Database<typeof schema>,
  jobId: string,
  error: string,
): Promise<void> {
  await db
    .update(trialMatchingJobs)
    .set({
      status: "failed",
      lastError: error.substring(0, 500),
      completedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(trialMatchingJobs.id, jobId),
        inArray(trialMatchingJobs.status, ["pending", "queued", "processing"]),
      ),
    )
    .run();

  await finalizeJobPayment(db, jobId, "trial_matcher", false);
  await releaseFailedAnalysisReportUpgradeJob({
    database: db,
    engine: "trial_matcher",
    jobId,
    error,
  });
}

async function synchronizeFailedCanonicalTrialJob(
  db: DrizzleD1Database<typeof schema>,
  message: LlmJobQueueMessage,
): Promise<"failed_synchronized" | "missing" | "stale"> {
  const [job] = await db
    .select({
      status: llmJobs.status,
      worker: llmJobs.worker,
      legacyTable: llmJobs.legacyTable,
      legacyJobId: llmJobs.legacyJobId,
      lastError: llmJobs.lastError,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.id, message.jobId),
        eq(llmJobs.jobType, message.jobType),
        eq(llmJobs.phase, message.phase),
        eq(llmJobs.dispatchGeneration, message.dispatchGeneration),
      ),
    )
    .limit(1);

  if (!job) {
    return "missing";
  }

  if (
    job.status !== "failed" ||
    job.worker !== "trial-matcher" ||
    job.legacyTable !== "trial_matching_jobs" ||
    !job.legacyJobId
  ) {
    return "stale";
  }

  await finalizeFailedTrialMatchingJob(
    db,
    job.legacyJobId,
    job.lastError ?? "analysis_failed",
  );
  return "failed_synchronized";
}

async function completeTrialUpgrade(
  db: DrizzleD1Database<typeof schema>,
  message: TrialMatchingQueueMessage,
  completedAt: Date,
) {
  await completePersistedAnalysisReportUpgradeByJob({
    database: db,
    engine: "trial_matcher",
    jobId: message.jobId,
    generatedVersions: {
      promptVersion: message.promptVersion ?? 1,
      schemaVersion: message.schemaVersion ?? 1,
    },
    completedAt: completedAt.toISOString(),
  });
}

function hydrateSingleTrial(job: typeof llmJobs.$inferSelect, traceId: string) {
  const stored = safeParseObject(job.payload) ?? {};
  return createSingleTrialAssessmentQueueMessage({
    jobId: job.id,
    patientId: job.patientId,
    trialId: typeof stored.trialId === "string" ? stored.trialId : "",
    nctId: typeof stored.nctId === "string" ? stored.nctId : "",
    requestedBy:
      typeof stored.requestedBy === "string"
        ? stored.requestedBy
        : job.patientId,
    contextHash:
      typeof stored.contextHash === "string" ? stored.contextHash : "",
    snapshotId:
      typeof stored.snapshotId === "string" ? stored.snapshotId : undefined,
    language: typeof stored.language === "string" ? stored.language : "en",
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
    traceId,
    metadata:
      stored.metadata && typeof stored.metadata === "object"
        ? (stored.metadata as Record<string, unknown>)
        : undefined,
  });
}

function toTrialPhase(value: unknown): "search" | "assess" | "finalize" | null {
  if (value === "search" || value === "assess" || value === "finalize") {
    return value;
  }
  return null;
}

export function hydrateTrialMatchingMessageFromCanonicalJob(
  job: typeof llmJobs.$inferSelect,
  requestedPhase?: string,
): TrialMatchingQueueMessage {
  const payload = safeParseObject(job.payload) ?? {};
  const phase =
    toTrialPhase(requestedPhase) ?? toTrialPhase(job.phase) ?? "search";
  const patientId =
    typeof payload.patientId === "string" ? payload.patientId : job.patientId;
  const requestedBy =
    typeof payload.requestedBy === "string"
      ? payload.requestedBy
      : (job.requestedBy ?? patientId);
  const contextHash = payload.contextHash;
  if (typeof contextHash !== "string") {
    throw new Error("Canonical trial matcher payload missing contextHash");
  }
  const snapshotId =
    typeof payload.snapshotId === "string" ? payload.snapshotId : undefined;
  const language =
    typeof payload.language === "string"
      ? payload.language
      : normalizeQueueLanguage(null);
  const assessmentLimit =
    typeof payload.assessmentLimit === "number"
      ? payload.assessmentLimit
      : undefined;
  const metadata =
    payload.metadata && typeof payload.metadata === "object"
      ? { ...(payload.metadata as Record<string, unknown>), phase }
      : { phase };

  return createTrialMatchingQueueMessage({
    jobId: job.id,
    patientId,
    requestedBy,
    contextHash,
    snapshotId,
    assessmentLimit,
    language,
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
    traceId: job.traceId ?? crypto.randomUUID(),
    metadata,
  });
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
    message.startsWith("trial-reassessment-") ||
    message === "trial-condition-required" ||
    message.includes("trial matching job not found") ||
    message.includes("no patient context snapshot available") ||
    message.includes(
      "enhanced trial evidence packet exceeded the safe bound",
    ) ||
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
    message === "trial-search-criteria-invalid" ||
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

const handlers = {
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
          : Response.json({ code: "not_found" }, { status: 404 });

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
      return Response.json({ code: "internal_server_error" }, { status: 500 });
    }
  },

  async queue(
    batch: MessageBatch<unknown>,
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
    const db = getWorkerDb(env);
    const runtimeV2Enabled = isTrialMatcherRuntimeV2Enabled(env);

    for (const msg of batch.messages) {
      const startedAt = Date.now();
      const body = msg.body as Record<string, unknown>;
      let canonicalMessage: ReturnType<typeof assertLlmJobQueueMessage> | null =
        null;
      if (runtimeV2Enabled) {
        try {
          canonicalMessage = assertLlmJobQueueMessage(msg.body);
        } catch {
          // The legacy parsers below own non-canonical payload validation.
        }
      }
      if (canonicalMessage?.jobType === "trial-candidate-assessment") {
        await consumeCurrentTrialCandidateAssessment({
          db,
          env,
          message: msg,
          canonicalMessage,
          metrics,
          requestId: context.requestId,
        });
        continue;
      }
      const isSingleTrialAssessment =
        "trialId" in body && typeof body.trialId === "string";
      const jobType = isSingleTrialAssessment
        ? "single-trial-assessment"
        : "trial-matching";
      let traceId = typeof body.traceId === "string" ? body.traceId : undefined;
      try {
        let legacyPayload: TrialMatchingQueueMessage | undefined;
        if (!canonicalMessage && !isSingleTrialAssessment) {
          legacyPayload = assertTrialMatchingMessage(msg.body);
          // Older staged deliveries omit dispatch generation. Resolve the existing
          // canonical execution, preserving the original phase and trace fence.
          if (runtimeV2Enabled) {
            const row = await db.query.llmJobs.findFirst({
              where: eq(llmJobs.id, legacyPayload.jobId),
              columns: {
                dispatchGeneration: true,
                attempt: true,
                phase: true,
                jobType: true,
              },
            });
            const requestedPhase =
              toTrialPhase(extractContinuation(legacyPayload)?.phase) ??
              "search";
            if (
              row &&
              (row.jobType !== "trial-matching" || requestedPhase !== row.phase)
            ) {
              msg.ack();
              continue;
            }
            if (row)
              canonicalMessage = createLlmJobQueueMessage({
                worker: "trial-matcher",
                jobId: legacyPayload.jobId,
                jobType: "trial-matching",
                phase: requestedPhase,
                attempt: row.attempt,
                dispatchGeneration: row.dispatchGeneration,
                traceId: legacyPayload.traceId,
              });
          }
        }
        if (canonicalMessage) {
          if (
            canonicalMessage.worker !== "trial-matcher" ||
            !["trial-matching", SINGLE_TRIAL_ASSESSMENT_JOB_TYPE].includes(
              canonicalMessage.jobType,
            )
          ) {
            msg.ack();
            continue;
          }
          await consumeCanonicalTrial(
            context,
            db,
            msg,
            canonicalMessage,
            metrics,
            legacyPayload,
          );
          continue;
        }
        if (isSingleTrialAssessment) {
          const payload = assertSingleTrialAssessmentMessage(msg.body);
          traceId = payload.traceId;
          await processSingleTrialAssessment(context, payload);
        } else if (legacyPayload) {
          traceId = legacyPayload.traceId;
          await processTrialMatchingJob(context, legacyPayload);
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
        if (failure instanceof TrialMatcherOwnershipLostError) {
          msg.ack();
          context.logger.warn("Discarding stale trial matcher attempt", {
            jobId: body.jobId,
            patientId: body.patientId,
          });
          continue;
        }
        if (canonicalMessage) {
          msg.retry({
            delaySeconds: getGovernedRetryDelaySeconds(msg.attempts, failure),
          });
          continue;
        }
        const retryable = isRetryableTrialMatcherError(failure);
        const hasAttemptRemaining = msg.attempts < MAX_QUEUE_ATTEMPTS;
        const shouldRetry = retryable && hasAttemptRemaining;
        const status = shouldRetry ? "processing" : "failed";
        const jobId = typeof body.jobId === "string" ? body.jobId : null;

        context.logger.error("Trial matching job failed", {
          jobId: body.jobId,
          patientId: body.patientId,
          errorCode: isRetryableTrialMatcherError(failure)
            ? "provider_transient"
            : "execution_failed",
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
          const delaySeconds = getGovernedRetryDelaySeconds(
            msg.attempts,
            failure,
          );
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

        if (isSingleTrialAssessment && jobId) {
          await markSingleTrialAssessmentJobFailed(db, jobId, failure.message);
        }

        if (jobId) {
          try {
            await finalizeFailedTrialMatchingJob(db, jobId, failure.message);
          } catch (finalizationError) {
            const delaySeconds = getGovernedRetryDelaySeconds(
              msg.attempts,
              finalizationError instanceof Error
                ? finalizationError
                : new Error(String(finalizationError)),
            );
            msg.retry({ delaySeconds });
            context.logger.error(
              "Retrying trial matcher terminal synchronization",
              {
                jobId,
                patientId: body.patientId,
                attempts: msg.attempts,
                delaySeconds,
                error:
                  finalizationError instanceof Error
                    ? finalizationError.message
                    : String(finalizationError),
              },
            );
            continue;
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
  async scheduled(
    _event: ScheduledEvent,
    env: TrialMatcherWorkerEnv,
    execution: ExecutionContext,
  ) {
    const queue = env.TRIAL_MATCHING_QUEUE;
    if (!queue || !isTrialMatcherRuntimeV2Enabled(env)) return;
    const context = createWorkerContext(
      "trial-matcher-worker",
      new Request("https://scheduled.internal"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "trial-matcher",
      logger: context.logger.child({ channel: "scheduled" }),
    });
    const db = getWorkerDb(env);
    await recoverAndSweepLlmJobs(db, queue, {
      worker: "trial-matcher",
      ownerTerminalizer: createTrialMatcherOwnerTerminalizer(db),
      maxSweepAttempts: MAX_QUEUE_ATTEMPTS,
      metrics,
      requestId: context.requestId,
      traceId: context.traceId,
    });
  },
};

export default withStagingMaintenance("trial-matcher", handlers);

async function consumeCanonicalTrial(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  db: ReturnType<typeof getWorkerDb>,
  delivery: Message<unknown>,
  message: LlmJobQueueMessage,
  metrics: ReturnType<typeof createMetricsDispatcher>,
  legacyPayload?: TrialMatchingQueueMessage,
) {
  const single = message.jobType === SINGLE_TRIAL_ASSESSMENT_JOB_TYPE;
  const phase = single ? "assess" : (toTrialPhase(message.phase) ?? "search");
  if (!single) await synchronizeFailedCanonicalTrialJob(db, message);
  await consumeLlmJobDelivery(
    db,
    delivery,
    message,
    {
      worker: "trial-matcher",
      leaseMs: TRIAL_MATCHER_RUNTIME_V2_LEASE_MS,
      consumeAttempt: consumesClaimAttempt(message),
      retryDelaySeconds: getGovernedRetryDelaySeconds(delivery.attempts),
      owner: createTrialMatcherOwnerTerminalizer(db),
      async execute(job, guard) {
        const runtime: CanonicalRuntimeContext = {
          phase,
          guard: { ...guard, maxAttempts: job.maxAttempts },
        };
        try {
          if (single) {
            const payload = hydrateSingleTrial(job, guard.traceId);
            await processSingleTrialAssessment(context, payload, runtime);
            return { status: "completed", resultRef: payload.jobId };
          }
          const payload =
            legacyPayload ??
            hydrateTrialMatchingMessageFromCanonicalJob(job, message.phase);
          await processTrialMatchingJob(context, payload, runtime);
          if (runtime.continuationPersisted) return { status: "continued" };
          const row = await db.query.trialMatchingJobs.findFirst({
            where: eq(trialMatchingJobs.id, payload.jobId),
            columns: { status: true, lastError: true },
          });
          if (row?.status === "completed") return { status: "completed" };
          if (row?.status === "failed")
            return {
              status: "failed",
              code: row.lastError ?? "analysis_failed",
            };
          throw new Error(
            "Trial phase returned without a durable continuation",
          );
        } catch (error) {
          if (runtime.continuationPersisted) return { status: "continued" };
          if (error instanceof TrialMatcherOwnershipLostError) throw error;
          const failure =
            error instanceof Error ? error : new Error(String(error));
          await recordProviderFailure(db, runtime.guard, failure);
          if (
            isRetryableTrialMatcherError(failure) &&
            job.attempt < job.maxAttempts
          ) {
            return {
              status: "retry",
              code: failure.message,
              delaySeconds: getGovernedRetryDelaySeconds(job.attempt, failure),
              incrementAttempt: !consumesClaimAttempt(job),
              afterCommit: single
                ? undefined
                : async () => {
                    const now = new Date();
                    await db
                      .update(trialMatchingJobs)
                      .set({
                        status: "queued",
                        lastError: null,
                        queuedAt: now,
                        startedAt: null,
                        completedAt: null,
                        updatedAt: now,
                      })
                      .where(
                        and(
                          eq(trialMatchingJobs.id, job.id),
                          inArray(trialMatchingJobs.status, [
                            "pending",
                            "processing",
                            "queued",
                          ]),
                          exists(
                            db
                              .select({ id: llmJobs.id })
                              .from(llmJobs)
                              .where(
                                and(
                                  eq(llmJobs.id, job.id),
                                  eq(llmJobs.status, "queued"),
                                  eq(
                                    llmJobs.attempt,
                                    job.attempt + (phase === "search" ? 0 : 1),
                                  ),
                                ),
                              ),
                          ),
                        ),
                      )
                      .run();
                  },
            };
          }
          return { status: "failed", code: failure.message };
        }
      },
    },
    {
      metrics,
      requestId: context.requestId,
      logger: context.logger,
      traceId: message.traceId,
    },
  );
}

async function processTrialMatchingJob(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: TrialMatchingQueueMessage,
  canonicalRuntime: CanonicalRuntimeContext | null = null,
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
    await processSearchPhase(context, message, queue, canonicalRuntime);
  } else if (phase === "assess") {
    await processAssessPhase(
      context,
      message,
      continuation,
      queue,
      canonicalRuntime,
    );
  } else if (phase === "finalize") {
    await processFinalizePhase(context, message, canonicalRuntime);
  } else {
    // Unknown phase — fall back to legacy
    await processTrialMatchingLegacy(context, message);
  }
}

function buildMatchTrialsInput(
  message: TrialMatchingQueueMessage,
  contextSummary: string,
  language: string,
  guidelineSeed?: string | null,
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
    contextSummary,
    contextHash: message.contextHash,
    resultSetId: message.jobId,
    language,
    guidelineSeed,
    promptVersion: message.promptVersion ?? 1,
    schemaVersion: message.schemaVersion ?? 1,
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

async function loadGuidelineSeedText(input: {
  db: DrizzleD1Database<typeof schema>;
  patientId: string;
  contextHash: string;
  language: string;
}): Promise<string | null> {
  const seed = await loadGuidelineContextSeed(input);
  if (!seed) return null;

  const seedText = [seed.summary, seed.analysis]
    .filter((value): value is string => Boolean(value?.trim()))
    .map((value) => value.trim())
    .join("\n\n");

  return boundGuidelineSeedText(seedText);
}

function boundGuidelineSeedText(seedText: string): string | null {
  const trimmed = seedText.trim();
  if (!trimmed) return null;
  if (trimmed.length <= TRIAL_GUIDELINE_SEED_MAX_CHARS) {
    return trimmed;
  }
  return trimmed.slice(0, TRIAL_GUIDELINE_SEED_MAX_CHARS);
}

async function recordTrialMatchingLineage(
  db: DrizzleD1Database<typeof schema>,
  message: TrialMatchingQueueMessage,
  logger: Logger,
) {
  try {
    await recordExecutionAnalysisLineage({
      db,
      patientId: message.patientId,
      contextHash: message.contextHash,
      analysisType: "trial_matching_job",
      analysisRunId: message.jobId,
      executionId: message.jobId,
    });
  } catch (error) {
    logger.warn("Failed to record trial matching lineage", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function createTrialPhaseRunner(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  db: ReturnType<typeof getWorkerDb>,
  logger: Logger,
  cache?: EncryptedLlmCache,
  cacheScope?: string,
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
  return new TrialMatchPhaseRunner(
    client.google,
    db,
    logger,
    globalRateLimiter,
    cache,
    cacheScope,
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

async function queueCanonicalContinuation(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  queue: Queue,
  canonicalRuntime: CanonicalRuntimeContext,
  phase: "search" | "assess" | "finalize",
  delayMs = 0,
): Promise<boolean> {
  const db = getWorkerDb(context.env);
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "trial-matcher",
    logger: context.logger.child({ channel: "canonical-continuation" }),
  });
  const availableAt = new Date(Date.now() + delayMs);
  const rescheduled = await rescheduleLlmJob(
    db,
    {
      jobId: canonicalRuntime.guard.jobId,
      attempt: canonicalRuntime.guard.attempt,
      traceId: canonicalRuntime.guard.traceId,
      continuationPhase: phase,
      availableAt,
      error: null,
    },
    {
      metrics,
      requestId: context.requestId,
      traceId: context.traceId,
    },
  );
  if (!rescheduled) {
    context.logger.warn(
      "Skipped stale canonical continuation write for trial matcher",
      {
        jobId: canonicalRuntime.guard.jobId,
        attempt: canonicalRuntime.guard.attempt,
        phase,
      },
    );
    throw new TrialMatcherOwnershipLostError();
  }
  canonicalRuntime.continuationPersisted = true;

  const dispatched = await dispatchLlmJob(
    db,
    queue,
    { jobId: canonicalRuntime.guard.jobId, worker: "trial-matcher" },
    {
      metrics,
      logger: context.logger,
      scheduleFor: availableAt,
      traceId: canonicalRuntime.guard.traceId,
    },
  );
  return dispatched.disposition === "enqueued";
}

async function processSearchPhase(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: TrialMatchingQueueMessage,
  queue: Queue,
  canonicalRuntime: CanonicalRuntimeContext | null = null,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    patientId: message.patientId,
  });

  const snapshot = await loadSnapshot(db, message);
  if (!snapshot?.summary) {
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
  const runner = createTrialPhaseRunner(
    context,
    db,
    logger,
    cache,
    `${message.patientId}:${message.snapshotId ?? "legacy"}:${message.contextHash}:schema-${message.schemaVersion ?? 1}`,
  );

  const language = normalizeQueueLanguage(message.language);
  const guidelineSeed = await loadGuidelineSeedText({
    db,
    patientId: message.patientId,
    contextHash: message.contextHash,
    language,
  });
  const condition = trialSearchCondition(
    snapshot.metadata,
    message.metadata?.searchOverrides?.condition,
  );
  if (!condition) throw new Error("trial-condition-required");
  const input = buildMatchTrialsInput(
    message,
    snapshot.summary,
    language,
    guidelineSeed,
  );
  input.searchOverrides = {
    ...input.searchOverrides,
    condition,
  } as NonNullable<typeof input.searchOverrides>;
  const assertOwned = createCanonicalOwnershipGuard(db, canonicalRuntime);

  const result = await runner.discovery.run(input, assertOwned);
  await assertOwned?.();

  if (result.trials.length === 0 || result.assessmentBatches.length === 0) {
    // No trials or nothing to assess — complete immediately
    const completedAt = new Date();
    await persistTrialReportManifest(
      db,
      message,
      language,
      result.provisionalCount,
    );
    await publishCurrentAssessmentForTrialRun(
      context,
      db,
      message,
      completedAt,
      logger,
      canonicalRuntime,
    );
    await db
      .update(trialMatchingJobs)
      .set({
        status: "completed",
        matchCount: result.provisionalCount,
        completedAt,
        updatedAt: completedAt,
      })
      .where(eq(trialMatchingJobs.id, message.jobId));
    await completeTrialUpgrade(db, message, completedAt);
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

    await recordTrialMatchingLineage(db, message, logger);

    return;
  }

  const checkpointStore = createCheckpointStore(context);
  await checkpointStore.save(
    message.jobId,
    {
      searchTerms: result.searchTerms,
      trials: result.trials,
      pendingAssessments: result.pendingAssessments,
      assessmentBatches: result.assessmentBatches,
      assessedResults: {},
      currentBatchIndex: 0,
      contextSummary: snapshot.summary,
      contextHash: message.contextHash,
      language,
      guidelineSeed,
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
    },
    { phase: "search", cursor: 0 },
  );
  if (
    canonicalRuntime &&
    Number(context.env.TRIAL_ASSESSMENT_PARALLELISM) > 1
  ) {
    await new ParallelTrialAssessmentStore({
      db: context.env.DB,
      r2: context.env.R2,
    }).enable(message.jobId);
  }

  if (canonicalRuntime) {
    const queued = await queueCanonicalContinuation(
      context,
      queue,
      canonicalRuntime,
      "assess",
    );
    if (!queued) {
      return;
    }
  } else {
    const continuation = createTrialMatchingContinuationMessage(message, {
      phase: "assess",
      kvCheckpointKey: `trial-checkpoint:${message.jobId}`,
      assessBatchIndex: 0,
      totalBatches: result.assessmentBatches.length,
    });
    await enqueueTrialMatchingMessage(queue, continuation);
  }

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
  canonicalRuntime: CanonicalRuntimeContext | null = null,
) {
  const db = getWorkerDb(context.env);
  const assessment = new TrialAssessmentBatcher({
    client: createGeminiClient(context.env).google,
    logger: context.logger,
    cache: await resolveCache(context),
    cacheScope: `${message.patientId}:${message.snapshotId ?? "legacy"}:${message.contextHash}:schema-${message.schemaVersion ?? 1}`,
  });
  await processAssessmentPhase({
    context,
    message,
    continuation: cont,
    assessment,
    owner: canonicalRuntime?.guard,
    assertOwned: createCanonicalOwnershipGuard(db, canonicalRuntime),
    queueNext: async (phase, cursor, total, delayMs) => {
      if (canonicalRuntime) {
        await queueCanonicalContinuation(
          context,
          queue,
          canonicalRuntime,
          phase,
          delayMs,
        );
      } else {
        await enqueueTrialMatchingMessage(
          queue,
          createTrialMatchingContinuationMessage(message, {
            phase,
            kvCheckpointKey: `trial-checkpoint:${message.jobId}`,
            assessBatchIndex: cursor,
            totalBatches: total,
          }),
        );
      }
    },
  });
}

async function buildTrialReportReceipt(
  db: DrizzleD1Database<typeof schema>,
  message: TrialMatchingQueueMessage,
  language: string,
  matchCount: number,
): Promise<string | null> {
  const matches = await loadTrialPublicationRows(db, {
    id: message.jobId,
    patientId: message.patientId,
    contextHash: message.contextHash,
    promptVersion: message.promptVersion ?? 1,
    schemaVersion: message.schemaVersion ?? 1,
    matchCount,
  });
  const now = Date.now();
  if (
    matches.length !== matchCount ||
    matches.some(
      (row) =>
        !Number.isFinite(row.matchedAt.getTime()) ||
        row.matchedAt.getTime() > now ||
        (row.registryUpdatedAt &&
          (!Number.isFinite(row.registryUpdatedAt.getTime()) ||
            row.registryUpdatedAt.getTime() > now)),
    )
  )
    throw new Error("trial-publication-receipt-mismatch");
  if ((message.schemaVersion ?? 1) !== 2) return null;
  const parseStrings = (value: string | null): string[] => {
    if (!value) return [];
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed)
        ? parsed.filter((entry): entry is string => typeof entry === "string")
        : [];
    } catch {
      return [];
    }
  };
  const sources = [
    {
      id: "patient:1" as const,
      type: "patient" as const,
      title: "Governed patient snapshot",
      date: null,
      freshness: "current" as const,
    },
    ...matches.slice(0, 30).map((match, index) => ({
      id: `trial:${index + 1}`,
      type: "trial" as const,
      title: `${match.nctId}: ${match.trialTitle}`
        .replace(/\s+/gu, " ")
        .trim()
        .slice(0, 240),
      date: match.registryUpdatedAt?.toISOString() ?? null,
      freshness: !match.registryUpdatedAt
        ? ("unknown" as const)
        : now - match.registryUpdatedAt.getTime() > 30 * 86_400_000
          ? ("outdated" as const)
          : now - match.registryUpdatedAt.getTime() > 7 * 86_400_000
            ? ("possibly_outdated" as const)
            : ("current" as const),
      url: `https://clinicaltrials.gov/study/${encodeURIComponent(match.nctId)}`,
    })),
  ];
  const manifest = await buildAnalysisReportManifestV2({
    engine: "trial_matcher",
    versions: {
      promptVersion: message.promptVersion ?? 2,
      schemaVersion: 2,
    },
    audience: "patient",
    language,
    generatedAt: new Date(),
    inputSnapshotIdentity: message.contextHash,
    assessmentStatus:
      matches.length === 0
        ? "not_assessed"
        : matches.some(
              (match) =>
                [
                  "Not Assessed",
                  "More Information Needed",
                  "Unknown",
                  "Error",
                ].includes(match.decision) ||
                (match.missingInformation && match.missingInformation !== "[]"),
            )
          ? "partial"
          : "assessed",
    bottomLine:
      matches.length > 0
        ? `${matchCount} registry records were retained for coordinator discussion; this is not an eligibility determination.`
        : "No registry records met the current screening threshold; this does not establish ineligibility.",
    keyFindings: matches.slice(0, 10).map((match, index) => ({
      statement: `${match.nctId} was retained for coordinator review (${match.decision}); trial-site verification is required.`,
      priority: index < 3 ? ("high" as const) : ("standard" as const),
      certainty:
        match.decision === "Potential Fit"
          ? ("moderate" as const)
          : ("low" as const),
      evidenceRefs: ["patient:1", `trial:${index + 1}`],
    })),
    dataGaps: Array.from(
      new Set(
        matches.flatMap((match) => parseStrings(match.missingInformation)),
      ),
    )
      .slice(0, 30)
      .map((details) => ({
        title: details,
        details,
        priority: "high" as const,
        evidenceRefs: ["patient:1"],
      })),
    discussionItems: [
      {
        question:
          "Ask a trial coordinator to verify every inclusion and exclusion criterion.",
        priority: "high",
        evidenceRefs: sources.map((source) => source.id),
      },
      {
        question:
          "Confirm registry status, locations, and contact details before making plans.",
        priority: "high",
        evidenceRefs: sources
          .filter((source) => source.type === "trial")
          .map((source) => source.id),
      },
    ],
    limitations: [
      "A trial match is a screening aid and never establishes eligibility.",
      "Registry status, locations, and criteria can change after generation.",
    ],
    sources,
  });
  return JSON.stringify(
    matches.length ? manifest : { ...manifest, keyFindings: [] },
  );
}

async function persistTrialReportManifest(
  db: DrizzleD1Database<typeof schema>,
  message: TrialMatchingQueueMessage,
  language: string,
  matchCount: number,
): Promise<void> {
  if ((message.schemaVersion ?? 1) !== 2) return;
  const reportManifest = await buildTrialReportReceipt(
    db,
    message,
    language,
    matchCount,
  );
  await db
    .update(trialMatchingJobs)
    .set({
      reportManifest,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(trialMatchingJobs.id, message.jobId),
        eq(trialMatchingJobs.patientId, message.patientId),
        eq(trialMatchingJobs.contextHash, message.contextHash),
        eq(trialMatchingJobs.promptVersion, message.promptVersion ?? 1),
        eq(trialMatchingJobs.schemaVersion, message.schemaVersion ?? 1),
      ),
    );
}

async function processFinalizePhase(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: TrialMatchingQueueMessage,
  canonicalRuntime: CanonicalRuntimeContext | null = null,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    patientId: message.patientId,
  });

  const parallel = new ParallelTrialAssessmentStore({
    db: context.env.DB,
    r2: context.env.R2,
  });
  if (await parallel.isParallel(message.jobId)) {
    const progress = await parallel.progress(message.jobId);
    if (progress.failed || progress.completed !== progress.total)
      throw new Error("trial-assessment-not-complete");
    logger.info("trial_assessment_complete", {
      jobId: message.jobId,
      ...progress,
    });
  }
  const checkpointStore = createCheckpointStore(context);
  const checkpoint = await checkpointStore.load(message.jobId);
  if (!checkpoint) {
    throw new Error("Trial matching checkpoint not found.");
  }

  const input = buildMatchTrialsInput(
    message,
    checkpoint.contextSummary,
    checkpoint.language,
    checkpoint.guidelineSeed,
  );
  const assertOwned = createCanonicalOwnershipGuard(db, canonicalRuntime);

  const matchCount = await new TrialRankingPublication(db, logger).run({
    matchInput: {
      ...input,
      searchTerms: checkpoint.searchTerms,
      strictLocation: checkpoint.strictLocation ?? input.strictLocation,
    },
    trials: checkpoint.trials,
    assessments: checkpoint.assessedResults,
    pendingAssessments: checkpoint.pendingAssessments,
    preAssessmentReasons: checkpoint.preAssessmentReasons,
    beforePersist: assertOwned,
  });
  await assertOwned?.();

  const completedAt = new Date();
  await persistTrialReportManifest(
    db,
    message,
    checkpoint.language,
    matchCount,
  );
  await publishCurrentAssessmentForTrialRun(
    context,
    db,
    message,
    completedAt,
    logger,
    canonicalRuntime,
  );
  await db
    .update(trialMatchingJobs)
    .set({
      status: "completed",
      matchCount,
      completedAt,
      updatedAt: completedAt,
    })
    .where(eq(trialMatchingJobs.id, message.jobId));

  await completeTrialUpgrade(db, message, completedAt);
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

  const timing = await context.env.DB.prepare(
    "SELECT created_at AS createdAt FROM trial_matching_jobs WHERE id = ?",
  )
    .bind(message.jobId)
    .first<{ createdAt: number }>();
  if (timing)
    recordTrialPerformance(context, "complete", {
      durationMs: Date.now() - timing.createdAt * 1000,
    });
  await checkpointStore.delete(message.jobId);

  await recordTrialMatchingLineage(db, message, logger);

  logger.info("Finalize phase complete", { matchCount });
}

async function publishCurrentAssessmentForTrialRun(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  db: DrizzleD1Database<typeof schema>,
  message: TrialMatchingQueueMessage,
  createdAt: Date,
  logger: Logger,
  canonicalRuntime: CanonicalRuntimeContext | null,
): Promise<void> {
  const assertOwned = createCanonicalOwnershipGuard(db, canonicalRuntime);
  const publication = await publishCurrentAssessmentAfterTrialMatching(
    {
      jobId: message.jobId,
      patientId: message.patientId,
      snapshotId: message.snapshotId,
      createdAt,
      runtime: {
        environment: context.env.ENVIRONMENT,
        v2Flag: context.env.TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING,
        v3Flag: context.env.TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING,
        v4Flag: context.env.TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING,
        v5Flag: context.env.TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING,
      },
    },
    {
      exists: async (assessmentId, patientId) =>
        Boolean(
          await db.query.trialCandidateAssessments.findFirst({
            where: and(
              releasedAssessmentFilter(),
              eq(trialCandidateAssessments.id, assessmentId),
              eq(trialCandidateAssessments.patientId, patientId),
            ),
            columns: { id: true },
          }),
        ),
      generateAndAssess: async (generationInput) => {
        await assertOwned?.();
        const stagingVersion = resolveTrialCandidateAssessmentStagingVersion({
          environment: generationInput.runtime.environment,
          v2Flag: generationInput.runtime.v2Flag,
          v3Flag: generationInput.runtime.v3Flag,
          v4Flag: generationInput.runtime.v4Flag,
          v5Flag: generationInput.runtime.v5Flag,
        });
        if (stagingVersion === 5) {
          await generateCurrentTrialCandidateAssessmentForPatient(
            db,
            generationInput,
            { artifacts: context.bindings.r2 },
          );
          return;
        }
        const store = createTrialCandidateAssessmentStore({
          db,
          artifacts: context.bindings.r2,
        });
        const baseAssessmentId = `${generationInput.assessmentId}:base`;
        let baseAssessment = await store.loadFull({
          assessmentId: baseAssessmentId,
          patientId: generationInput.patientId,
          enabled: true,
        });
        if (!baseAssessment) {
          await generateCurrentTrialCandidateAssessmentForPatient(
            db,
            { ...generationInput, assessmentId: baseAssessmentId },
            { artifacts: context.bindings.r2 },
          );
          baseAssessment = await store.loadFull({
            assessmentId: baseAssessmentId,
            patientId: generationInput.patientId,
            enabled: true,
          });
        }
        if (
          !baseAssessment ||
          baseAssessment.contractVersion !==
            TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT
        ) {
          throw new Error("eligibility-assessment-base-publication-required");
        }
        const modelVersion = "automatic-abstention/1";
        const promptVersion = "eligibility-prompt/1";
        const batches = planEligibilityAssessmentBatches({
          assessment: baseAssessment,
          batchSize: 1,
        });
        const batchResults = [];
        for (let start = 0; start < batches.length; start += 4) {
          await assertOwned?.();
          batchResults.push(
            ...(await Promise.all(
              batches.slice(start, start + 4).map((batch) =>
                assessEligibilityBatch({
                  batch,
                  modelVersion,
                  promptVersion,
                  timeoutMs: 45_000,
                  executor: async (modelInput) =>
                    Object.fromEntries(
                      modelInput.tasks.map((task) => [
                        task.candidateId,
                        {
                          outputs: task.criteria.map((criterion) => ({
                            criterionId: criterion.id,
                            state: "unknown" as const,
                            patientEvidenceRefs: [],
                            registryEvidenceRef: `${task.registryVersionId}#${criterion.id}`,
                            rationale:
                              AUTOMATIC_ELIGIBILITY_ABSTENTION_RATIONALE,
                          })),
                        },
                      ]),
                    ),
                }),
              ),
            )),
          );
        }
        await assertOwned?.();
        const successor = finalizeEligibilityAssessment({
          baseAssessment,
          batches: batchResults,
          successorId: generationInput.assessmentId,
          createdAt: new Date().toISOString(),
        });
        await store.publish({
          assessment: successor,
          discoveredRegistryVersions:
            baseAssessment.discoveredRegistryVersions ??
            baseAssessment.registryVersions,
          discoveryDecisions: baseAssessment.discoveryDecisions ?? [],
        });
      },
    },
  );
  logger.info("Current Trial Candidate Assessment publication resolved", {
    status: publication.status,
    assessmentId: publication.assessmentId,
  });
}

/**
 * Legacy single-phase processing when phased queue delivery is unavailable.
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
  if (!snapshot?.summary) {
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
  const runner = createTrialPhaseRunner(
    context,
    db,
    logger,
    cache,
    `${message.patientId}:${message.snapshotId ?? "legacy"}:${message.contextHash}:schema-${message.schemaVersion ?? 1}`,
  );

  const language = normalizeQueueLanguage(message.language);
  const guidelineSeed = await loadGuidelineSeedText({
    db,
    patientId: message.patientId,
    contextHash: message.contextHash,
    language,
  });
  const condition = trialSearchCondition(
    snapshot.metadata,
    message.metadata?.searchOverrides?.condition,
  );
  if (!condition) throw new Error("trial-condition-required");
  const input = buildMatchTrialsInput(
    message,
    snapshot.summary,
    language,
    guidelineSeed,
  );
  input.searchOverrides = {
    ...input.searchOverrides,
    condition,
  } as NonNullable<typeof input.searchOverrides>;
  const matchCount = await runner.runCanonical(input);

  const completedAt = new Date();
  await persistTrialReportManifest(db, message, language, matchCount);
  await db
    .update(trialMatchingJobs)
    .set({
      status: "completed",
      matchCount,
      completedAt,
      updatedAt: completedAt,
    })
    .where(eq(trialMatchingJobs.id, message.jobId));

  await completeTrialUpgrade(db, message, completedAt);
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

  await recordTrialMatchingLineage(db, message, logger);
}

async function processSingleTrialAssessment(
  context: WorkerContext<TrialMatcherWorkerEnv>,
  message: SingleTrialAssessmentQueueMessage,
  canonicalRuntime: CanonicalRuntimeContext | null = null,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    jobId: message.jobId,
    trialId: message.trialId,
    nctId: message.nctId,
    patientId: message.patientId,
  });

  logger.info("Processing single trial assessment");
  if (!canonicalRuntime)
    await markSingleTrialAssessmentJobProcessing(
      db,
      message.jobId,
      message.traceId,
    );

  const language = normalizeQueueLanguage(message.language);
  const previous = await db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.id, message.jobId),
      eq(trialMatchingJobs.patientId, message.patientId),
      eq(trialMatchingJobs.contextHash, message.contextHash),
      eq(trialMatchingJobs.status, "completed"),
    ),
  });
  if (previous) {
    if (!canonicalRuntime) {
      await finalizeJobPayment(db, message.jobId, "trial_matcher", true);
      await markSingleTrialAssessmentJobCompleted(db, message.jobId);
    }
    return;
  }
  const source = await loadTrialReassessmentSource(db, {
    ...message,
    language,
  });
  if (!source) throw new Error("trial-reassessment-source-changed");
  const snapshot = await loadSnapshotForSingleAssessment(db, message);
  if (!snapshot?.summary) {
    throw new Error(
      "No patient context snapshot available for trial assessment",
    );
  }

  // Create trial phases
  const client = createGeminiClient(context.env);
  const runner = new TrialMatchPhaseRunner(client.google, db, logger);

  // Run assessment
  const guidelineSeed = await loadGuidelineSeedText({
    db,
    patientId: message.patientId,
    contextHash: message.contextHash,
    language,
  });
  const result = await runner.assessSingleTrial({
    policy: source.policy,
    trialId: message.trialId,
    nctId: message.nctId,
    contextSummary: snapshot.summary,
    contextHash: message.contextHash,
    language,
    guidelineSeed,
    promptVersion: message.promptVersion ?? 1,
  });

  const { match, latest } = source;
  const rows = latest ? await loadTrialPublicationRows(db, latest) : [match];
  if (
    rows.length !== (latest?.matchCount ?? 1) ||
    !rows.some((row) => row.id === match.id)
  )
    throw new Error("trial-reassessment-source-changed");
  const assertOwned = createCanonicalOwnershipGuard(db, canonicalRuntime);
  await assertOwned?.();
  const now = new Date();
  const updated = result.registry.registryUpdatedAt;
  const updatedAt =
    updated && Number.isFinite(Date.parse(updated)) ? new Date(updated) : null;
  // Copy-on-write into an unpublished set. Retry never updates a previously
  // visible row, and unchanged siblings keep their original source dates.
  const expected = rows.map((row) => ({
    ...row,
    id: crypto.randomUUID(),
    resultSetId: message.jobId,
    createdAt: now,
    ...(row.id === match.id
      ? {
          trialTitle: result.registry.title,
          trialStatus: result.registry.status,
          sponsor: result.registry.sponsor ?? null,
          phase: result.registry.phase ?? null,
          location: result.registry.location,
          registryUpdatedAt: updatedAt,
          decision: result.decision,
          rationale: result.rationale,
          matchedCriteria: JSON.stringify(result.matchedCriteria),
          missingInformation: JSON.stringify(result.missingInformation),
          criteriaAssessments: JSON.stringify(result.criteriaAssessments ?? []),
          scoreBreakdown: serializeTrialRanking(
            result.scoreBreakdown,
            result.registry.sites,
            source.policy,
          ),
          rankingScore: result.rankingScore,
          matchedAt: now,
        }
      : {}),
  }));
  for (const row of expected) {
    await db.insert(clinicalTrialMatches).values(row).onConflictDoNothing();
  }
  // A prior interrupted attempt may already own some unique slots. Compare
  // all clinical content, including the complete registry and policy, before
  // publishing. Only retry-generated identifiers and timestamps may differ.
  const staged = await loadTrialPublicationRows(db, {
    ...message,
    id: message.jobId,
    matchCount: rows.length,
  });
  const contents = (row: (typeof rows)[number]) =>
    JSON.stringify({
      ...row,
      id: undefined,
      createdAt: undefined,
      matchedAt: row.nctId === match.nctId ? undefined : row.matchedAt,
      registryUpdatedAt: row.registryUpdatedAt
        ? Math.floor(row.registryUpdatedAt.getTime() / 1000)
        : null,
    });
  const expectedContents = new Map(
    expected.map((row) => [row.nctId, contents(row)]),
  );
  if (
    staged.length !== expected.length ||
    staged.some((row) => contents(row) !== expectedContents.get(row.nctId))
  ) {
    throw new Error("trial-reassessment-staging-mismatch");
  }
  const successor = createTrialMatchingQueueMessage({
    ...message,
    language,
    assessmentLimit: latest?.assessmentLimit ?? 1,
  });
  const report = await buildTrialReportReceipt(
    db,
    successor,
    language,
    rows.length,
  );
  await assertOwned?.();
  // Publish last. SQLite seconds can tie, so use the same rowid tiebreak
  // as the reader. A newer release or reclaimed lease invalidates this CAS.
  const seconds = Math.floor(now.getTime() / 1000);
  const marker = await db.run(sql`
    INSERT INTO trial_matching_jobs
      (id, patient_id, requested_by, snapshot_id, context_hash, language, prompt_version,
       schema_version, generation_key, report_manifest, assessment_limit, match_count,
       status, trace_id, queued_at, started_at, completed_at, created_at, updated_at)
    SELECT ${message.jobId}, ${message.patientId}, ${message.requestedBy}, ${snapshot.id},
      ${message.contextHash}, ${language}, ${message.promptVersion}, ${message.schemaVersion},
      ${`trial-review:${message.trialId}:${message.jobId}`}, ${report},
      ${successor.assessmentLimit}, ${rows.length}, 'completed', ${message.traceId},
      ${Math.floor(message.queuedAt / 1000)}, ${seconds}, ${seconds}, ${seconds}, ${seconds}
    WHERE ${executionFence(canonicalRuntime?.guard) ?? sql`1`}
      AND (SELECT id FROM trial_matching_jobs WHERE patient_id = ${message.patientId}
        AND status = 'completed' ORDER BY completed_at DESC, rowid DESC LIMIT 1)
        IS ${latest?.id ?? null}
  `);
  if (!marker.meta.changes) {
    await assertOwned?.();
    throw new Error("trial-reassessment-source-changed");
  }
  await recordTrialMatchingLineage(db, successor, logger);
  await enqueueReportPdfJob({
    queue: context.bindings.queues.pdf,
    logger,
    reportType: "trial-search",
    reportId: message.jobId,
    patientId: message.patientId,
    language,
    traceId: message.traceId,
    metadata: { contextHash: message.contextHash, matchCount: rows.length },
  });

  if (!canonicalRuntime) {
    await finalizeJobPayment(db, message.jobId, "trial_matcher", true);
    await markSingleTrialAssessmentJobCompleted(db, message.jobId);
  }

  logger.info("Single trial assessment completed", {
    decision: result.decision,
    rankingScore: result.rankingScore,
  });
}

async function markSingleTrialAssessmentJobProcessing(
  db: DrizzleD1Database<typeof schema>,
  jobId: string,
  traceId: string,
) {
  const now = new Date();
  await db
    .update(llmJobs)
    .set({
      status: "processing",
      traceId,
      claimedAt: now,
      leaseExpiresAt: new Date(
        now.getTime() + TRIAL_MATCHER_RUNTIME_V2_LEASE_MS,
      ),
      lastError: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(llmJobs.id, jobId),
        eq(llmJobs.worker, "trial-matcher"),
        eq(llmJobs.jobType, SINGLE_TRIAL_ASSESSMENT_JOB_TYPE),
        inArray(llmJobs.status, ["queued", "processing"]),
      ),
    );
}

async function markSingleTrialAssessmentJobCompleted(
  db: DrizzleD1Database<typeof schema>,
  jobId: string,
) {
  const now = new Date();
  await db
    .update(llmJobs)
    .set({
      status: "completed",
      completedAt: now,
      leaseExpiresAt: null,
      idempotencyKey: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(llmJobs.id, jobId),
        eq(llmJobs.worker, "trial-matcher"),
        eq(llmJobs.jobType, SINGLE_TRIAL_ASSESSMENT_JOB_TYPE),
      ),
    );
}

async function markSingleTrialAssessmentJobFailed(
  db: DrizzleD1Database<typeof schema>,
  jobId: string,
  error: string,
) {
  const now = new Date();
  await db
    .update(llmJobs)
    .set({
      status: "failed",
      lastError: error.substring(0, 500),
      completedAt: now,
      leaseExpiresAt: null,
      idempotencyKey: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(llmJobs.id, jobId),
        eq(llmJobs.worker, "trial-matcher"),
        eq(llmJobs.jobType, SINGLE_TRIAL_ASSESSMENT_JOB_TYPE),
        inArray(llmJobs.status, ["queued", "processing"]),
      ),
    );
}

async function loadSnapshotForSingleAssessment(
  db: DrizzleD1Database<typeof schema>,
  message: SingleTrialAssessmentQueueMessage,
) {
  const snapshotFromId = message.snapshotId
    ? await loadSnapshotByIdFromDb(db, message.patientId, message.snapshotId)
    : null;
  if (snapshotFromId) {
    return snapshotFromId.inputHash === message.contextHash
      ? snapshotFromId
      : null;
  }

  return loadSnapshotByHashFromDb(db, message.patientId, message.contextHash);
}

async function loadSnapshot(
  db: DrizzleD1Database<typeof schema>,
  message: TrialMatchingQueueMessage,
) {
  const snapshotFromId = message.snapshotId
    ? await loadSnapshotByIdFromDb(db, message.patientId, message.snapshotId)
    : null;
  if (snapshotFromId) {
    return snapshotFromId.inputHash === message.contextHash
      ? snapshotFromId
      : null;
  }

  return loadSnapshotByHashFromDb(db, message.patientId, message.contextHash);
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
