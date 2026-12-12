import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { recordExecutionAnalysisLineage } from "@workers/shared/analysis-lineage";
import { loadGuidelineContextSeed } from "@workers/shared/clinical-context-reuse";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { isHttpError } from "@workers/shared/errors";
import { generateGeminiContent } from "@workers/shared/gemini-request";
import {
  type GroundedEvidenceBundleV1,
  GroundedEvidenceError,
  isGroundedEvidenceBundleV1,
} from "@workers/shared/grounded-evidence";
import { jsonResponse } from "@workers/shared/http";
import {
  assertGeneratedLanguage,
  LanguageGenerationError,
  shouldApplyLanguageGuardrail,
} from "@workers/shared/language-guardrail";
import { consumeLlmJobDelivery } from "@workers/shared/llm-jobs/delivery";
import { createDeepSearchOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import type {
  LlmJobDeliveryOutcome,
  LlmJobWriteGuard,
} from "@workers/shared/llm-jobs/types";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertDeepSearchMessage,
  type DeepSearchQueueMessage,
  llmJobQueueMessageSchema,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq, notInArray } from "drizzle-orm";
import { buildAnalysisReportManifestV2 } from "~/lib/analysis-report/normalization";
import {
  clampDeepSearchRounds,
  DEEP_SEARCH_FALLBACK_ROUND_SUMMARY,
  DEEP_SEARCH_FINAL_REPORT_MODEL,
  DEEP_SEARCH_MODEL,
} from "~/lib/constants/deep-search";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  deepSearchCitations,
  deepSearchReports,
  deepSearchRounds,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { getResponseText } from "~/lib/gemini/response";
import { isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getLanguageName } from "~/lib/i18n/language-names";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  completePersistedAnalysisReportUpgradeByJob,
  releaseFailedAnalysisReportUpgradeJob,
} from "~/lib/services/analysis-report-upgrade.server";
import {
  DEEP_SEARCH_ATTEMPT_BUDGET_MS,
  DeepSearchEvidenceValidationError,
  DeepSearchGroundingUnavailableError,
  type DeepSearchRoundResult,
  GeminiStructuredOutputError,
  generateDeepSearchReport,
  getRoundObjective,
  type RoundIntent,
  runDeepSearchRound,
  runDeepSearchRoundV3,
} from "./gemini-grounding";
import { resolveD1Changes, safeJson } from "./persistence-utils";

const DEEP_SEARCH_QUEUE_NAME = "polaris-deep-search-tasks";
const MAX_QUEUE_ATTEMPTS = 3;
const RETRY_DELAY_SECONDS = [15, 60] as const;
const ACTIVE_RUN_STALE_MS = DEEP_SEARCH_ATTEMPT_BUDGET_MS;
const DEEP_SEARCH_GUIDELINE_SEED_MAX_CHARS = 6_000;
const INSUFFICIENT_EVIDENCE_MARKER =
  "Not assessed — insufficient verified evidence.";
const REPORT_DISCLOSURE =
  "This output is informational and requires source verification and review by the licensed treating care team before any care decision.";
const DEFAULT_ROUND_SEQUENCE: readonly RoundIntent[] = [
  "broad",
  "deep_dive",
  "validation",
];
const GUIDELINE_SEEDED_ROUND_SEQUENCE: readonly RoundIntent[] = [
  "deep_dive",
  "validation",
];

function resolveSourceFreshness(
  publicationDate: string | null | undefined,
): "current" | "possibly_outdated" | "unknown" {
  if (!publicationDate) return "unknown";
  const publishedAt = Date.parse(publicationDate);
  if (Number.isNaN(publishedAt)) return "unknown";
  const ageMs = Date.now() - publishedAt;
  return ageMs > 36 * 30.4375 * 24 * 60 * 60 * 1000
    ? "possibly_outdated"
    : "current";
}

export type DeepSearchWorkerEnv = Env & {
  ANALYSIS_REPORT_V2_DEEP_SEARCH?: string;
  GROUNDED_EVIDENCE_V1_DEEP_SEARCH?: string;
  GEMINI_API_KEY?: string;
  DEEP_SEARCH_MODEL?: string;
  DEEP_SEARCH_FINAL_REPORT_MODEL?: string;
};

function computeRetryDelaySeconds(attempts: number): number {
  const delayIndex = Math.min(
    Math.max(attempts - 1, 0),
    RETRY_DELAY_SECONDS.length - 1,
  );
  return RETRY_DELAY_SECONDS[delayIndex] ?? RETRY_DELAY_SECONDS[0];
}

function resolveOptionalModel(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function resolveDeepSearchRoundModel(env: DeepSearchWorkerEnv): string {
  return resolveOptionalModel(env.DEEP_SEARCH_MODEL) ?? DEEP_SEARCH_MODEL;
}

function resolveDeepSearchFinalReportModel(env: DeepSearchWorkerEnv): string {
  return (
    resolveOptionalModel(env.DEEP_SEARCH_FINAL_REPORT_MODEL) ??
    DEEP_SEARCH_FINAL_REPORT_MODEL
  );
}

export default {
  async fetch(request: Request, _env: DeepSearchWorkerEnv) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return jsonResponse({ status: "ok" as const });
    }
    return Response.json({ code: "not_found" }, { status: 404 });
  },

  async queue(
    batch: MessageBatch<unknown>,
    env: DeepSearchWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "deep-search-worker",
      new Request("https://queue.internal"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "deep-search",
      logger: context.logger.child({ channel: "queue" }),
    });
    const db = getWorkerDb(env);

    for (const msg of batch.messages) {
      const canonical = llmJobQueueMessageSchema.safeParse(msg.body);
      if (canonical.success) {
        if (canonical.data.jobType !== "deep-search") {
          msg.ack();
          continue;
        }
        await consumeLlmJobDelivery(
          db,
          msg,
          canonical.data,
          {
            worker: "deep-search",
            leaseMs: ACTIVE_RUN_STALE_MS,
            retryDelaySeconds: RETRY_DELAY_SECONDS[0],
            owner: createDeepSearchOwnerTerminalizer(db),
            execute: (job, guard) =>
              execute(
                msg,
                assertDeepSearchMessage(safeParseObject(job.payload)),
                guard,
                job.leaseExpiresAt?.getTime(),
              ),
          },
          {
            metrics,
            logger: context.logger,
            requestId: context.requestId,
            traceId: canonical.data.traceId,
          },
        );
        continue;
      }
      const outcome = await execute(
        msg,
        assertDeepSearchMessage(msg.body),
        null,
      );
      await outcome.afterCommit?.();
      if (outcome.status === "retry")
        msg.retry({ delaySeconds: outcome.delaySeconds });
      else msg.ack();
    }

    async function execute(
      msg: Message<unknown>,
      payload: DeepSearchQueueMessage,
      canonicalGuard: LlmJobWriteGuard | null,
      deadlineAt = Date.now() + ACTIVE_RUN_STALE_MS,
    ): Promise<LlmJobDeliveryOutcome> {
      const startedAt = Date.now();
      try {
        await processDeepSearchTask(
          { ...context, executionGuard: canonicalGuard },
          payload,
          metrics,
          msg,
          deadlineAt,
          canonicalGuard?.attempt,
        );
        if (canonicalGuard) {
          const report = await db.query.deepSearchReports.findFirst({
            where: eq(deepSearchReports.id, payload.reportId),
          });
          if (report?.status !== "completed" || !report.fullReport)
            throw new DeepSearchWorkerError(
              "Deep-search report did not complete",
              true,
            );
        }
        return {
          status: "completed",
          afterCommit: async () => {
            metrics.queueJob({
              queue: DEEP_SEARCH_QUEUE_NAME,
              jobType: "deep-search",
              status: "succeeded",
              durationMs: Date.now() - startedAt,
              attempts: msg.attempts,
              traceId: payload.traceId,
              requestId: context.requestId,
            });
          },
        };
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        const retryable =
          error instanceof DeepSearchWorkerError
            ? error.retryable
            : isRetryableDeepSearchError(failure);
        context.logger.error("Deep search task failed", {
          reportId: payload.reportId,
          patientId: payload.patientId,
          error: failure.message,
          stack: failure.stack,
        });
        metrics.queueJob({
          queue: DEEP_SEARCH_QUEUE_NAME,
          jobType: "deep-search",
          status: "failed",
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId: payload.traceId,
          requestId: context.requestId,
          error: failure.message,
        });
        if (
          retryable &&
          (canonicalGuard?.attempt ?? msg.attempts) < MAX_QUEUE_ATTEMPTS
        ) {
          const retryDelaySeconds = computeRetryDelaySeconds(msg.attempts);
          context.logger.warn("Retrying deep search task after failure", {
            reportId: payload.reportId,
            patientId: payload.patientId,
            attempts: msg.attempts,
            retryDelaySeconds,
            error: failure.message,
          });
          return {
            status: "retry",
            code: failure.message,
            delaySeconds: retryDelaySeconds,
          };
        }
        return { status: "failed", code: failure.message };
      }
    }
  },

  async scheduled(
    event: ScheduledEvent,
    env: DeepSearchWorkerEnv,
    execution: ExecutionContext,
  ) {
    const queue = env.DEEP_SEARCH_QUEUE;
    if (!queue) {
      throw new Error("DEEP_SEARCH_QUEUE binding is not configured");
    }
    const context = createWorkerContext(
      "deep-search-worker",
      new Request("https://scheduled.internal/deep-search"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "deep-search",
      logger: context.logger.child({ channel: "scheduled" }),
    });
    const db = getWorkerDb(env);
    await recoverAndSweepLlmJobs(db, queue, {
      worker: "deep-search",
      ownerTerminalizer: createDeepSearchOwnerTerminalizer(db),
      nowMs: event.scheduledTime,
      metrics,
      requestId: context.requestId,
      traceId: context.traceId,
    });
  },
};

