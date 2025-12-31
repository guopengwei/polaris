import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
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
import { and, eq } from "drizzle-orm";
import {
  clampDeepSearchRounds,
  DEEP_SEARCH_FINAL_REPORT_MODEL,
} from "~/lib/constants/deep-search";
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

const FALLBACK_ROUND_SUMMARY = "Unable to generate summary for this round.";
const DEEP_SEARCH_QUEUE_NAME = "polaris-deep-search-tasks";

export type DeepSearchWorkerEnv = Env & {
  GEMINI_API_KEY?: string;
};

const ROUND_SEQUENCE: RoundIntent[] = ["broad", "deep_dive", "validation"];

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
        await processDeepSearchTask(context, payload, metrics);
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
        msg.retry({ delaySeconds: 120 });
      }
    }
  },
};

async function processDeepSearchTask(
  context: WorkerContext<DeepSearchWorkerEnv>,
  message: DeepSearchQueueMessage,
  metrics: MetricsDispatcher,
) {
  const logger = context.logger.child({
    reportId: message.reportId,
    patientId: message.patientId,
  });
  const taskStartedAt = context.now();
  const db = getWorkerDb(context.env);
  const now = new Date();

  const snapshot = message.snapshotId
    ? await loadSnapshotById(db, message.patientId, message.snapshotId)
    : null;
  const patientContext = snapshot?.summary ?? message.contextSummary ?? "";
  if (!patientContext) {
    throw new Error("No patient context summary available for deep search");
  }

  logger.info("Received deep search task", {
    requestedRounds: message.totalRounds ?? null,
    userQueryPreview: truncateForLog(message.userQuery),
    contextChars: patientContext.length,
    biomarkerChars: message.biomarkerContext?.length ?? 0,
    queueTraceId: message.traceId,
    snapshotHash: snapshot?.inputHash,
    snapshotId: snapshot?.id ?? message.snapshotId ?? null,
    contextSource: snapshot ? "snapshot" : "message",
  });

  const [existing] = await db
    .select({
      id: deepSearchReports.id,
      status: deepSearchReports.status,
      metadata: deepSearchReports.metadata,
    })
    .from(deepSearchReports)
    .where(eq(deepSearchReports.id, message.reportId))
    .limit(1);

  if (!existing) {
    throw new Error("Deep search report not found");
  }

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
    return;
  }

  const jobLanguage = normalizeQueueLanguage(message.language);
  const sanitizedMetadata = sanitizeReportMetadata(existingMetadata);
  const totalRounds = clampDeepSearchRounds(message.totalRounds);
  logger.info("Preparing deep search report", {
    totalRounds,
    previousStatus: existing.status,
  });
  const nowIso = now.toISOString();
  const metadataBase = {
    ...sanitizedMetadata,
    queueTraceId: message.traceId,
    language: jobLanguage,
    contextChars: patientContext.length,
    biomarkerChars: message.biomarkerContext?.length ?? 0,
    updatedAt: nowIso,
  } satisfies Record<string, unknown>;
  const processingMetadata = {
    ...metadataBase,
    activeRunId: message.traceId,
    lastAttemptAt: nowIso,
  };

  await db
    .update(deepSearchReports)
    .set({
      status: "processing",
      totalRounds,
      startedAt: now,
      updatedAt: now,
      metadata: JSON.stringify(processingMetadata),
      model: DEEP_SEARCH_FINAL_REPORT_MODEL,
    })
    .where(eq(deepSearchReports.id, message.reportId));

  logger.debug("Report marked as processing", {
    totalRounds,
    startedAt: now.toISOString(),
  });

  const client = createGeminiClient(context.env);
  const roundResults: DeepSearchRoundResult[] = [];
  let latestCitationDirectory: ReturnType<
    typeof buildCitationDirectory
  > | null = null;

  try {
    for (let index = 0; index < totalRounds; index += 1) {
      const roundNumber = index + 1;
      const intent = resolveRoundIntent(roundNumber);
      const priorInsights = roundResults.map((round) => round.summary);
      const roundStartedAt = context.now();

      // Update current round before starting
      await db
        .update(deepSearchReports)
        .set({
          currentRound: roundNumber,
          updatedAt: new Date(),
        })
        .where(eq(deepSearchReports.id, message.reportId));

      logger.info("Running deep search round", {
        roundNumber,
        intent,
        priorInsightCount: priorInsights.length,
        priorInsightPreview: priorInsights
          .slice(-3)
          .map((insight) => truncateForLog(insight) ?? ""),
      });
      let result: DeepSearchRoundResult;
      try {
        result = await runDeepSearchRound(client, {
          roundNumber,
          intent,
          userQuery: message.userQuery,
          patientContext,
          biomarkerContext: message.biomarkerContext,
          priorInsights,
          language: jobLanguage,
        });
      } catch (error) {
        if (error instanceof GeminiStructuredOutputError) {
          const rawResponsePreview = truncateForLog(error.rawResponse ?? "");
          logger.error(
            "Gemini round output unparsable; falling back to empty result",
            {
              roundNumber,
              intent,
              rawResponsePreview,
            },
          );
          result = {
            roundNumber,
            intent,
            queryUsed: message.userQuery,
            summary: FALLBACK_ROUND_SUMMARY,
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

      const summaryPreview = truncateForLog(result.summary);
      const summaryUsedFallback = isFallbackRoundSummary(result.summary);
      const roundDurationMs = context.now() - roundStartedAt;
      logger.info("Deep search round completed", {
        roundNumber,
        intent,
        summaryPreview,
        summaryUsedFallback,
        keyFindingCount: result.keyFindings.length,
        recommendationCount: result.recommendations.length,
        sourceCount: result.sources.length,
        roundDurationMs,
        queryUsedPreview: truncateForLog(result.queryUsed),
      });

      if (summaryUsedFallback) {
        logger.warn("Round summary missing from Gemini response", {
          roundNumber,
          rawResponsePreview: truncateForLog(result.rawResponse),
        });
      }

      latestCitationDirectory = buildCitationDirectory(roundResults);
      await persistRoundSummaries(
        db,
        message.reportId,
        roundResults,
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
        .where(eq(deepSearchReports.id, message.reportId));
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
        currentRound: totalRounds + 1,
        updatedAt: new Date(),
      })
      .where(eq(deepSearchReports.id, message.reportId));

    logger.info("Generating final deep search report", {
      roundCount: roundResults.length,
      citationCount: citationDirectory.citations.length,
    });
    let finalReport = await generateDeepSearchReport(client, {
      userQuery: message.userQuery,
      patientContext,
      biomarkerContext: message.biomarkerContext,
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
              .map((id) => citationDirectory.sourceIdToKey.get(id))
              .filter((key): key is string => Boolean(key)),
          })),
          recommendations: round.recommendations.map((rec) => ({
            action: rec.action,
            citationKeys: rec.sourceIds
              .map((id) => citationDirectory.sourceIdToKey.get(id))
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
    });
    finalReport = await applyFinalReportLanguageGuardrail(
      client,
      {
        traceId: message.traceId,
        expectedLanguage: jobLanguage,
      },
      finalReport,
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
      .where(eq(deepSearchReports.id, message.reportId));

    // Finalize payment - confirm credit usage on success
    await finalizeJobPayment(db, message.reportId, "deep_search", true);

    logger.info("Deep search report completed", {
      totalRounds: roundResults.length,
      citationCount: citationDirectory.citations.length,
      durationMs: context.now() - taskStartedAt,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.error("Deep search report failed", {
      error: failure.message,
      stack: failure.stack,
      roundCount: roundResults.length,
    });
    const failureTime = new Date();
    const failedCitationDirectory =
      latestCitationDirectory ??
      (roundResults.length > 0 ? buildCitationDirectory(roundResults) : null);
    const failedCitationCount = failedCitationDirectory?.citations.length ?? 0;
    await db
      .update(deepSearchReports)
      .set({
        status: "failed",
        currentRound: roundResults.length,
        citationCount: failedCitationCount,
        updatedAt: failureTime,
        metadata: JSON.stringify({
          ...metadataBase,
          error: failure.message,
          failedAt: failureTime.toISOString(),
          lastFailedTraceId: message.traceId,
          lastRoundCount: roundResults.length,
        }),
      })
      .where(eq(deepSearchReports.id, message.reportId));

    // Finalize payment - refund credit on failure
    await finalizeJobPayment(db, message.reportId, "deep_search", false);

    throw failure;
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

function resolveRoundIntent(roundNumber: number): RoundIntent {
  return ROUND_SEQUENCE[roundNumber - 1] ?? "validation";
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
    model: DEEP_SEARCH_FINAL_REPORT_MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      topP: 0.95,
      maxOutputTokens: 65536,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.HIGH,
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

function buildCitationDirectory(rounds: DeepSearchRoundResult[]) {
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
      sourceIdToKey.set(source.id, citationKey);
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

async function persistRoundSummaries(
  db: ReturnType<typeof getWorkerDb>,
  reportId: string,
  rounds: DeepSearchRoundResult[],
  sourceIdToKey: Map<string, string>,
) {
  const now = new Date();
  const rows = rounds.map((round) => {
    const keyFindings = round.keyFindings.map((finding) => ({
      statement: finding.statement,
      rationale: finding.rationale ?? undefined,
      focus: finding.focus ?? undefined,
      citationKeys: finding.sourceIds
        .map((id) => sourceIdToKey.get(id))
        .filter((key): key is string => Boolean(key)),
    }));
    const recommendations = round.recommendations.map((rec) => ({
      action: rec.action,
      citationKeys: rec.sourceIds
        .map((id) => sourceIdToKey.get(id))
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

    return {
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
  });

  const deleteStatement = db
    .delete(deepSearchRounds)
    .where(eq(deepSearchRounds.reportId, reportId));

  if (rows.length === 0) {
    await db.batch([deleteStatement]);
    return;
  }

  await db.batch([deleteStatement, db.insert(deepSearchRounds).values(rows)]);
}

async function persistCitations(
  db: ReturnType<typeof getWorkerDb>,
  reportId: string,
  citations: CitationRecord[],
) {
  const now = new Date();
  const deleteStatement = db
    .delete(deepSearchCitations)
    .where(eq(deepSearchCitations.reportId, reportId));

  if (citations.length === 0) {
    await db.batch([deleteStatement]);
    return;
  }

  // Batch citations into chunks to avoid D1 query size limits
  const BATCH_SIZE = 5;
  const insertStatements = [];
  for (let i = 0; i < citations.length; i += BATCH_SIZE) {
    const batch = citations.slice(i, i + BATCH_SIZE);
    insertStatements.push(
      db.insert(deepSearchCitations).values(
        batch.map((citation) => ({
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
        })),
      ),
    );
  }

  await db.batch([deleteStatement, ...insertStatements]);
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

function truncateForLog(value: string | null | undefined, maxLength = 240) {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) {
    return trimmed;
  }
  return `${trimmed.slice(0, maxLength)}...`;
}

function isFallbackRoundSummary(summary: string | null | undefined) {
  if (!summary) {
    return true;
  }
  return summary.trim() === FALLBACK_ROUND_SUMMARY;
}

function parseDate(input: string | undefined | null): Date | null {
  if (!input) return null;
  const parsed = Date.parse(input);
  if (Number.isNaN(parsed)) {
    return null;
  }
  return new Date(parsed);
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
