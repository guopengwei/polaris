import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { recordAnalysisLineage } from "@workers/shared/analysis-lineage";
import { loadGuidelineContextSeed } from "@workers/shared/clinical-context-reuse";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { isHttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import { shouldApplyLanguageGuardrail } from "@workers/shared/language-guardrail";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertDeepSearchMessage,
  type DeepSearchQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq, inArray, notInArray } from "drizzle-orm";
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
import { getLanguageName } from "~/lib/i18n/language-names";
import type { LanguageCode } from "~/lib/i18n/types";

import {
  type DeepSearchRoundResult,
  GeminiStructuredOutputError,
  generateDeepSearchReport,
  getRoundObjective,
  type RoundIntent,
  runDeepSearchRound,
} from "./gemini-grounding";

const FALLBACK_QUERY_USED = "Query unavailable";
const DEEP_SEARCH_QUEUE_NAME = "polaris-deep-search-tasks";
const MAX_QUEUE_ATTEMPTS = 5;
const RETRY_DELAY_SECONDS = 120;
const DEEP_SEARCH_GUIDELINE_SEED_MAX_CHARS = 6_000;
const DEFAULT_ROUND_SEQUENCE: readonly RoundIntent[] = [
  "broad",
  "deep_dive",
  "validation",
];
const GUIDELINE_SEEDED_ROUND_SEQUENCE: readonly RoundIntent[] = [
  "deep_dive",
  "validation",
];

export type DeepSearchWorkerEnv = Env & {
  GEMINI_API_KEY?: string;
  DEEP_SEARCH_MODEL?: string;
  DEEP_SEARCH_FINAL_REPORT_MODEL?: string;
};