class DeepSearchWorkerError extends Error {
  retryable: boolean;

  constructor(
    message: string,
    retryable: boolean,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "DeepSearchWorkerError";
    this.retryable = retryable;
  }
}

async function processDeepSearchTask(
  context: WorkerContext<DeepSearchWorkerEnv>,
  message: DeepSearchQueueMessage,
  metrics: MetricsDispatcher,
  queueMessage: Message<unknown>,
  deadlineAt: number,
  canonicalAttempt?: number,
) {
  const messageAttempts = canonicalAttempt ?? queueMessage.attempts;
  const logger = context.logger.child({
    reportId: message.reportId,
    patientId: message.patientId,
    attempts: messageAttempts,
  });
  const taskStartedAt = context.now();
  const db = getWorkerDb(context.env, context.executionGuard);
  const now = new Date();

  let snapshot = message.snapshotId
    ? await loadSnapshotById(db, message.patientId, message.snapshotId)
    : null;

  const [existing] = await db
    .select({
      id: deepSearchReports.id,
      status: deepSearchReports.status,
      patientSnapshotId: deepSearchReports.patientSnapshotId,
      metadata: deepSearchReports.metadata,
      startedAt: deepSearchReports.startedAt,
      updatedAt: deepSearchReports.updatedAt,
      promptVersion: deepSearchReports.promptVersion,
      schemaVersion: deepSearchReports.schemaVersion,
    })
    .from(deepSearchReports)
    .where(
      and(
        eq(deepSearchReports.id, message.reportId),
        eq(deepSearchReports.patientId, message.patientId),
      ),
    )
    .limit(1);

  if (!existing) {
    throw new Error("Deep search report not found");
  }
  if (
    existing.promptVersion !== message.promptVersion ||
    existing.schemaVersion !== message.schemaVersion
  ) {
    throw new Error("Deep search message version does not match report");
  }

  if (!snapshot && existing.patientSnapshotId) {
    snapshot = await loadSnapshotById(
      db,
      message.patientId,
      existing.patientSnapshotId,
    );
  }

  const patientContext = snapshot?.summary ?? message.contextSummary ?? "";
  const userQueryHash = await sha256Hex(message.userQuery);

  logger.info("Received deep search task", {
    requestedRounds: message.totalRounds ?? null,
    userQueryHash: userQueryHash.slice(0, 12),
    userQueryChars: message.userQuery.length,
    contextChars: patientContext.length,
    biomarkerChars: message.biomarkerContext?.length ?? 0,
    queueTraceId: message.traceId,
    snapshotHash: snapshot?.inputHash,
    snapshotId:
      snapshot?.id ?? message.snapshotId ?? existing.patientSnapshotId,
    contextSource: snapshot ? "snapshot" : "message",
  });

  const existingMetadata = safeJson(existing.metadata);
  const lastCompletedTraceId =
    typeof existingMetadata?.lastCompletedTraceId === "string"
      ? existingMetadata.lastCompletedTraceId
      : null;

  if (
    existing.status === "completed" ||
    lastCompletedTraceId === message.traceId
  ) {
    logger.info("Skipping deep search task because report already completed", {
      previousStatus: existing.status,
      reportId: message.reportId,
      lastCompletedTraceId,
    });
    await recordDeepSearchReportLineage({
      completedRedelivery: true,
      db,
      patientId: message.patientId,
      contextHash: snapshot?.inputHash,
      reportId: message.reportId,
      logger,
    });
    return;
  }

  if (existing.status === "failed") {
    logger.info(
      "Skipping deep search task because report is terminally failed",
      {
        reportId: message.reportId,
      },
    );
    return;
  }

  if (!patientContext) {
    throw new Error("No patient context summary available for deep search");
  }

  const existingAttempts =
    typeof existingMetadata?.attempts === "number" &&
    Number.isFinite(existingMetadata.attempts)
      ? existingMetadata.attempts
      : 0;

  if (canonicalAttempt === undefined && existing.status === "processing") {
    const activeAgeMs = now.getTime() - existing.updatedAt.getTime();
    if (activeAgeMs < ACTIVE_RUN_STALE_MS) {
      logger.info(
        "Deferring duplicate delivery while deep-search run is active",
        {
          activeRunId: existingMetadata?.activeRunId ?? null,
          recordedAttempts: existingAttempts,
          messageAttempts,
          activeAgeMs,
        },
      );
      throw new DeepSearchWorkerError(
        "Deep-search report is already owned by an active run",
        true,
      );
    }
    logger.warn("Reclaiming stale deep-search run", {
      activeRunId: existingMetadata?.activeRunId ?? null,
      activeAgeMs,
      messageAttempts,
    });
  }

  if (canonicalAttempt === undefined && messageAttempts <= existingAttempts) {
    logger.info("Skipping duplicate queue message for in-flight report", {
      previousStatus: existing.status,
      recordedAttempts: existingAttempts,
      messageAttempts,
    });
    return;
  }

  const jobLanguage = normalizeQueueLanguage(message.language);
  const sanitizedMetadata = sanitizeReportMetadata(existingMetadata);
  const requestedRounds = clampDeepSearchRounds(message.totalRounds);
  const roundModel = resolveDeepSearchRoundModel(context.env);
  const finalReportModel = resolveDeepSearchFinalReportModel(context.env);
  const guidelineSeed = snapshot?.inputHash
    ? await loadGuidelineContextSeed({
        db,
        patientId: message.patientId,
        contextHash: snapshot.inputHash,
        language: jobLanguage,
      })
    : null;
  const guidelineSeedText = boundGuidelineSeedText(
    guidelineSeed
      ? [guidelineSeed.summary, guidelineSeed.analysis]
          .filter(Boolean)
          .join("\n\n")
      : null,
  );
  const roundSequence = resolveRoundSequence(
    Boolean(guidelineSeedText),
    requestedRounds,
  );
  const totalRounds = roundSequence.length;
  logger.info("Preparing deep search report", {
    totalRounds,
    requestedRounds,
    previousStatus: existing.status,
    guidelineSeedAnalysisRunId: guidelineSeed?.analysisRunId ?? null,
  });
  const nowIso = now.toISOString();
  const metadataBase = {
    ...sanitizedMetadata,
    queueTraceId: message.traceId,
    language: jobLanguage,
    roundModel,
    finalReportModel,
    attempts: messageAttempts,
    contextChars: patientContext.length,
    biomarkerChars: message.biomarkerContext?.length ?? 0,
    guidelineSeedAnalysisRunId: guidelineSeed?.analysisRunId ?? null,
    guidelineSeedChars: guidelineSeedText?.length ?? 0,
    updatedAt: nowIso,
  } satisfies Record<string, unknown>;
  const processingMetadata = {
    ...metadataBase,
    activeRunId: message.traceId,
    lastAttemptAt: nowIso,
    phase: "researching",
  };

  const claimResult = await db
    .update(deepSearchReports)
    .set({
      status: "processing",
      totalRounds,
      currentRound: 0,
      startedAt: existing.startedAt ?? now,
      updatedAt: now,
      completedAt: null,
      fullReport: null,
      citationCount: 0,
      metadata: JSON.stringify(processingMetadata),
      model: finalReportModel,
    })
    .where(
      and(
        eq(deepSearchReports.id, message.reportId),
        eq(deepSearchReports.patientId, message.patientId),
        eq(deepSearchReports.updatedAt, existing.updatedAt),
        eq(deepSearchReports.status, existing.status),
      ),
    );

  const claimChanges = resolveD1Changes(claimResult);
  if (claimChanges === 0) {
    logger.info("Skipping deep search task because report already claimed", {
      previousStatus: existing.status,
      recordedAttempts: existingAttempts,
      messageAttempts,
    });
    return;
  }

  if (existingAttempts > 0) {
    // Avoid mixing prior attempt rows/citations with new citation key ordering.
    await db
      .delete(deepSearchRounds)
      .where(eq(deepSearchRounds.reportId, message.reportId));
    await db
      .delete(deepSearchCitations)
      .where(eq(deepSearchCitations.reportId, message.reportId));
  }

  logger.debug("Report marked as processing", {
    totalRounds,
    startedAt: (existing.startedAt ?? now).toISOString(),
  });

  const roundResults: DeepSearchRoundResult[] = [];
  const groundedEvidenceBundles = readPersistedGroundedBundles(
    existingMetadata?.groundedEvidenceBundles,
  );
  let latestCitationDirectory: ReturnType<
    typeof buildCitationDirectory
  > | null = null;

  try {
    const client = createGeminiClient(context.env);
    for (let index = 0; index < totalRounds; index += 1) {
      const roundNumber = index + 1;
      const intent = resolveRoundIntent(roundNumber, roundSequence);
      const priorInsights = roundResults.map((round) => round.summary);
      const roundStartedAt = context.now();

      // Update current round before starting
      await db
        .update(deepSearchReports)
        .set({
          currentRound: roundNumber,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(deepSearchReports.id, message.reportId),
            eq(deepSearchReports.patientId, message.patientId),
          ),
        );

      logger.info("Running deep search round", {
        roundNumber,
        intent,
        priorInsightCount: priorInsights.length,
      });
      let result: DeepSearchRoundResult;
      try {
        const roundInput = {
          roundNumber,
          intent,
          userQuery: message.userQuery,
          patientContext,
          biomarkerContext: message.biomarkerContext,
          guidelineSeed: guidelineSeedText,
          priorInsights,
          language: jobLanguage,
          promptVersion: message.promptVersion,
        };
        result =
          context.env.GROUNDED_EVIDENCE_V1_DEEP_SEARCH === "true" &&
          message.promptVersion >= 3
            ? await runDeepSearchRoundV3(client, roundInput, {
                deadlineAt,
                model: roundModel,
                existingBundle: groundedEvidenceBundles[index] ?? null,
                onBundleCollected: async (bundle) => {
                  groundedEvidenceBundles[index] = bundle;
                  await db
                    .update(deepSearchReports)
                    .set({
                      metadata: JSON.stringify({
                        ...processingMetadata,
                        groundedEvidenceBundles,
                        groundingStatus: "collecting",
                      }),
                      updatedAt: new Date(),
                    })
                    .where(
                      and(
                        eq(deepSearchReports.id, message.reportId),
                        eq(deepSearchReports.patientId, message.patientId),
                      ),
                    );
                },
              })
            : await runDeepSearchRound(client, roundInput, {
                deadlineAt,
                model: roundModel,
              });
      } catch (error) {
        if (error instanceof DeepSearchGroundingUnavailableError) {
          logger.warn("Deep search round returned no verifiable grounding", {
            roundNumber,
            intent,
            rawResponseChars: error.rawResponse?.length ?? 0,
          });
        } else if (error instanceof GeminiStructuredOutputError) {
          logger.error("Gemini round output was not valid structured data", {
            roundNumber,
            intent,
            rawResponseChars: error.rawResponse?.length ?? 0,
          });
        }
        throw error;
      }
      roundResults.push(result);

      const summaryUsedFallback = isFallbackRoundSummary(result.summary);
      const roundDurationMs = context.now() - roundStartedAt;
      logger.info("Deep search round completed", {
        roundNumber,
        intent,
        summaryChars: result.summary?.length ?? 0,
        summaryUsedFallback,
        keyFindingCount: result.keyFindings.length,
        recommendationCount: result.recommendations.length,
        sourceCount: result.sources.length,
        roundDurationMs,
        queryUsedChars: result.queryUsed?.length ?? 0,
      });

      if (summaryUsedFallback) {
        logger.warn("Round summary is missing or insufficiently grounded", {
          roundNumber,
          rawResponseChars: result.rawResponse?.length ?? 0,
        });
      }

      latestCitationDirectory = buildCitationDirectory(roundResults);
      await persistRoundSummary(
        db,
        message.reportId,
        result,
        latestCitationDirectory.sourceIdToKey,
      );
      await persistCitations(
        db,
        message.reportId,
        latestCitationDirectory.citations,
      );
      await db
        .update(deepSearchReports)
        .set({
          citationCount: latestCitationDirectory.citations.length,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(deepSearchReports.id, message.reportId),
            eq(deepSearchReports.patientId, message.patientId),
          ),
        );
      logger.info("Persisted partial deep search rounds", {
        roundCount: roundResults.length,
        citationCount: latestCitationDirectory.citations.length,
      });
    }

    const citationDirectory =
      latestCitationDirectory ?? buildCitationDirectory(roundResults);

    // Update to final report generation stage
    await db
      .update(deepSearchReports)
      .set({
        currentRound: totalRounds,
        updatedAt: new Date(),
        metadata: JSON.stringify({
          ...processingMetadata,
          phase: "finalizing",
          finalizingAt: new Date().toISOString(),
          ...(groundedEvidenceBundles.length > 0
            ? {
                groundedEvidenceBundles,
                groundingStatus: "verified",
              }
            : {}),
        }),
      })
      .where(
        and(
          eq(deepSearchReports.id, message.reportId),
          eq(deepSearchReports.patientId, message.patientId),
        ),
      );

    logger.info("Generating final deep search report", {
      roundCount: roundResults.length,
      citationCount: citationDirectory.citations.length,
    });
    const finalReportInput = {
      userQuery: message.userQuery,
      patientContext,
      biomarkerContext: message.biomarkerContext,
      guidelineSeed: guidelineSeedText,
      language: jobLanguage,
      promptVersion: message.promptVersion,
      rounds: roundResults.map((round) => {
        const objective = getRoundObjective(round.intent);
        return {
          roundNumber: round.roundNumber,
          goalLabel: objective.label,
          summary: round.summary,
          summaryCitationKeys: round.summarySourceIds
            .map((id) =>
              citationDirectory.sourceIdToKey.get(
                buildRoundScopedSourceId(round.roundNumber, id),
              ),
            )
            .filter((key): key is string => Boolean(key)),
          assessmentStatus: round.assessmentStatus,
          keyFindings: round.keyFindings.map((finding) => ({
            statement: finding.statement,
            focus: finding.focus,
            assessmentStatus: finding.assessmentStatus,
            citationKeys: finding.sourceIds
              .map((id) =>
                citationDirectory.sourceIdToKey.get(
                  buildRoundScopedSourceId(round.roundNumber, id),
                ),
              )
              .filter((key): key is string => Boolean(key)),
          })),
          recommendations: round.recommendations.map((rec) => ({
            action: rec.action,
            assessmentStatus: rec.assessmentStatus,
            citationKeys: rec.sourceIds
              .map((id) =>
                citationDirectory.sourceIdToKey.get(
                  buildRoundScopedSourceId(round.roundNumber, id),
                ),
              )
              .filter((key): key is string => Boolean(key)),
          })),
          contradictions: round.contradictions.map((contradiction) => ({
            topic: contradiction.topic,
            statement: contradiction.statement,
            assessmentStatus: contradiction.assessmentStatus,
            citationKeys: contradiction.sourceIds
              .map((id) =>
                citationDirectory.sourceIdToKey.get(
                  buildRoundScopedSourceId(round.roundNumber, id),
                ),
              )
              .filter((key): key is string => Boolean(key)),
          })),
        };
      }),
      citations: citationDirectory.citations.map((citation) => ({
        citationKey: citation.citationKey,
        title: citation.title,
        url: citation.url ?? undefined,
        summary: citation.summary ?? undefined,
        publicationDate: citation.publicationDate ?? undefined,
        authors: citation.authors ?? undefined,
      })),
    } satisfies Parameters<typeof generateDeepSearchReport>[1];
    const reportEvidenceByCitationKey =
      buildReportEvidenceByCitationKey(finalReportInput);
    if (reportEvidenceByCitationKey.size === 0) {
      throw new DeepSearchEvidenceValidationError(
        "Deep search rounds produced no citable report evidence",
        null,
      );
    }
    const useGroundedEvidenceV1 =
      context.env.GROUNDED_EVIDENCE_V1_DEEP_SEARCH === "true" &&
      message.promptVersion >= 3;
    let finalReport: string;
    let finalReportSource: string;
    if (useGroundedEvidenceV1) {
      finalReport = buildVerifiedEvidenceReport(finalReportInput);
      finalReportSource = "grounded_claims_v1";
    } else {
      const generatedReport = await generateDeepSearchReport(
        client,
        finalReportInput,
        { model: finalReportModel, deadlineAt },
      );
      const translatedReport = await applyFinalReportLanguageGuardrail(
        client,
        {
          traceId: message.traceId,
          expectedLanguage: jobLanguage,
          deadlineAt,
        },
        generatedReport,
        finalReportModel,
        logger,
        metrics,
        context.requestId,
      );
      finalReport = stripDeepSearchFinalReportPreamble(
        translatedReport,
        message.promptVersion,
      );
      finalReportSource = "generated";
    }
    if (
      !validateDeepSearchReportCitations(
        finalReport,
        reportEvidenceByCitationKey,
        jobLanguage,
        message.promptVersion,
      )
    ) {
      const verifiedEvidenceReport =
        buildVerifiedEvidenceReport(finalReportInput);
      if (
        !validateDeepSearchReportCitations(
          verifiedEvidenceReport,
          reportEvidenceByCitationKey,
          jobLanguage,
          message.promptVersion,
        )
      ) {
        throw new DeepSearchEvidenceValidationError(
          "Deep search final report failed citation validation",
          finalReport,
        );
      }
      logger.warn(
        "Generated synthesis failed citation validation; using verified evidence report",
        {
          generatedReportChars: finalReport.length,
          verifiedReportChars: verifiedEvidenceReport.length,
        },
      );
      finalReport = verifiedEvidenceReport;
      finalReportSource = "verified_evidence_fallback";
    }

    const completedAt = new Date();
    const externalSourcesWithKeys = citationDirectory.citations.flatMap(
      (citation, index) => {
        if (!citation.url) return [];
        try {
          const url = new URL(citation.url);
          if (url.protocol !== "https:") return [];
        } catch {
          return [];
        }
        return [
          {
            citationKey: citation.citationKey,
            source: {
              id: `external:${index + 1}`,
              type: "external" as const,
              title: citation.title,
              date: citation.publicationDate ?? null,
              freshness: resolveSourceFreshness(citation.publicationDate),
              url: citation.url,
            },
          },
        ];
      },
    );
    const manifestSources = [
      {
        id: "patient:1" as const,
        type: "patient" as const,
        title: "Governed patient snapshot",
        date: snapshot?.generatedAt?.toISOString() ?? null,
        freshness: "current" as const,
      },
      ...externalSourcesWithKeys.map((entry) => entry.source),
    ];
    const sourceIdByCitationKey = new Map(
      externalSourcesWithKeys.map((entry) => [
        entry.citationKey,
        entry.source.id,
      ]),
    );
    const assessedFindings = roundResults.flatMap((round) =>
      round.keyFindings
        .filter((finding) => finding.assessmentStatus === "assessed")
        .map((finding) => ({
          statement: finding.statement,
          priority: "standard" as const,
          certainty: "moderate" as const,
          evidenceRefs: finding.sourceIds.flatMap((id) => {
            const citationKey = citationDirectory.sourceIdToKey.get(
              buildRoundScopedSourceId(round.roundNumber, id),
            );
            const sourceId = citationKey
              ? sourceIdByCitationKey.get(citationKey)
              : null;
            return sourceId ? [sourceId] : [];
          }),
        })),
    );
    const manifestBottomLine =
      assessedFindings[0]?.statement ??
      roundResults.find(
        (round) =>
          round.assessmentStatus === "assessed" &&
          round.summarySourceIds.length > 0,
      )?.summary ??
      roundResults
        .flatMap((round) => round.recommendations)
        .find(
          (recommendation) =>
            recommendation.assessmentStatus === "assessed" &&
            recommendation.sourceIds.length > 0,
        )?.action;
    if (!manifestBottomLine) {
      throw new DeepSearchEvidenceValidationError(
        "Deep search rounds produced no assessed overview statement",
        null,
      );
    }
    const unresolvedQuestions = roundResults.flatMap((round) =>
      round.keyFindings
        .filter((finding) => finding.assessmentStatus !== "assessed")
        .map((finding) => ({
          title: finding.statement,
          details: finding.statement,
          priority: "standard" as const,
          evidenceRefs: [
            "patient:1",
            ...finding.sourceIds.flatMap((id) => {
              const citationKey = citationDirectory.sourceIdToKey.get(
                buildRoundScopedSourceId(round.roundNumber, id),
              );
              const sourceId = citationKey
                ? sourceIdByCitationKey.get(citationKey)
                : null;
              return sourceId ? [sourceId] : [];
            }),
          ],
        })),
    );
    const contradictions = roundResults.flatMap((round) =>
      round.contradictions.map((contradiction) => ({
        topic: contradiction.topic,
        statement: contradiction.statement,
        evidenceRefs: contradiction.sourceIds.flatMap((id) => {
          const citationKey = citationDirectory.sourceIdToKey.get(
            buildRoundScopedSourceId(round.roundNumber, id),
          );
          const sourceId = citationKey
            ? sourceIdByCitationKey.get(citationKey)
            : null;
          return sourceId ? [sourceId] : [];
        }),
      })),
    );
    const reportManifest =
      message.schemaVersion === 2
        ? await buildAnalysisReportManifestV2({
            engine: "deep_search",
            versions: {
              promptVersion: message.promptVersion,
              schemaVersion: message.schemaVersion,
            },
            audience: "patient",
            language: jobLanguage,
            generatedAt: completedAt,
            inputSnapshotIdentity:
              snapshot?.inputHash ?? `${message.reportId}:${message.traceId}`,
            assessmentStatus: "assessed",
            bottomLine: manifestBottomLine,
            keyFindings: assessedFindings.slice(0, 20),
            dataGaps: unresolvedQuestions.slice(0, 20),
            discussionItems: [
              {
                question:
                  "Which cited findings apply to this patient's documented context?",
                priority: "high",
                evidenceRefs: manifestSources.map((source) => source.id),
              },
              {
                question:
                  "Which contradictions or stale sources should be resolved before a care discussion?",
                priority: "high",
                evidenceRefs: manifestSources
                  .filter((source) => source.type === "external")
                  .map((source) => source.id),
              },
            ],
            limitations: [
              REPORT_DISCLOSURE,
              "External evidence may be incomplete, contradictory, or updated after generation.",
            ],
            sources: manifestSources,
          })
        : null;
    await db
      .update(deepSearchReports)
      .set({
        status: "completed",
        currentRound: totalRounds,
        citationCount: citationDirectory.citations.length,
        fullReport: finalReport,
        reportManifest: reportManifest ? JSON.stringify(reportManifest) : null,
        completedAt,
        updatedAt: completedAt,
        metadata: JSON.stringify({
          ...metadataBase,
          completedAt: completedAt.toISOString(),
          assessmentStatus: "assessed",
          finalReportSource,
          lastRoundCount: roundResults.length,
          lastCompletedTraceId: message.traceId,
          topFindings: assessedFindings.slice(0, 20),
          contradictions: contradictions.slice(0, 20),
          unresolvedQuestions: unresolvedQuestions.slice(0, 20),
          researchCoverage: {
            rounds: roundResults.length,
            citations: citationDirectory.citations.length,
          },
          ...(groundedEvidenceBundles.length > 0
            ? {
                groundedEvidenceBundles,
                groundingStatus: "verified",
                sourceDirectory: manifestSources
                  .filter((source) => source.type === "external")
                  .map((source) => ({
                    id: source.id,
                    title: source.title,
                    url: source.url,
                  })),
                claimReferences: assessedFindings.map((finding, index) => ({
                  claimId: `claim:${index + 1}`,
                  sourceRefs: finding.evidenceRefs.filter((reference) =>
                    reference.startsWith("external:"),
                  ),
                })),
              }
            : {}),
        }),
      })
      .where(
        and(
          eq(deepSearchReports.id, message.reportId),
          eq(deepSearchReports.patientId, message.patientId),
        ),
      );

    await recordDeepSearchReportLineage({
      db,
      patientId: message.patientId,
      contextHash: snapshot?.inputHash,
      reportId: message.reportId,
      logger,
    });

    // Finalize payment - confirm credit usage on success
    await completePersistedAnalysisReportUpgradeByJob({
      database: db,
      engine: "deep_search",
      jobId: message.reportId,
      generatedVersions: {
        promptVersion: message.promptVersion ?? 1,
        schemaVersion: message.schemaVersion ?? 1,
      },
      completedAt: completedAt.toISOString(),
    });
    if (!context.executionGuard)
      await finalizeJobPayment(db, message.reportId, "deep_search", true);

    await enqueueReportPdfJob({
      queue: context.bindings.queues.pdf,
      logger,
      reportType: "deep-search",
      reportId: message.reportId,
      patientId: message.patientId,
      language: message.language,
      traceId: message.traceId,
      metadata: {
        totalRounds,
        citationCount: citationDirectory.citations.length,
      },
    });

    logger.info("Deep search report completed", {
      totalRounds: roundResults.length,
      citationCount: citationDirectory.citations.length,
      durationMs: context.now() - taskStartedAt,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    const publicFailure = getPublicDeepSearchFailure(failure);
    const retryable =
      isRetryableDeepSearchError(failure) &&
      messageAttempts < MAX_QUEUE_ATTEMPTS;
    logger.error("Deep search report failed", {
      error: failure.message,
      stack: failure.stack,
      roundCount: roundResults.length,
      retryable,
    });
    const failureTime = new Date();
    const failedCitationDirectory =
      latestCitationDirectory ??
      (roundResults.length > 0 ? buildCitationDirectory(roundResults) : null);
    const failedCitationCount = failedCitationDirectory?.citations.length ?? 0;
    await db
      .update(deepSearchReports)
      .set({
        status: retryable ? "queued" : "failed",
        currentRound: roundResults.length,
        citationCount: failedCitationCount,
        completedAt: retryable ? null : failureTime,
        updatedAt: failureTime,
        metadata: JSON.stringify({
          ...metadataBase,
          error: publicFailure.message,
          failureCode: publicFailure.code,
          failedAt: failureTime.toISOString(),
          lastFailedTraceId: message.traceId,
          lastRoundCount: roundResults.length,
          ...(groundedEvidenceBundles.length > 0
            ? { groundedEvidenceBundles, groundingStatus: "failed" }
            : {}),
        }),
      })
      .where(
        and(
          eq(deepSearchReports.id, message.reportId),
          eq(deepSearchReports.patientId, message.patientId),
        ),
      );

    if (!retryable) {
      // Finalize payment - refund credit on terminal failure.
      if (!context.executionGuard)
        await finalizeJobPayment(db, message.reportId, "deep_search", false);
      await releaseFailedAnalysisReportUpgradeJob({
        database: db,
        engine: "deep_search",
        jobId: message.reportId,
        error: failure.message,
      });
    }

    throw new DeepSearchWorkerError(failure.message, retryable, {
      cause: failure,
    });
  }
}

async function loadSnapshotById(
  db: ReturnType<typeof getWorkerDb>,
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

export function resolveRoundSequence(
  hasGuidelineSeed: boolean,
  requestedRounds = DEFAULT_ROUND_SEQUENCE.length,
): RoundIntent[] {
  if (hasGuidelineSeed) {
    return GUIDELINE_SEEDED_ROUND_SEQUENCE.slice(
      0,
      Math.min(requestedRounds, GUIDELINE_SEEDED_ROUND_SEQUENCE.length),
    );
  }

  return DEFAULT_ROUND_SEQUENCE.slice(
    0,
    Math.min(requestedRounds, DEFAULT_ROUND_SEQUENCE.length),
  );
}

function resolveRoundIntent(
  roundNumber: number,
  roundSequence: readonly RoundIntent[] = DEFAULT_ROUND_SEQUENCE,
): RoundIntent {
  return roundSequence[roundNumber - 1] ?? "validation";
}

function boundGuidelineSeedText(value: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (trimmed.length <= DEEP_SEARCH_GUIDELINE_SEED_MAX_CHARS) return trimmed;
  return trimmed.slice(0, DEEP_SEARCH_GUIDELINE_SEED_MAX_CHARS);
}

async function recordDeepSearchReportLineage(input: {
  db: ReturnType<typeof getWorkerDb>;
  patientId: string;
  contextHash: string | null | undefined;
  reportId: string;
  completedRedelivery?: boolean;
  logger: WorkerContext<DeepSearchWorkerEnv>["logger"];
}): Promise<void> {
  if (!input.contextHash) {
    input.logger.warn("Analysis source manifest unavailable", {
      analysisType: "deep_search_report",
    });
    return;
  }

  try {
    await recordExecutionAnalysisLineage({
      db: input.db,
      patientId: input.patientId,
      contextHash: input.contextHash,
      analysisType: "deep_search_report",
      analysisRunId: input.reportId,
      executionId: input.reportId,
      completedRedelivery: input.completedRedelivery,
    });
  } catch (error) {
    const lineageError =
      error instanceof Error ? error : new Error(String(error));
    input.logger.warn("Failed to record deep search lineage", {
      error: lineageError.message,
      contextHash: input.contextHash,
    });
  }
}

function createGeminiClient(env: DeepSearchWorkerEnv): {
  google: GoogleGenAI;
  apiKey: string;
} {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured for deep search worker");
  }
  const google = new GoogleGenAI({ apiKey });
  return { google, apiKey };
}

async function applyFinalReportLanguageGuardrail(
  client: { google: GoogleGenAI },
  input: {
    traceId: string;
    expectedLanguage: LanguageCode;
    deadlineAt: number;
  },
  report: string,
  model: string,
  logger: WorkerContext<DeepSearchWorkerEnv>["logger"],
  metrics: MetricsDispatcher,
  requestId: string,
): Promise<string> {
  const decision = shouldApplyLanguageGuardrail(report, input.expectedLanguage);
  if (!decision.apply) {
    return report;
  }

  logger.warn("Deep search final report language mismatch detected", {
    expectedLanguage: input.expectedLanguage,
    reason: decision.reason,
  });

  metrics.record("language.guardrail.triggered", {
    dims: {
      worker: "deep-search",
      artifact: "final-report",
      expectedLanguage: input.expectedLanguage,
      reason: decision.reason,
      action: "translate",
    },
    traceId: input.traceId,
    requestId,
  });

  const translationStartedAt = Date.now();
  try {
    const translated = await translateMarkdownReport(
      client,
      report,
      input.expectedLanguage,
      model,
      input.deadlineAt,
    );
    assertGeneratedLanguage(
      translated,
      input.expectedLanguage,
      "deep-search-report",
    );
    metrics.record("language.guardrail.corrected", {
      dims: {
        worker: "deep-search",
        artifact: "final-report",
        expectedLanguage: input.expectedLanguage,
        action: "translate",
      },
      values: {
        durationMs: Date.now() - translationStartedAt,
      },
      traceId: input.traceId,
      requestId,
    });
    return translated;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.warn("Deep search language guardrail translation failed", {
      expectedLanguage: input.expectedLanguage,
      error: failure.message,
    });
    metrics.record("language.guardrail.failed", {
      dims: {
        worker: "deep-search",
        artifact: "final-report",
        expectedLanguage: input.expectedLanguage,
        action: "translate",
      },
      traceId: input.traceId,
      requestId,
      error: failure.message,
    });
    if (failure instanceof LanguageGenerationError) throw failure;
    throw new LanguageGenerationError(
      input.expectedLanguage,
      "deep-search-report",
      decision.reason,
    );
  }
}

export async function translateMarkdownReport(
  client: { google: GoogleGenAI },
  report: string,
  language: LanguageCode,
  model: string,
  deadlineAt: number,
): Promise<string> {
  const languageName = getLanguageName(language);
  const prompt = [
    `Translate the following Markdown report to ${languageName}.`,
    "",
    "Rules:",
    "- Preserve Markdown structure and formatting.",
    "- Translate headings while preserving their Markdown levels and numbering.",
    "- Preserve citation keys like [1], [2][3] exactly.",
    "- Translate diagnoses, staging, treatments, headings, and explanations; preserve only immutable identifiers, codes, citation keys, and verbatim source quotations.",
    "- Output ONLY the translated Markdown. Do not add commentary.",
    "",
    "Report:",
    report,
  ].join("\n");

  const response = await generateGeminiContent(
    client.google.models,
    {
      model,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        maxOutputTokens: 65536,
        tools: [{ googleSearch: {} }],
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MEDIUM,
        },
      },
    },
    deadlineAt,
  );

  const text = getResponseText(response);
  if (text) {
    return text.trim();
  }

  throw new Error("Gemini did not return translated content");
}

type CitationRecord = {
  id: string;
  citationKey: string;
  title: string;
  url?: string | null;
  summary?: string | null;
  publicationDate?: string | null;
  accessedAt?: Date | null;
  authors?: string[];
};

export function buildRoundScopedSourceId(
  roundNumber: number,
  sourceId: string,
) {
  return `r${roundNumber}:${sourceId}`;
}

export function buildCitationDirectory(rounds: DeepSearchRoundResult[]) {
  const identityMap = new Map<string, string>();
  const sourceIdToKey = new Map<string, string>();
  const citations: CitationRecord[] = [];

  for (const round of rounds) {
    for (const source of round.sources) {
      const trustedUrl = normaliseTrustedProviderSourceUrl(source);
      if (!trustedUrl) {
        continue;
      }
      const identity = trustedUrl.toLowerCase();
      let citationKey = identity ? identityMap.get(identity) : undefined;
      if (!citationKey) {
        citationKey = `[${citations.length + 1}]`;
        citations.push({
          id: crypto.randomUUID(),
          citationKey,
          title: source.title.trim() || new URL(trustedUrl).hostname,
          url: trustedUrl,
          summary: source.snippet ?? null,
          publicationDate: source.publicationDate ?? null,
          accessedAt: parseDate(source.accessedAt),
          authors: source.authors,
        });
        if (identity) {
          identityMap.set(identity, citationKey);
        }
      }
      // Source IDs are reused per round (s1, s2, ...). Scope them per-round so
      // citations can't silently point at a different round's sources.
      sourceIdToKey.set(
        buildRoundScopedSourceId(round.roundNumber, source.id),
        citationKey,
      );
    }
  }

  return { citations, sourceIdToKey };
}