function computeRetryDelaySeconds(attempts: number): number {
  const exponent = Math.max(attempts - 1, 0);
  const baseDelay = RETRY_DELAY_SECONDS * 2 ** exponent;
  const capped = Math.min(baseDelay, 15 * 60);
  // +/-10% jitter to avoid synchronized retries.
  const jittered = Math.round(capped * (0.9 + Math.random() * 0.2));
  return Math.max(1, jittered);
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
    return new Response("Not found", { status: 404 });
  },

  async queue(
    batch: MessageBatch<DeepSearchQueueMessage>,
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

    for (const msg of batch.messages) {
      const payload = assertDeepSearchMessage(msg.body);
      const startedAt = Date.now();
      try {
        await processDeepSearchTask(context, payload, metrics, msg);
        msg.ack();
        metrics.queueJob({
          queue: DEEP_SEARCH_QUEUE_NAME,
          jobType: "deep-search",
          status: "succeeded",
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId: payload.traceId,
          requestId: context.requestId,
        });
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
        if (retryable && msg.attempts < MAX_QUEUE_ATTEMPTS) {
          const retryDelaySeconds = computeRetryDelaySeconds(msg.attempts);
          msg.retry({ delaySeconds: retryDelaySeconds });
          context.logger.warn("Retrying deep search task after failure", {
            reportId: payload.reportId,
            patientId: payload.patientId,
            attempts: msg.attempts,
            retryDelaySeconds,
            error: failure.message,
          });
          continue;
        }

        msg.ack();
      }
    }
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
  queueMessage: Message<DeepSearchQueueMessage>,
) {
  const messageAttempts = queueMessage.attempts;
  const logger = context.logger.child({
    reportId: message.reportId,
    patientId: message.patientId,
    attempts: messageAttempts,
  });
  const taskStartedAt = context.now();
  const db = getWorkerDb(context.env);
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
      db,
      patientId: message.patientId,
      contextHash: snapshot?.inputHash,
      reportId: message.reportId,
      logger,
    });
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

  // Backfill legacy tasks: older code paths didn't record attempts in metadata.
  // If we see the first delivery attempt for an already-processing report, treat
  // it as an in-flight duplicate and avoid restarting work.
  if (
    existing.status === "processing" &&
    existing.startedAt &&
    existingAttempts === 0 &&
    messageAttempts === 1
  ) {
    const patchedMetadata: Record<string, unknown> = {
      ...(existingMetadata ?? {}),
      attempts: 1,
    };
    await db
      .update(deepSearchReports)
      .set({ metadata: JSON.stringify(patchedMetadata) })
      .where(
        and(
          eq(deepSearchReports.id, message.reportId),
          eq(deepSearchReports.patientId, message.patientId),
          eq(deepSearchReports.status, "processing"),
        ),
      );

    logger.info(
      "Skipping duplicate queue message for in-flight legacy report",
      {
        previousStatus: existing.status,
        recordedAttempts: existingAttempts,
        messageAttempts,
      },
    );
    return;
  }

  if (messageAttempts <= existingAttempts) {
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
        inArray(deepSearchReports.status, ["queued", "processing"]),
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
    await db.batch([
      db
        .delete(deepSearchRounds)
        .where(eq(deepSearchRounds.reportId, message.reportId)),
      db
        .delete(deepSearchCitations)
        .where(eq(deepSearchCitations.reportId, message.reportId)),
    ]);
  }

  logger.debug("Report marked as processing", {
    totalRounds,
    startedAt: (existing.startedAt ?? now).toISOString(),
  });

  const roundResults: DeepSearchRoundResult[] = [];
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
        result = await runDeepSearchRound(
          client,
          {
            roundNumber,
            intent,
            userQuery: message.userQuery,
            patientContext,
            biomarkerContext: message.biomarkerContext,
            guidelineSeed: guidelineSeedText,
            priorInsights,
            language: jobLanguage,
          },
          {
            model: roundModel,
          },
        );
      } catch (error) {
        if (error instanceof GeminiStructuredOutputError) {
          logger.error(
            "Gemini round output unparsable; falling back to empty result",
            {
              roundNumber,
              intent,
              rawResponseChars: error.rawResponse?.length ?? 0,
            },
          );
          result = {
            roundNumber,
            intent,
            queryUsed: FALLBACK_QUERY_USED,
            summary: DEEP_SEARCH_FALLBACK_ROUND_SUMMARY,
            keyFindings: [],
            recommendations: [],
            sources: [],
            rawResponse: error.rawResponse ?? null,
          };
        } else {
          throw error;
        }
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
        logger.warn("Round summary missing from Gemini response", {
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
    let finalReport = await generateDeepSearchReport(
      client,
      {
        userQuery: message.userQuery,
        patientContext,
        biomarkerContext: message.biomarkerContext,
        guidelineSeed: guidelineSeedText,
        language: jobLanguage,
        rounds: roundResults.map((round) => {
          const objective = getRoundObjective(round.intent);
          return {
            roundNumber: round.roundNumber,
            goalLabel: objective.label,
            summary: round.summary,
            keyFindings: round.keyFindings.map((finding) => ({
              statement: finding.statement,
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
              citationKeys: rec.sourceIds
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
      },
      { model: finalReportModel },
    );
    finalReport = await applyFinalReportLanguageGuardrail(
      client,
      {
        traceId: message.traceId,
        expectedLanguage: jobLanguage,
      },
      finalReport,
      finalReportModel,
      logger,
      metrics,
      context.requestId,
    );
    finalReport = stripDeepSearchFinalReportPreamble(finalReport);

    const completedAt = new Date();
    await db
      .update(deepSearchReports)
      .set({
        status: "completed",
        currentRound: totalRounds,
        citationCount: citationDirectory.citations.length,
        fullReport: finalReport,
        completedAt,
        updatedAt: completedAt,
        metadata: JSON.stringify({
          ...metadataBase,
          completedAt: completedAt.toISOString(),
          lastRoundCount: roundResults.length,
          lastCompletedTraceId: message.traceId,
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
          error: failure.message,
          failedAt: failureTime.toISOString(),
          lastFailedTraceId: message.traceId,
          lastRoundCount: roundResults.length,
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
      await finalizeJobPayment(db, message.reportId, "deep_search", false);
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
    return [...GUIDELINE_SEEDED_ROUND_SEQUENCE];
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
  logger: WorkerContext<DeepSearchWorkerEnv>["logger"];
}): Promise<void> {
  if (!input.contextHash) {
    return;
  }

  try {
    await recordAnalysisLineage({
      db: input.db,
      patientId: input.patientId,
      contextHash: input.contextHash,
      analysisType: "deep_search_report",
      analysisRunId: input.reportId,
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

function createGeminiClient(env: DeepSearchWorkerEnv): { google: GoogleGenAI } {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured for deep search worker");
  }
  const google = new GoogleGenAI({ apiKey });
  return { google };
}

async function applyFinalReportLanguageGuardrail(
  client: { google: GoogleGenAI },
  input: { traceId: string; expectedLanguage: LanguageCode },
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
    return report;
  }
}

async function translateMarkdownReport(
  client: { google: GoogleGenAI },
  report: string,
  language: LanguageCode,
  model: string,
): Promise<string> {
  const languageName = getLanguageName(language);
  const prompt = [
    `Translate the following Markdown report to ${languageName}.`,
    "",
    "Rules:",
    "- Preserve Markdown structure and formatting.",
    "- Do NOT translate headings (lines starting with #). Keep them exactly as-is.",
    "- Preserve citation keys like [1], [2][3] exactly.",
    "- Keep medical terminology (drug names, biomarkers, trial identifiers, guideline categories) in English.",
    "- Output ONLY the translated Markdown. Do not add commentary.",
    "",
    "Report:",
    report,
  ].join("\n");

  const response = await client.google.models.generateContent({
    model,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      maxOutputTokens: 65536,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MEDIUM,
      },
    },
  });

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
      const identity = normaliseCitationIdentity(source);
      let citationKey = identity ? identityMap.get(identity) : undefined;
      if (!citationKey) {
        citationKey = `[${citations.length + 1}]`;
        citations.push({
          id: crypto.randomUUID(),
          citationKey,
          title: source.title,
          url: source.url ?? null,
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

function normaliseCitationIdentity(
  source: DeepSearchRoundResult["sources"][0],
) {
  if (source.url) {
    try {
      const url = new URL(source.url.trim());
      url.hash = "";
      return url.toString().toLowerCase();
    } catch {
      return source.url.trim().toLowerCase();
    }
  }
  return `${source.title.toLowerCase()}::${source.publicationDate ?? ""}`;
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
    rationale: finding.rationale ?? undefined,
    focus: finding.focus ?? undefined,
    citationKeys: finding.sourceIds
      .map((id) =>
        sourceIdToKey.get(buildRoundScopedSourceId(round.roundNumber, id)),
      )
      .filter((key): key is string => Boolean(key)),
  }));
  const recommendations = round.recommendations.map((rec) => ({
    action: rec.action,
    citationKeys: rec.sourceIds
      .map((id) =>
        sourceIdToKey.get(buildRoundScopedSourceId(round.roundNumber, id)),
      )
      .filter((key): key is string => Boolean(key)),
  }));
  const sourceKeys = new Set([
    ...keyFindings.flatMap((finding) => finding.citationKeys),
    ...recommendations.flatMap((rec) => rec.citationKeys),
  ]);
  const summaryWithCitations =
    sourceKeys.size > 0
      ? `${round.summary.trim()} Sources: ${[...sourceKeys].join("")}`
      : round.summary.trim();

  const row = {
    id: crypto.randomUUID(),
    reportId,
    roundNumber: round.roundNumber,
    queryUsed: round.queryUsed,
    findingsSummary: summaryWithCitations,
    searchResults: JSON.stringify({ keyFindings, recommendations }),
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
  // insert fails (D1 batches are not transactional).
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

  await db.batch([firstUpsert, ...restUpserts, deleteStale]);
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
  delete metadata.failedAt;
  delete metadata.lastFailedTraceId;
  return metadata;
}

function stripDeepSearchFinalReportPreamble(report: string): string {
  const trimmed = report.trimStart();
  const expectedStart = "## Executive Summary";
  const markerIndex = trimmed.indexOf(expectedStart);
  if (markerIndex > 0) {
    return trimmed.slice(markerIndex).trimStart();
  }
  return trimmed;
}

function isFallbackRoundSummary(summary: string | null | undefined) {
  if (!summary) {
    return true;
  }
  return summary.trim() === DEEP_SEARCH_FALLBACK_ROUND_SUMMARY;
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

  if (error instanceof TypeError) {
    return true;
  }

  const status = parseStatusCodeFromError(error.message);
  if (typeof status === "number") {
    return isRetryableStatus(status);
  }

  return false;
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

function safeJson(value: string | null | undefined) {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    if (parsed && typeof parsed === "object") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