function normaliseTrustedProviderSourceUrl(
  source: DeepSearchRoundResult["sources"][0],
): string | null {
  if (
    source.provenance !== "provider_grounding" ||
    !Number.isInteger(source.providerChunkIndex) ||
    source.providerChunkIndex < 0
  ) {
    return null;
  }
  try {
    const url = new URL(source.url.trim());
    if (
      (url.protocol !== "https:" && url.protocol !== "http:") ||
      url.username ||
      url.password
    ) {
      return null;
    }
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

async function persistRoundSummary(
  db: ReturnType<typeof getWorkerDb>,
  reportId: string,
  round: DeepSearchRoundResult,
  sourceIdToKey: Map<string, string>,
) {
  const now = new Date();
  const keyFindings = round.keyFindings.map((finding) => ({
    statement: finding.statement,
    rationale:
      finding.assessmentStatus === "assessed" ? finding.rationale : undefined,
    focus: finding.focus ?? undefined,
    assessmentStatus: finding.assessmentStatus,
    citationKeys:
      finding.assessmentStatus === "assessed"
        ? finding.sourceIds
            .map((id) =>
              sourceIdToKey.get(
                buildRoundScopedSourceId(round.roundNumber, id),
              ),
            )
            .filter((key): key is string => Boolean(key))
        : [],
  }));
  const recommendations = round.recommendations.map((rec) => ({
    action: rec.action,
    assessmentStatus: rec.assessmentStatus,
    citationKeys:
      rec.assessmentStatus === "assessed"
        ? rec.sourceIds
            .map((id) =>
              sourceIdToKey.get(
                buildRoundScopedSourceId(round.roundNumber, id),
              ),
            )
            .filter((key): key is string => Boolean(key))
        : [],
  }));
  const contradictions = round.contradictions.map((contradiction) => ({
    topic: contradiction.topic,
    statement: contradiction.statement,
    assessmentStatus: contradiction.assessmentStatus,
    citationKeys: contradiction.sourceIds
      .map((id) =>
        sourceIdToKey.get(buildRoundScopedSourceId(round.roundNumber, id)),
      )
      .filter((key): key is string => Boolean(key)),
  }));
  const summaryCitationKeys = round.summarySourceIds
    .map((id) =>
      sourceIdToKey.get(buildRoundScopedSourceId(round.roundNumber, id)),
    )
    .filter((key): key is string => Boolean(key));
  const summaryAssessmentStatus =
    summaryCitationKeys.length > 0
      ? "assessed"
      : round.assessmentStatus === "not_assessed"
        ? "not_assessed"
        : "insufficient_evidence";
  const summaryWithCitations =
    summaryCitationKeys.length > 0
      ? `${round.summary.trim()} Sources: ${summaryCitationKeys.join("")}`
      : INSUFFICIENT_EVIDENCE_MARKER;

  const row = {
    id: crypto.randomUUID(),
    reportId,
    roundNumber: round.roundNumber,
    queryUsed: round.queryUsed,
    findingsSummary: summaryWithCitations,
    searchResults: JSON.stringify({
      assessmentStatus: round.assessmentStatus,
      summaryAssessmentStatus,
      summaryCitationKeys,
      keyFindings,
      recommendations,
      contradictions,
    }),
    rawResponse: round.rawResponse,
    sourceCount: round.sources.length,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await db
    .insert(deepSearchRounds)
    .values(row)
    .onConflictDoUpdate({
      target: [deepSearchRounds.reportId, deepSearchRounds.roundNumber],
      set: {
        queryUsed: row.queryUsed,
        findingsSummary: row.findingsSummary,
        searchResults: row.searchResults,
        rawResponse: row.rawResponse,
        sourceCount: row.sourceCount,
        updatedAt: now,
      },
    });
}

async function persistCitations(
  db: ReturnType<typeof getWorkerDb>,
  reportId: string,
  citations: CitationRecord[],
) {
  const now = new Date();
  const citationKeys = citations.map((citation) => citation.citationKey);

  if (citations.length === 0) {
    await db
      .delete(deepSearchCitations)
      .where(eq(deepSearchCitations.reportId, reportId));
    return;
  }

  const upserts = citations.map((citation) => {
    const row = {
      id: crypto.randomUUID(),
      reportId,
      citationKey: citation.citationKey,
      sourceTitle: citation.title,
      sourceUrl: citation.url ?? null,
      publicationDate: citation.publicationDate,
      authors: citation.authors ? JSON.stringify(citation.authors) : null,
      accessedAt: citation.accessedAt ?? null,
      createdAt: now,
      updatedAt: now,
    };

    return db
      .insert(deepSearchCitations)
      .values(row)
      .onConflictDoUpdate({
        target: [deepSearchCitations.reportId, deepSearchCitations.citationKey],
        set: {
          sourceTitle: row.sourceTitle,
          sourceUrl: row.sourceUrl,
          publicationDate: row.publicationDate,
          authors: row.authors,
          accessedAt: row.accessedAt,
          updatedAt: now,
        },
      });
  });

  // Best-effort cleanup after upserts so we avoid wiping citations if a later
  // insert fails. Upserts are durable before stale citations are removed.
  const deleteStale = db
    .delete(deepSearchCitations)
    .where(
      and(
        eq(deepSearchCitations.reportId, reportId),
        notInArray(deepSearchCitations.citationKey, citationKeys),
      ),
    );

  const [firstUpsert, ...restUpserts] = upserts;
  if (!firstUpsert) {
    return;
  }

  await firstUpsert;
  for (const upsert of restUpserts) await upsert;
  await deleteStale;
}

function sanitizeReportMetadata(
  input: Record<string, unknown> | null | undefined,
) {
  if (!input || typeof input !== "object") {
    return {} as Record<string, unknown>;
  }
  const metadata: Record<string, unknown> = { ...input };
  delete metadata.activeRunId;
  delete metadata.lastAttemptAt;
  delete metadata.error;
  delete metadata.failureCode;
  delete metadata.failedAt;
  delete metadata.lastFailedTraceId;
  return metadata;
}

function stripDeepSearchFinalReportPreamble(
  report: string,
  promptVersion = 3,
): string {
  const trimmed = report.trimStart();
  const expectedStart = getDeepSearchDeterministicCopy("en", promptVersion)
    .headings[0];
  const markerIndex = trimmed.indexOf(expectedStart);
  if (markerIndex > 0) {
    return trimmed.slice(markerIndex).trimStart();
  }
  return trimmed;
}

function buildReportEvidenceByCitationKey(
  input: Parameters<typeof generateDeepSearchReport>[1],
): Map<string, string[]> {
  const evidenceByCitationKey = new Map<string, string[]>();
  const addEvidence = (text: string, citationKeys: string[]) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    for (const citationKey of citationKeys) {
      const evidence = evidenceByCitationKey.get(citationKey) ?? [];
      if (!evidence.includes(trimmed)) {
        evidence.push(trimmed);
      }
      evidenceByCitationKey.set(citationKey, evidence);
    }
  };

  for (const round of input.rounds) {
    if (round.assessmentStatus === "assessed") {
      addEvidence(round.summary, round.summaryCitationKeys);
    }
    for (const finding of round.keyFindings) {
      if (finding.assessmentStatus === "assessed") {
        addEvidence(finding.statement, finding.citationKeys);
      }
    }
    for (const recommendation of round.recommendations) {
      if (recommendation.assessmentStatus === "assessed") {
        addEvidence(recommendation.action, recommendation.citationKeys);
      }
    }
  }

  return evidenceByCitationKey;
}

export function validateDeepSearchReportCitations(
  report: string,
  evidenceByCitationKey: ReadonlyMap<string, readonly string[]>,
  language: LanguageCode = "en",
  promptVersion = 3,
): boolean {
  const allowed = new Set(evidenceByCitationKey.keys());
  if (allowed.size === 0 || /https?:\/\//i.test(report)) {
    return false;
  }

  const copy = getDeepSearchDeterministicCopy(language, promptVersion);
  const requiredHeadings = copy.headings;
  const actualHeadings = report.match(/^## .+$/gm) ?? [];
  const optionalEmptySections = promptVersion >= 5;
  const actualHeadingIndexes = actualHeadings.map((heading) =>
    requiredHeadings.indexOf(heading),
  );
  const hasValidHeadingSequence = optionalEmptySections
    ? actualHeadings[0] === requiredHeadings[0] &&
      actualHeadingIndexes.every(
        (headingIndex, index) =>
          headingIndex >= 0 &&
          (index === 0 ||
            headingIndex > (actualHeadingIndexes[index - 1] ?? -1)),
      )
    : actualHeadings.length === requiredHeadings.length &&
      actualHeadings.every(
        (heading, index) => heading === requiredHeadings[index],
      );
  if (!hasValidHeadingSequence) {
    return false;
  }

  const numericReferences = report.match(/\[\d+\]/g) ?? [];
  if (numericReferences.some((reference) => !allowed.has(reference))) {
    return false;
  }

  let currentSection: string | null = null;
  let groundedEvidenceLineCount = 0;
  const contentCountBySection = new Map<string, number>();
  for (const rawLine of report.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    if (requiredHeadings.includes(line)) {
      currentSection = line;
      contentCountBySection.set(line, 0);
      continue;
    }
    if (!currentSection || line.startsWith("#")) {
      return false;
    }

    const normalisedLine = normaliseReportEvidenceText(line);
    const isAssessmentMarker =
      normalisedLine === normaliseReportEvidenceText(copy.notAssessed);
    const isDisclosure =
      normalisedLine === normaliseReportEvidenceText(copy.disclosure);
    const isLabel = /^\*{0,2}key takeaways:?\*{0,2}$/i.test(line);
    const lineCitationKeys = [...allowed].filter((key) => line.includes(key));
    const matchesGroundedEvidence = lineCitationKeys.some((citationKey) =>
      (evidenceByCitationKey.get(citationKey) ?? []).some(
        (evidence) => normaliseReportEvidenceText(evidence) === normalisedLine,
      ),
    );
    if (
      !isAssessmentMarker &&
      !isDisclosure &&
      !isLabel &&
      !matchesGroundedEvidence
    ) {
      return false;
    }
    if (matchesGroundedEvidence) {
      groundedEvidenceLineCount += 1;
    }
    contentCountBySection.set(
      currentSection,
      (contentCountBySection.get(currentSection) ?? 0) + 1,
    );
  }

  return (
    groundedEvidenceLineCount > 0 &&
    actualHeadings.every(
      (heading) => (contentCountBySection.get(heading) ?? 0) > 0,
    )
  );
}

export function buildVerifiedEvidenceReport(
  input: Parameters<typeof generateDeepSearchReport>[1],
): string {
  const copy = getDeepSearchDeterministicCopy(
    isLanguageCode(input.language) ? input.language : "en",
    input.promptVersion ?? 3,
  );
  const readableReport = (input.promptVersion ?? 3) >= 4;
  const omitEmptyOptionalSections = (input.promptVersion ?? 3) >= 5;
  const globallySeenClaims = new Set<string>();
  const evidenceLine = (text: string, citationKeys: string[]) => {
    const trimmed = text.replace(/\s+/gu, " ").trim();
    const keys = [...new Set(citationKeys)];
    if (
      !trimmed ||
      keys.length === 0 ||
      /https?:\/\//i.test(trimmed) ||
      /\[\d+\]/.test(trimmed)
    ) {
      return null;
    }
    return `- ${trimmed} ${keys.join("")}`;
  };
  const assessedLines = (
    items: Array<{
      text: string;
      assessmentStatus: string;
      citationKeys: string[];
    }>,
    limit = Number.POSITIVE_INFINITY,
  ) => {
    const seen = new Set<string>();
    return items.flatMap((item) => {
      if (item.assessmentStatus !== "assessed") return [];
      const line = evidenceLine(item.text, item.citationKeys);
      const claimKey = normaliseReportEvidenceText(item.text);
      if (
        !line ||
        seen.has(line) ||
        (readableReport && globallySeenClaims.has(claimKey)) ||
        seen.size >= limit
      ) {
        return [];
      }
      seen.add(line);
      if (readableReport) globallySeenClaims.add(claimKey);
      return line ? [line] : [];
    });
  };
  const section = (heading: string, lines: string[], required = false) => {
    if (omitEmptyOptionalSections && !required && lines.length === 0) {
      return [];
    }
    return [heading, ...(lines.length > 0 ? lines : [copy.notAssessed])];
  };

  const summaries = assessedLines(
    input.rounds.map((round) => ({
      text: round.summary,
      assessmentStatus: round.assessmentStatus,
      citationKeys: round.summaryCitationKeys,
    })),
    readableReport ? 2 : Number.POSITIVE_INFINITY,
  );
  const findingItems = input.rounds.flatMap((round) =>
    round.keyFindings.map((finding) => ({
      text: finding.statement,
      focus: finding.focus,
      assessmentStatus: finding.assessmentStatus,
      citationKeys: finding.citationKeys,
    })),
  );
  const optionTopics = [
    "treatment_alternative",
    "emerging_therapy",
    "guideline",
    "resistance",
  ];
  const treatmentOptions = assessedLines(
    findingItems.filter((finding) =>
      optionTopics.includes(finding.focus ?? ""),
    ),
    readableReport ? 5 : Number.POSITIVE_INFINITY,
  );
  const findings = assessedLines(
    readableReport
      ? findingItems.filter(
          (finding) =>
            finding.focus !== "trial" &&
            !optionTopics.includes(finding.focus ?? ""),
        )
      : findingItems,
    readableReport ? 5 : Number.POSITIVE_INFINITY,
  );
  const trials = assessedLines(
    findingItems.filter((finding) => finding.focus === "trial"),
    readableReport ? 4 : Number.POSITIVE_INFINITY,
  );
  const recommendations = assessedLines(
    input.rounds.flatMap((round) =>
      round.recommendations.map((recommendation) => ({
        text: recommendation.action,
        assessmentStatus: recommendation.assessmentStatus,
        citationKeys: recommendation.citationKeys,
      })),
    ),
    readableReport ? 5 : Number.POSITIVE_INFINITY,
  );

  return [
    ...section(copy.headings[0], summaries, true),
    ...section(copy.headings[1], treatmentOptions),
    ...section(copy.headings[2], findings),
    ...section(copy.headings[3], trials),
    ...section(copy.headings[4], recommendations),
    copy.disclosure,
  ].join("\n");
}

function getDeepSearchDeterministicCopy(
  language: LanguageCode,
  promptVersion = 3,
) {
  if (language === "en") {
    return {
      headings: (promptVersion >= 4
        ? [
            "## What the research found",
            "## Options and trade-offs",
            "## Evidence details",
            "## Relevant trials",
            "## Questions for your care team",
          ]
        : [
            "## Executive Summary",
            "## Treatment Options",
            "## Clinical Evidence",
            "## Case Studies & Trials",
            "## Recommendations",
          ]) as [string, string, string, string, string],
      notAssessed: INSUFFICIENT_EVIDENCE_MARKER,
      disclosure: REPORT_DISCLOSURE,
    };
  }
  const dictionary = getMergedDictionary(language);
  const secondOpinion =
    dictionary.dashboard.secondOpinionPage.report.executiveSummary;
  const tumorBoard = dictionary.dashboard.molecularTumorBoard.sections;
  return {
    headings: [
      `## ${secondOpinion.sections.executiveSummaryTitle}`,
      `## ${secondOpinion.sections.treatmentOptionsTitle}`,
      `## ${tumorBoard.caseFacts}`,
      `## ${tumorBoard.trials}`,
      `## ${tumorBoard.nextSteps}`,
    ] as [string, string, string, string, string],
    notAssessed: dictionary.dashboard.biomarkers.status.notAssessed,
    disclosure: secondOpinion.disclaimer.description,
  };
}

function normaliseReportEvidenceText(value: string): string {
  return value
    .replace(/\[\d+\]/g, "")
    .replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function isFallbackRoundSummary(summary: string | null | undefined) {
  if (!summary) {
    return true;
  }
  const trimmed = summary.trim();
  return (
    trimmed === DEEP_SEARCH_FALLBACK_ROUND_SUMMARY ||
    trimmed === INSUFFICIENT_EVIDENCE_MARKER
  );
}

function parseDate(input: string | undefined | null): Date | null {
  if (!input) return null;
  const parsed = Date.parse(input);
  if (Number.isNaN(parsed)) {
    return null;
  }
  return new Date(parsed);
}

function parseStatusCodeFromError(message: string): number | null {
  const match = message.match(/(?:\(|\s)([1-5]\d{2})(?:\)|\s)/);
  const statusSegment = match?.[1];
  if (!statusSegment) return null;
  const status = Number.parseInt(statusSegment, 10);
  return Number.isNaN(status) ? null : status;
}

function isRetryableDeepSearchError(error: Error): boolean {
  const isRetryableStatus = (status: number) =>
    status >= 500 || status === 429 || status === 408 || status === 499;

  if (isHttpError(error)) {
    return isRetryableStatus(error.status);
  }

  if (error instanceof ApiError) {
    return isRetryableStatus(error.status);
  }

  if (error instanceof GroundedEvidenceError) return true;
  if (error instanceof DOMException && error.name === "TimeoutError")
    return true;

  // Includes unavailable grounding and invalid evidence.
  if (error instanceof GeminiStructuredOutputError) {
    return true;
  }

  if (error instanceof TypeError) {
    return true;
  }

  const status = parseStatusCodeFromError(error.message);
  if (typeof status === "number") {
    return isRetryableStatus(status);
  }

  return false;
}

function getPublicDeepSearchFailure(error: Error): {
  code: string;
  message: string;
} {
  if (error instanceof GroundedEvidenceError) {
    return { code: error.code, message: error.message };
  }
  if (error instanceof DeepSearchGroundingUnavailableError) {
    return {
      code: "grounding_unavailable",
      message: "Research sources could not be verified.",
    };
  }
  if (error instanceof GeminiStructuredOutputError) {
    return {
      code: "evidence_validation_failed",
      message: "Research evidence could not be validated.",
    };
  }
  return {
    code: "search_failed",
    message: "Research could not be completed.",
  };
}

function readPersistedGroundedBundles(
  value: unknown,
): GroundedEvidenceBundleV1[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isGroundedEvidenceBundleV1);
}
