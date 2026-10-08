import {
  ApiError,
  type GenerateContentResponse,
  GoogleGenAI,
  ThinkingLevel,
} from "@google/genai";
import {
  type AnalysisLineageSourceInsight,
  recordAnalysisLineageForInsights,
} from "@workers/shared/analysis-lineage";
import { getR2Binding } from "@workers/shared/bindings";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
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
import { jsonResponse } from "@workers/shared/http";
import {
  assertGeneratedLanguage,
  LanguageGenerationError,
  shouldApplyLanguageGuardrail,
} from "@workers/shared/language-guardrail";
import { isLlmJobRuntimeV2MtbEnabled } from "@workers/shared/llm-jobs/flags";
import { createMtbOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import {
  claimLlmJob,
  rescheduleLlmJob,
  terminalizeLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import { recordProviderFailure } from "@workers/shared/provider-diagnostics";
import {
  assertLlmJobQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq, inArray, lt } from "drizzle-orm";
import { buildAnalysisReportManifestV2 } from "~/lib/analysis-report/normalization";
import { aiTasks, molecularTumorBoardReports } from "~/lib/database/schema";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import { getLanguageName } from "~/lib/i18n/language-names";
import type { LanguageCode } from "~/lib/i18n/types";
import { completePersistedAnalysisReportUpgradeByJob } from "~/lib/services/analysis-report-upgrade.server";
import {
  assertMolecularTumorBoardReleaseApproved,
  isMolecularTumorBoardReleaseNotApprovedError,
} from "~/lib/services/molecular-tumor-board-release";
import { cleanMolecularTumorBoardReportMarkdown } from "~/lib/services/molecular-tumor-board-report-cleanup";
import {
  DEFAULT_MAX_PROCESSING_SECONDS,
  DEFAULT_MAX_TOTAL_SECONDS,
  ENHANCED_PROMPT_VERSION,
  GOOGLE_SEARCH_TOOL,
  GROUNDED_PROMPT_VERSION,
  getRetryDelaySeconds,
  LEGACY_PROMPT_VERSION,
  MAX_QUEUE_ATTEMPTS,
  MOLECULAR_TUMOR_BOARD_MODEL,
  MOLECULAR_TUMOR_BOARD_QUEUE_NAME,
  MOLECULAR_TUMOR_BOARD_TASK_TYPE,
  PROMPT_VERSION,
} from "./constants";
import {
  attachTaskWriteGuard,
  buildMolecularTumorBoardTaskWhere,
  markMolecularTumorBoardFailure,
  readTaskWriteGuard,
  upsertTumorBoardOutput,
} from "./persistence";
import {
  buildDeterministicMolecularTumorBoardReport,
  buildMolecularTumorBoardExtractionPrompt,
  buildMolecularTumorBoardPrompt,
  runMolecularTumorBoardExtractionPass,
  summarizeStructuredExtraction,
} from "./prompts";
import {
  assessMolecularTumorBoardReportQuality,
  ensureMolecularTumorBoardReportQuality,
} from "./quality";
import { getTumorBoardSourcesById } from "./sources";
import {
  DEFAULT_MAX_MTB_PROCESSING_SECONDS,
  DEFAULT_MAX_MTB_TOTAL_SECONDS,
  MAX_MTB_QUEUED_STALENESS_MS,
  MAX_MTB_SWEEP_ATTEMPTS,
  MAX_MTB_SWEEP_GRACE_MS,
  STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR,
  sweepStuckMolecularTumorBoardTasks,
} from "./sweeper";
import type {
  MolecularTumorBoardExtractionOutcome,
  MolecularTumorBoardPayload,
  MolecularTumorBoardQueueMessage,
  MolecularTumorBoardTaskWriteGuard,
  MolecularTumorBoardWorkerEnv,
} from "./types";
import {
  classifyMolecularTumorBoardFailure,
  isRetryableMolecularTumorBoardError,
  parsePositiveInt,
  resolveD1Changes,
  resolvePromptVersionForTask,
  safeParseJson,
  shouldRunTwoPassExtraction,
  toEpochMs,
} from "./utils";

export type { MolecularTumorBoardWorkerEnv } from "./types";

function createGeminiClient(env: MolecularTumorBoardWorkerEnv): {
  google: GoogleGenAI;
  apiKey: string;
} {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured for molecular tumor board worker",
    );
  }
  const google = new GoogleGenAI({ apiKey });
  return { google, apiKey };
}

function getResponseText(response: GenerateContentResponse): string | null {
  try {
    const text = (response.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text ?? "")
      .join("")
      .trim();
    return text || null;
  } catch {
    return null;
  }
}

function resolveTumorBoardModel(agent: unknown): string {
  if (typeof agent === "string" && agent.startsWith("gemini-")) {
    return agent;
  }
  return MOLECULAR_TUMOR_BOARD_MODEL;
}

async function generateMolecularTumorBoardReport(
  client: { google: GoogleGenAI },
  input: { prompt: string; model: string; enableSearch?: boolean },
): Promise<string> {
  let response: GenerateContentResponse;
  try {
    response = await client.google.models.generateContent({
      model: input.model,
      contents: [{ role: "user", parts: [{ text: input.prompt }] }],
      config: {
        maxOutputTokens: 65536,
        ...(input.enableSearch === false
          ? {}
          : { tools: [GOOGLE_SEARCH_TOOL] }),
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MEDIUM,
        },
      },
    });
  } catch (error) {
    console.warn(
      "analysis_provider_failure",
      providerDiagnostics(error, input.model, "generate_content"),
    );
    if (error instanceof HttpError) {
      throw new HttpError(
        error.status,
        `Gemini failed to generate molecular tumor board report (status ${error.status}): ${error.message}`,
        { cause: error },
      );
    }
    if (error instanceof ApiError) {
      throw new HttpError(
        error.status,
        `Gemini failed to generate molecular tumor board report (status ${error.status}): ${error.message}`,
        { cause: error },
      );
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    throw new Error(
      `Gemini failed to generate molecular tumor board report: ${message}`,
      { cause: error },
    );
  }

  const firstCandidate = response.candidates?.[0];
  if (
    firstCandidate?.finishReason &&
    firstCandidate.finishReason !== "STOP" &&
    firstCandidate.finishReason !== "FINISH_REASON_UNSPECIFIED"
  ) {
    throw new Error(
      `Gemini molecular tumor board report did not complete (${firstCandidate.finishReason})`,
    );
  }

  const text = getResponseText(response);
  if (text) {
    return text.trim();
  }

  throw new Error("Gemini did not return a molecular tumor board report");
}

async function applyLanguageGuardrail(
  client: { google: GoogleGenAI },
  input: { taskId: string; expectedLanguage: LanguageCode },
  report: string,
  logger: WorkerContext<MolecularTumorBoardWorkerEnv>["logger"],
  metrics: MetricsDispatcher,
  requestId: string,
): Promise<string> {
  const decision = shouldApplyLanguageGuardrail(report, input.expectedLanguage);
  if (!decision.apply) {
    return report;
  }

  logger.warn("Molecular tumor board report language mismatch detected", {
    expectedLanguage: input.expectedLanguage,
    reason: decision.reason,
  });

  metrics.record("language.guardrail.triggered", {
    dims: {
      worker: "molecular-tumor-board",
      artifact: "report",
      expectedLanguage: input.expectedLanguage,
      reason: decision.reason,
      action: "translate",
    },
    traceId: input.taskId,
    requestId,
  });

  const translationStartedAt = Date.now();
  try {
    const translated = await translateMarkdownReport(
      client,
      report,
      input.expectedLanguage,
    );
    assertGeneratedLanguage(
      translated,
      input.expectedLanguage,
      "molecular-tumor-board-report",
    );
    metrics.record("language.guardrail.corrected", {
      dims: {
        worker: "molecular-tumor-board",
        artifact: "report",
        expectedLanguage: input.expectedLanguage,
        action: "translate",
      },
      values: {
        durationMs: Date.now() - translationStartedAt,
      },
      traceId: input.taskId,
      requestId,
    });
    return translated;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.warn("Molecular tumor board language guardrail translation failed", {
      expectedLanguage: input.expectedLanguage,
      error: failure.message,
    });
    metrics.record("language.guardrail.failed", {
      dims: {
        worker: "molecular-tumor-board",
        artifact: "report",
        expectedLanguage: input.expectedLanguage,
        action: "translate",
      },
      traceId: input.taskId,
      requestId,
      error: failure.message,
    });
    if (failure instanceof LanguageGenerationError) throw failure;
    throw new LanguageGenerationError(
      input.expectedLanguage,
      "molecular-tumor-board-report",
      decision.reason,
    );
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
    "- Translate Markdown headings into the target language while preserving heading levels and numbering.",
    "- Do NOT use tables.",
    "- Preserve inline citation markers exactly (e.g., [1], [2, 3]).",
    "- Preserve reference numbering and URLs exactly as written.",
    "- Translate diagnoses, staging, treatments, headings, and explanations; preserve only immutable identifiers, codes, citation keys, and verbatim source quotations.",
    "- Output ONLY the translated Markdown. Do not add commentary.",
    "",
    "Report:",
    report,
  ].join("\n");

  const response = await client.google.models.generateContent({
    model: "gemini-3.8-flash",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      maxOutputTokens: 65536,
      tools: [GOOGLE_SEARCH_TOOL],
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

// ---------------------------------------------------------------------------
// Worker Logic
// ---------------------------------------------------------------------------

export default {
  async fetch(request: Request, _env: MolecularTumorBoardWorkerEnv) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return jsonResponse({ status: "ok" as const });
    }
    return Response.json({ code: "not_found" }, { status: 404 });
  },

  async queue(
    batch: MessageBatch<unknown>,
    env: MolecularTumorBoardWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "molecular-tumor-board-worker",
      new Request("https://queue.internal"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "molecular-tumor-board",
      logger: context.logger.child({ channel: "queue" }),
    });
    const db = getWorkerDb(env);
    const runtimeV2Enabled = isMtbRuntimeV2Enabled(env);
    const maxProcessingSeconds =
      parsePositiveInt(env.MTB_MAX_PROCESSING_SECONDS) ??
      DEFAULT_MAX_PROCESSING_SECONDS;
    const leaseMs = maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS;

    for (const msg of batch.messages) {
      let payload: MolecularTumorBoardQueueMessage;
      let canonicalGuard: {
        jobId: string;
        attempt: number;
        traceId: string;
      } | null = null;
      const startedAt = Date.now();

      if (runtimeV2Enabled) {
        try {
          const canonicalMessage = assertLlmJobQueueMessage(msg.body);
          if (canonicalMessage.worker !== "molecular-tumor-board") {
            msg.ack();
            context.logger.warn("Skipping non-MTB canonical queue message", {
              messageId: msg.id,
              worker: canonicalMessage.worker,
              jobId: canonicalMessage.jobId,
            });
            continue;
          }

          const claimed = await claimLlmJob(
            db,
            {
              jobId: canonicalMessage.jobId,
              worker: "molecular-tumor-board",
              traceId: canonicalMessage.traceId,
              dispatchGeneration: canonicalMessage.dispatchGeneration,
              leaseMs,
              nowMs: Date.now(),
              ownerTerminalizer: createMtbOwnerTerminalizer(db),
            },
            {
              metrics,
              logger: context.logger,
              requestId: context.requestId,
              traceId: canonicalMessage.traceId,
            },
          );

          if (!claimed || claimed.kind !== "claimed" || !claimed.job.traceId) {
            metrics.record("llm_job.stale_write_skipped", {
              dims: {
                worker: "molecular-tumor-board",
                jobType: canonicalMessage.jobType,
                phase: canonicalMessage.phase,
                status: "claim_conflict",
              },
              values: { count: 1 },
              traceId: canonicalMessage.traceId,
              requestId: context.requestId,
            });
            msg.ack();
            context.logger.info(
              "Skipping stale canonical MTB queue message (claim did not acquire row)",
              {
                messageId: msg.id,
                jobId: canonicalMessage.jobId,
              },
            );
            continue;
          }

          payload = hydrateMtbMessageFromCanonicalJob(claimed.job);
          canonicalGuard = {
            jobId: claimed.job.id,
            attempt: claimed.job.attempt,
            traceId: claimed.job.traceId,
          };
        } catch {
          try {
            payload = parseMtbQueueMessage(msg.body);
          } catch (error) {
            msg.ack();
            context.logger.error("Invalid MTB queue message", {
              messageId: msg.id,
              error: error instanceof Error ? error.message : String(error),
            });
            continue;
          }
        }
      } else {
        try {
          payload = parseMtbQueueMessage(msg.body);
        } catch (error) {
          msg.ack();
          context.logger.error("Invalid MTB queue message", {
            messageId: msg.id,
            error: error instanceof Error ? error.message : String(error),
          });
          continue;
        }
      }

      try {
        await processTask(
          context,
          payload,
          metrics,
          canonicalGuard?.attempt ?? msg.attempts,
        );

        if (canonicalGuard) {
          const completed = await terminalizeLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
              owner: createMtbOwnerTerminalizer(db),
              outcome: { status: "completed" },
            },
            {
              metrics,
              logger: context.logger,
              requestId: context.requestId,
              traceId: payload.taskId,
            },
          );
          if (!completed) {
            context.logger.warn(
              "Skipping stale canonical completion write for MTB job",
              {
                taskId: payload.taskId,
                jobId: canonicalGuard.jobId,
                attempt: canonicalGuard.attempt,
              },
            );
          }
        }

        msg.ack();
        metrics.queueJob({
          queue: MOLECULAR_TUMOR_BOARD_QUEUE_NAME,
          jobType: "molecular-tumor-board",
          status: "succeeded",
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId: payload.taskId,
          requestId: context.requestId,
        });
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        if (canonicalGuard)
          await recordProviderFailure(db, canonicalGuard, failure);
        const retryable =
          !isMolecularTumorBoardReleaseNotApprovedError(failure) &&
          isRetryableMolecularTumorBoardError(failure) &&
          msg.attempts < MAX_QUEUE_ATTEMPTS;
        const retryDelaySeconds = getRetryDelaySeconds(msg.attempts, failure);
        const taskWriteGuard = readTaskWriteGuard(failure);
        context.logger.error("Molecular Tumor Board task failed", {
          taskId: payload.taskId,
          patientId: payload.patientId,
          errorCode: classifyMolecularTumorBoardFailure(failure),
        });
        metrics.queueJob({
          queue: MOLECULAR_TUMOR_BOARD_QUEUE_NAME,
          jobType: "molecular-tumor-board",
          status: "failed",
          durationMs: Date.now() - startedAt,
          attempts: msg.attempts,
          traceId: payload.taskId,
          requestId: context.requestId,
          error: failure.message,
        });

        if (canonicalGuard) {
          if (retryable) {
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
                logger: context.logger,
                requestId: context.requestId,
                traceId: payload.taskId,
              },
            );

            if (rescheduled) {
              const now = new Date();
              const retriedTask = await db
                .update(aiTasks)
                .set({
                  status: "queued",
                  lastError: null,
                  startedAt: null,
                  updatedAt: now,
                })
                .where(
                  buildMolecularTumorBoardTaskWhere({
                    taskId: payload.taskId,
                    patientId: payload.patientId,
                    statuses: ["queued", "processing"],
                    guard: taskWriteGuard,
                  }),
                )
                .returning({ id: aiTasks.id });
              if (retriedTask.length > 0) {
                await db
                  .update(molecularTumorBoardReports)
                  .set({
                    status: "queued",
                    lastError: null,
                    startedAt: null,
                    updatedAt: now,
                  })
                  .where(
                    and(
                      eq(molecularTumorBoardReports.id, payload.taskId),
                      eq(
                        molecularTumorBoardReports.patientId,
                        payload.patientId,
                      ),
                      inArray(molecularTumorBoardReports.status, [
                        "queued",
                        "processing",
                      ]),
                    ),
                  );
              }
            }

            msg.retry({ delaySeconds: retryDelaySeconds });
            context.logger.warn(
              "Retrying Molecular Tumor Board task after failure",
              {
                taskId: payload.taskId,
                patientId: payload.patientId,
                attempts: msg.attempts,
                retryDelaySeconds,
              },
            );
            continue;
          }

          const failureCode = classifyMolecularTumorBoardFailure(failure);
          const markedFailed = await markMolecularTumorBoardFailure(db, {
            taskId: payload.taskId,
            patientId: payload.patientId,
            error: failureCode,
            expectedAttempts: taskWriteGuard?.expectedAttempts,
            expectedTraceId: taskWriteGuard?.expectedTraceId,
          });
          const failedCanonical = await terminalizeLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
              owner: createMtbOwnerTerminalizer(db),
              outcome: { status: "failed", code: failureCode },
            },
            {
              metrics,
              logger: context.logger,
              requestId: context.requestId,
              traceId: payload.taskId,
            },
          );
          if (!failedCanonical) {
            context.logger.warn(
              "Skipping stale canonical failure write for MTB job",
              {
                taskId: payload.taskId,
                jobId: canonicalGuard.jobId,
                attempt: canonicalGuard.attempt,
              },
            );
          }
          if (!markedFailed && taskWriteGuard) {
            context.logger.warn(
              "Skipping stale failure write for reclaimed MTB attempt",
              {
                taskId: payload.taskId,
                patientId: payload.patientId,
                attempts: msg.attempts,
              },
            );
          }
          msg.ack();
          continue;
        }

        if (retryable) {
          const now = new Date();
          const retriedTask = await db
            .update(aiTasks)
            .set({
              status: "queued",
              lastError: null,
              startedAt: null,
              updatedAt: now,
            })
            .where(
              buildMolecularTumorBoardTaskWhere({
                taskId: payload.taskId,
                patientId: payload.patientId,
                statuses: ["queued", "processing"],
                guard: taskWriteGuard,
              }),
            )
            .returning({ id: aiTasks.id });
          if (retriedTask.length === 0) {
            msg.ack();
            context.logger.warn(
              "Skipping retry reset for stale reclaimed MTB attempt",
              {
                taskId: payload.taskId,
                patientId: payload.patientId,
                attempts: msg.attempts,
              },
            );
            continue;
          }
          await db
            .update(molecularTumorBoardReports)
            .set({
              status: "queued",
              lastError: null,
              startedAt: null,
              updatedAt: now,
            })
            .where(
              and(
                eq(molecularTumorBoardReports.id, payload.taskId),
                eq(molecularTumorBoardReports.patientId, payload.patientId),
                inArray(molecularTumorBoardReports.status, [
                  "queued",
                  "processing",
                ]),
              ),
            );
          msg.retry({ delaySeconds: retryDelaySeconds });
          context.logger.warn(
            "Retrying Molecular Tumor Board task after failure",
            {
              taskId: payload.taskId,
              patientId: payload.patientId,
              attempts: msg.attempts,
              retryDelaySeconds,
            },
          );
          continue;
        }
        const markedFailed = await markMolecularTumorBoardFailure(db, {
          taskId: payload.taskId,
          patientId: payload.patientId,
          error: classifyMolecularTumorBoardFailure(failure),
          expectedAttempts: taskWriteGuard?.expectedAttempts,
          expectedTraceId: taskWriteGuard?.expectedTraceId,
        });
        if (!markedFailed && taskWriteGuard) {
          context.logger.warn(
            "Skipping stale failure write for reclaimed MTB attempt",
            {
              taskId: payload.taskId,
              patientId: payload.patientId,
              attempts: msg.attempts,
            },
          );
        }
        msg.ack();
      }
    }
  },

  async scheduled(
    event: ScheduledEvent,
    env: MolecularTumorBoardWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleScheduled(event, env, execution);
  },
};

async function handleScheduled(
  event: ScheduledEvent,
  env: MolecularTumorBoardWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "molecular-tumor-board-worker",
    new Request("https://scheduled.internal/molecular-tumor-board"),
    env,
    execution,
  );
  const logger = context.logger.child({
    channel: "scheduled",
    cron: event.cron,
  });
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "molecular-tumor-board",
    logger,
  });
  const startedAt = Date.now();
  const queue = context.env.MOLECULAR_TUMOR_BOARD_QUEUE;
  const runtimeV2Enabled = isMtbRuntimeV2Enabled(context.env);

  if (!queue) {
    const error = new Error(
      "Molecular Tumor Board queue binding missing for scheduled sweep",
    );
    logger.error("MTB stuck-task sweep cannot run without queue binding", {
      error: error.message,
    });
    metrics.record("molecular_tumor_board.stuck_task_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: error.message,
    });
    throw error;
  }

  const maxProcessingSeconds =
    parsePositiveInt(context.env.MTB_MAX_PROCESSING_SECONDS) ??
    DEFAULT_MAX_MTB_PROCESSING_SECONDS;
  const maxTotalSeconds =
    parsePositiveInt(context.env.MTB_MAX_TOTAL_SECONDS) ??
    DEFAULT_MAX_MTB_TOTAL_SECONDS;

  try {
    const db = getWorkerDb(context.env);
    const sweep = runtimeV2Enabled
      ? await (async () => {
          const canonicalSweep = await recoverAndSweepLlmJobs(db, queue, {
            worker: "molecular-tumor-board",
            ownerTerminalizer: createMtbOwnerTerminalizer(db),
            nowMs: event.scheduledTime,
            maxQueuedStalenessMs: MAX_MTB_QUEUED_STALENESS_MS,
            maxProcessingStalenessMs:
              maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
            maxSweepAttempts: MAX_MTB_SWEEP_ATTEMPTS,
            metrics,
            requestId: context.requestId,
            traceId: context.traceId,
          });
          const legacySweep = await sweepStuckMolecularTumorBoardTasks(
            db,
            queue,
            {
              nowMs: event.scheduledTime,
              maxProcessingStalenessMs:
                maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
              maxTotalStalenessMs:
                maxTotalSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
              skipCanonicalOwned: true,
            },
          );
          return {
            requeued: canonicalSweep.requeued + legacySweep.requeued,
            markedFailed:
              canonicalSweep.markedFailed + legacySweep.markedFailed,
          };
        })()
      : await sweepStuckMolecularTumorBoardTasks(db, queue, {
          nowMs: event.scheduledTime,
          maxProcessingStalenessMs:
            maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
          maxTotalStalenessMs: maxTotalSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
        });

    metrics.record("molecular_tumor_board.stuck_task_sweep", {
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
      logger.warn("MTB stuck-task sweep completed with changes", {
        reason: STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR,
        runtimeV2Enabled,
        requeued: sweep.requeued,
        markedFailed: sweep.markedFailed,
        maxQueuedStalenessMs: MAX_MTB_QUEUED_STALENESS_MS,
        maxProcessingStalenessMs:
          maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
        maxTotalStalenessMs: maxTotalSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
        maxSweepAttempts: MAX_MTB_SWEEP_ATTEMPTS,
      });
      return;
    }

    logger.info("MTB stuck-task sweep completed", {
      runtimeV2Enabled,
      requeued: 0,
      markedFailed: 0,
      maxQueuedStalenessMs: MAX_MTB_QUEUED_STALENESS_MS,
      maxProcessingStalenessMs:
        maxProcessingSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
      maxTotalStalenessMs: maxTotalSeconds * 1000 + MAX_MTB_SWEEP_GRACE_MS,
      maxSweepAttempts: MAX_MTB_SWEEP_ATTEMPTS,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.error("MTB stuck-task sweep failed", {
      error: failure.message,
      stack: failure.stack,
    });
    metrics.record("molecular_tumor_board.stuck_task_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: failure.message,
    });
    throw failure;
  }
}

function isMtbRuntimeV2Enabled(env: MolecularTumorBoardWorkerEnv): boolean {
  return isLlmJobRuntimeV2MtbEnabled(env);
}

function parseCanonicalMtbPayload(payload: string | null): {
  language?: string;
} {
  if (!payload) {
    return {};
  }

  const parsed = safeParseJson<Record<string, unknown>>(payload);
  if (!parsed) {
    return {};
  }

  return {
    language: typeof parsed.language === "string" ? parsed.language : undefined,
  };
}

function hydrateMtbMessageFromCanonicalJob(job: {
  id: string;
  patientId: string;
  payload: string | null;
}): MolecularTumorBoardQueueMessage {
  const canonicalPayload = parseCanonicalMtbPayload(job.payload);
  return {
    taskId: job.id,
    patientId: job.patientId,
    language: canonicalPayload.language,
    action: "start",
  };
}

function parseMtbQueueMessage(body: unknown): MolecularTumorBoardQueueMessage {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Molecular tumor board queue payload must be an object");
  }

  const record = body as Record<string, unknown>;
  const taskId =
    typeof record.taskId === "string" && record.taskId.length > 0
      ? record.taskId
      : null;
  const patientId =
    typeof record.patientId === "string" && record.patientId.length > 0
      ? record.patientId
      : null;
  const action =
    record.action === "start" || record.action === "poll"
      ? record.action
      : null;

  if (!taskId || !patientId || !action) {
    throw new Error("Molecular tumor board queue payload is invalid");
  }

  return {
    taskId,
    patientId,
    language: typeof record.language === "string" ? record.language : undefined,
    action,
  };
}

async function processTask(
  context: WorkerContext<MolecularTumorBoardWorkerEnv>,
  message: MolecularTumorBoardQueueMessage,
  metrics: MetricsDispatcher,
  messageAttempts: number,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    taskId: message.taskId,
    patientId: message.patientId,
    attempts: messageAttempts,
  });

  const [task] = await db
    .select()
    .from(aiTasks)
    .where(
      and(
        eq(aiTasks.id, message.taskId),
        eq(aiTasks.patientId, message.patientId),
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
      ),
    )
    .limit(1);

  if (!task) {
    logger.error("Task not found in database");
    return; // Don't retry, it's gone
  }

  if (task.status === "completed" || task.status === "failed") {
    logger.info("Task already final", {
      taskStatus: task.status,
      taskLastError: task.status === "failed" ? task.lastError : undefined,
    });
    return;
  }

  // Release approval is deliberately checked after locating a legacy task so
  // the queue failure path can persist a deterministic failed state and refund
  // any existing payment reservation. It remains before payload parsing,
  // object-storage reads, and model client creation.
  assertMolecularTumorBoardReleaseApproved(context.env);

  let payload = safeParseJson<MolecularTumorBoardPayload>(task.payload);
  if (!payload) {
    throw new Error("Invalid task payload");
  }
  if (!payload.sourceDocuments) {
    throw new Error("Task payload missing source documents");
  }

  const jobLanguage = normalizeQueueLanguage(
    message.language || payload.language,
  );
  const now = new Date();
  const nowMs = now.getTime();

  const maxProcessingSeconds =
    parsePositiveInt(context.env.MTB_MAX_PROCESSING_SECONDS) ??
    DEFAULT_MAX_PROCESSING_SECONDS;
  const maxTotalSeconds =
    parsePositiveInt(context.env.MTB_MAX_TOTAL_SECONDS) ??
    DEFAULT_MAX_TOTAL_SECONDS;

  if (task.status === "processing") {
    const queuedAtMs = toEpochMs(task.queuedAt) ?? nowMs;
    const startedAtMs = toEpochMs(task.startedAt);
    const totalAgeMs = nowMs - queuedAtMs;
    const processingAgeMs = startedAtMs ? nowMs - startedAtMs : null;

    if (processingAgeMs && processingAgeMs > maxProcessingSeconds * 1000) {
      const error = "mtb_provider_error";
      logger.error("Molecular Tumor Board task timed out", {
        taskId: message.taskId,
        reason: "processing_timeout",
        maxProcessingSeconds,
        processingAgeSeconds: Math.round(processingAgeMs / 1000),
      });
      await markMolecularTumorBoardFailure(db, {
        taskId: message.taskId,
        patientId: message.patientId,
        error,
        completedAt: now,
      });
      return;
    }

    if (totalAgeMs > maxTotalSeconds * 1000) {
      const error = "mtb_provider_error";
      logger.error("Molecular Tumor Board task timed out", {
        taskId: message.taskId,
        reason: "total_timeout",
        maxTotalSeconds,
        totalAgeSeconds: Math.round(totalAgeMs / 1000),
      });
      await markMolecularTumorBoardFailure(db, {
        taskId: message.taskId,
        patientId: message.patientId,
        error,
        completedAt: now,
      });
      return;
    }
  }

  if (message.action === "poll") {
    await db
      .update(aiTasks)
      .set({ updatedAt: now })
      .where(eq(aiTasks.id, message.taskId));
    await db
      .update(molecularTumorBoardReports)
      .set({ updatedAt: now })
      .where(eq(molecularTumorBoardReports.id, message.taskId));
    logger.info("Molecular Tumor Board poll received", { status: task.status });
    return;
  }

  const model = resolveTumorBoardModel(payload.agent);
  const client = createGeminiClient(context.env);
  const traceId =
    typeof task.traceId === "string" && task.traceId.trim().length > 0
      ? task.traceId
      : crypto.randomUUID();

  const requestedPromptVersion =
    typeof payload.promptVersion === "number" &&
    Number.isFinite(payload.promptVersion)
      ? payload.promptVersion
      : PROMPT_VERSION;
  const maxAllowedPromptVersion = resolvePromptVersionForTask(context.env);
  const resolvedPromptVersion =
    requestedPromptVersion >= GROUNDED_PROMPT_VERSION &&
    maxAllowedPromptVersion >= GROUNDED_PROMPT_VERSION
      ? GROUNDED_PROMPT_VERSION
      : requestedPromptVersion >= ENHANCED_PROMPT_VERSION &&
          maxAllowedPromptVersion >= ENHANCED_PROMPT_VERSION
        ? ENHANCED_PROMPT_VERSION
        : requestedPromptVersion >= PROMPT_VERSION &&
            maxAllowedPromptVersion >= PROMPT_VERSION
          ? PROMPT_VERSION
          : LEGACY_PROMPT_VERSION;
  const schemaVersion =
    resolvedPromptVersion >= ENHANCED_PROMPT_VERSION ? 2 : 1;

  // Normalize payload upfront so any retries have consistent agent/language.
  payload = {
    ...payload,
    agent: model,
    language: jobLanguage,
    promptVersion: resolvedPromptVersion,
    schemaVersion,
  };

  // Backfill legacy tasks: older code paths didn't record attempts on ai_tasks.
  // If we see a first-attempt delivery for an already-processing task, treat it
  // as an in-flight duplicate and avoid restarting work.
  if (
    task.status === "processing" &&
    task.startedAt &&
    task.attempts === 0 &&
    messageAttempts === 1
  ) {
    await db
      .update(aiTasks)
      .set({ attempts: 1 })
      .where(
        and(
          eq(aiTasks.id, message.taskId),
          eq(aiTasks.patientId, message.patientId),
          eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
          eq(aiTasks.status, "processing"),
          eq(aiTasks.attempts, 0),
        ),
      );

    logger.info("Skipping duplicate queue message for in-flight legacy task", {
      taskStatus: task.status,
      recordedAttempts: task.attempts,
      messageAttempts,
    });
    return;
  }

  // Idempotency guard: queue messages can be delivered more than once. Claim
  // the next attempt once, and skip concurrent duplicate deliveries.
  const claimResult = await db
    .update(aiTasks)
    .set({
      status: "processing",
      attempts: messageAttempts,
      lastError: null,
      traceId,
      payload: JSON.stringify(payload),
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(aiTasks.id, message.taskId),
        eq(aiTasks.patientId, message.patientId),
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
        inArray(aiTasks.status, ["queued", "processing"]),
        lt(aiTasks.attempts, messageAttempts),
      ),
    );

  const claimChanges = resolveD1Changes(claimResult);
  if (!claimChanges) {
    logger.info("Skipping duplicate queue message for in-flight task", {
      taskStatus: task.status,
      recordedAttempts: task.attempts,
      messageAttempts,
    });
    return;
  }

  const taskWriteGuard: MolecularTumorBoardTaskWriteGuard = {
    expectedAttempts: messageAttempts,
    expectedTraceId: traceId,
  };

  await db
    .update(molecularTumorBoardReports)
    .set({
      status: "processing",
      lastError: null,
      agent: model,
      language: jobLanguage,
      promptVersion: payload.promptVersion,
      schemaVersion: payload.schemaVersion,
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(molecularTumorBoardReports.id, message.taskId),
        eq(molecularTumorBoardReports.patientId, message.patientId),
        inArray(molecularTumorBoardReports.status, ["queued", "processing"]),
      ),
    );

  logger.info("Generating Molecular Tumor Board report", {
    language: jobLanguage,
    model,
  });

  try {
    const sources = await getTumorBoardSourcesById(
      db,
      getR2Binding(context.env),
      message.patientId,
      payload.sourceDocuments,
    );
    const pathology = sources.pathologyReport;
    const genomics = sources.genomicsReport;

    if (!pathology || !genomics) {
      const error =
        "Missing required pathology or genomics report for task input.";
      logger.error(error, {
        hasPathology: !!pathology,
        hasGenomics: !!genomics,
      });
      throw new Error(error);
    }

    const lineageInsights: AnalysisLineageSourceInsight[] = [
      pathology,
      genomics,
    ].map((source) => ({
      documentId: source.documentId,
      documentInsightId: source.documentInsightId,
      sourceJobId: source.sourceJobId,
    }));

    const runExtractionPass = shouldRunTwoPassExtraction(
      context.env,
      payload.promptVersion,
    );
    const extractionOutcome = runExtractionPass
      ? await runMolecularTumorBoardExtractionPass({
          promptVersion: payload.promptVersion,
          language: jobLanguage,
          pathologyReport: pathology,
          genomicsReport: genomics,
          logger,
          generateReport: (extractionPrompt) =>
            generateMolecularTumorBoardReport(client, {
              prompt: extractionPrompt,
              model,
              enableSearch: false,
            }),
        })
      : ({
          attempted: false,
          succeeded: false,
          extraction: null,
          parserError: null,
        } satisfies MolecularTumorBoardExtractionOutcome);

    if (extractionOutcome.attempted && !extractionOutcome.succeeded) {
      logger.warn("Molecular tumor board extraction JSON unavailable", {
        parserError: extractionOutcome.parserError,
      });
    }

    const prompt = buildMolecularTumorBoardPrompt({
      promptVersion: payload.promptVersion,
      language: jobLanguage,
      pathologyReport: pathology,
      genomicsReport: genomics,
      extraction: extractionOutcome.extraction,
    });

    const extractionPromptChars = runExtractionPass
      ? buildMolecularTumorBoardExtractionPrompt({
          promptVersion: payload.promptVersion,
          language: jobLanguage,
          pathologyReport: pathology,
          genomicsReport: genomics,
        }).length
      : 0;

    payload = {
      ...payload,
      inputMetrics: {
        pathologyChars: pathology.extractedText.length,
        genomicsChars: genomics.extractedText.length,
        totalChars: prompt.length + extractionPromptChars,
      },
    };

    await db
      .update(aiTasks)
      .set({
        payload: JSON.stringify(payload),
        updatedAt: new Date(),
      })
      .where(
        buildMolecularTumorBoardTaskWhere({
          taskId: message.taskId,
          patientId: message.patientId,
          statuses: ["processing"],
          guard: taskWriteGuard,
        }),
      );

    const useGroundedEvidenceV1 =
      context.env.GROUNDED_EVIDENCE_V1_MTB === "true" &&
      payload.promptVersion >= GROUNDED_PROMPT_VERSION;
    let groundingStatus: "verified" | "partial" | null = null;
    let groundingFailureCode: GroundedEvidenceError["code"] | null = null;
    let groundedEvidenceBundle: GroundedEvidenceBundleV1 | null =
      isGroundedEvidenceBundleV1(payload.groundedEvidenceBundle)
        ? payload.groundedEvidenceBundle
        : null;
    let groundedClaims: GroundedClaimV1[] = [];
    if (useGroundedEvidenceV1) {
      try {
        if (!groundedEvidenceBundle) {
          const collector = new GoogleInteractionsGroundedEvidenceCollector({
            apiKey: client.apiKey,
          });
          groundedEvidenceBundle = await collector.collect({
            model,
            prompt: buildMolecularTumorBoardExternalEvidencePrompt(
              extractionOutcome.extraction,
              jobLanguage,
            ),
          });
          payload = {
            ...payload,
            groundedEvidenceBundle,
          };
          await db
            .update(aiTasks)
            .set({ payload: JSON.stringify(payload), updatedAt: new Date() })
            .where(
              buildMolecularTumorBoardTaskWhere({
                taskId: message.taskId,
                patientId: message.patientId,
                statuses: ["processing"],
                guard: taskWriteGuard,
              }),
            );
        }
        const transformer = new GoogleGroundedEvidenceTransformer(
          client.google as never,
        );
        groundedClaims = await transformer.transform(groundedEvidenceBundle, {
          model,
          allowedTopics: [
            "treatment_alternative",
            "trial",
            "emerging_therapy",
            "immunotherapy",
            "cell_therapy",
            "hereditary",
            "care_team_question",
            "guideline",
            "resistance",
          ],
        });
        groundingStatus = "verified";
      } catch (error) {
        if (!(error instanceof GroundedEvidenceError)) throw error;
        groundingStatus = "partial";
        groundingFailureCode = error.code;
        groundedEvidenceBundle = null;
        groundedClaims = [];
        logger.warn("Tumor board external evidence was not assessed", {
          failureCode: error.code,
        });
      }
    }

    let reportMarkdown: string;
    let qualityResolution: Awaited<
      ReturnType<typeof ensureMolecularTumorBoardReportQuality>
    >;
    if (useGroundedEvidenceV1 && groundingStatus) {
      reportMarkdown = buildDeterministicMolecularTumorBoardReport({
        language: jobLanguage,
        extraction: extractionOutcome.extraction,
        groundingStatus,
        bundle: groundedEvidenceBundle,
        claims: groundedClaims,
      });
      const quality = assessMolecularTumorBoardReportQuality({
        reportMarkdown,
        promptVersion: payload.promptVersion,
        groundingStatus,
      });
      qualityResolution = {
        reportMarkdown,
        quality,
        retryUsed: false,
        selectedAttempt: "initial" as const,
      };
    } else {
      const initialReport = await generateMolecularTumorBoardReport(client, {
        prompt,
        model,
      });
      qualityResolution = await ensureMolecularTumorBoardReportQuality({
        taskId: message.taskId,
        language: jobLanguage,
        promptVersion: payload.promptVersion,
        originalPrompt: prompt,
        initialReport,
        logger,
        metrics,
        requestId: context.requestId,
        generateReport: (correctionPrompt) =>
          generateMolecularTumorBoardReport(client, {
            prompt: correctionPrompt,
            model,
          }),
      });
      reportMarkdown = await applyLanguageGuardrail(
        client,
        {
          taskId: message.taskId,
          expectedLanguage: jobLanguage,
        },
        qualityResolution.reportMarkdown,
        logger,
        metrics,
        context.requestId,
      );
    }

    reportMarkdown = cleanMolecularTumorBoardReportMarkdown(reportMarkdown);

    const deliveredQuality = assessMolecularTumorBoardReportQuality({
      reportMarkdown,
      promptVersion: payload.promptVersion,
      ...(groundingStatus ? { groundingStatus } : {}),
    });
    if (!deliveredQuality.isValid) {
      throw new Error(
        `Molecular tumor board report failed final quality validation: missing=${deliveredQuality.sectionCoverage.missingKeys.join(",")}; underDepth=${deliveredQuality.sectionCoverage.underDepthKeys.join(",")}`,
      );
    }

    const completedAt = new Date();
    const directReferences = groundedEvidenceBundle
      ? groundedEvidenceBundle.sources.map((source) => ({
          id: source.id,
          type: "external" as const,
          title: source.title,
          date: null,
          freshness: "current" as const,
          url: source.url,
        }))
      : useGroundedEvidenceV1
        ? []
        : extractLegacyModelAuthoredReferences(reportMarkdown);
    const provenanceFindings =
      extractionOutcome.extraction?.factProvenance?.map((fact) => ({
        statement: `${fact.fact} (${fact.sourceRef}, ${fact.locator})`,
        priority: "high" as const,
        certainty: "high" as const,
        evidenceRefs: [fact.sourceRef],
      })) ?? [];
    const alterationFindings = extractionOutcome.extraction
      ? [
          ...extractionOutcome.extraction.alterations.snvIndel,
          ...extractionOutcome.extraction.alterations.cnv,
          ...extractionOutcome.extraction.alterations.fusionRearrangement,
        ]
          .slice(0, 20)
          .map((alteration) => ({
            statement: Object.values(alteration).filter(Boolean).join(" "),
            priority: "high" as const,
            certainty: "moderate" as const,
            evidenceRefs: ["patient:genomics"],
          }))
          .filter((finding) => Boolean(finding.statement))
      : [];
    const groundedFindings = groundedClaims.map((claim) => ({
      statement: claim.statement,
      priority: "standard" as const,
      certainty: "moderate" as const,
      evidenceRefs: claim.sourceRefs,
    }));
    const reportManifest =
      payload.schemaVersion === 2
        ? await buildAnalysisReportManifestV2({
            engine: "molecular_tumor_board",
            versions: {
              promptVersion: payload.promptVersion,
              schemaVersion: payload.schemaVersion,
            },
            audience: "patient",
            language: jobLanguage,
            generatedAt: completedAt,
            inputSnapshotIdentity:
              task.idempotencyKey ?? `${message.taskId}:${traceId}`,
            assessmentStatus:
              groundingStatus === "partial" ||
              extractionOutcome.extraction?.sourceGaps.length
                ? "partial"
                : "assessed",
            bottomLine:
              provenanceFindings[0]?.statement ??
              alterationFindings[0]?.statement ??
              "Molecular findings require clinician review in tumor context.",
            keyFindings: [
              ...provenanceFindings,
              ...alterationFindings,
              ...groundedFindings,
            ].slice(0, 30),
            dataGaps:
              extractionOutcome.extraction?.sourceGaps.map((details) => ({
                title: details,
                details,
                priority: "high" as const,
                evidenceRefs: ["patient:pathology", "patient:genomics"],
              })) ?? [],
            discussionItems: [
              ...(extractionOutcome.extraction?.conflicts?.map((conflict) => ({
                question: `Resolve conflicting ${conflict.topic} values across source reports.`,
                priority: "high" as const,
                evidenceRefs: ["patient:pathology", "patient:genomics"],
              })) ?? []),
              {
                question:
                  "Which findings are clinically actionable in this tumor type and disease setting?",
                priority: "high",
                evidenceRefs: ["patient:pathology", "patient:genomics"],
              },
              {
                question:
                  "Which regulatory status, resistance mechanisms, and therapy limitations apply?",
                priority: "high",
                evidenceRefs: directReferences.map((source) => source.id),
              },
            ],
            limitations: [
              "This molecular tumor board draft is not a treatment directive or dosing recommendation.",
              "OCR, assay scope, tumor context, and evolving external evidence can limit interpretation.",
            ],
            sources: [
              {
                id: "patient:pathology",
                type: "patient",
                title: "Pathology report OCR",
                date: pathology.updatedAt ?? pathology.uploadedAt,
                freshness: "current",
              },
              {
                id: "patient:genomics",
                type: "patient",
                title: "Genomics report OCR",
                date: genomics.updatedAt ?? genomics.uploadedAt,
                freshness: "current",
              },
              ...directReferences,
            ],
          })
        : null;

    const ownsCompletion = await db
      .update(aiTasks)
      .set({ updatedAt: completedAt })
      .where(
        buildMolecularTumorBoardTaskWhere({
          taskId: message.taskId,
          patientId: message.patientId,
          statuses: ["processing"],
          guard: taskWriteGuard,
        }),
      )
      .returning({ id: aiTasks.id });

    if (ownsCompletion.length === 0) {
      logger.warn("Skipping stale completion for reclaimed MTB attempt", {
        taskId: message.taskId,
        patientId: message.patientId,
        attempts: messageAttempts,
      });
      return;
    }

    await upsertTumorBoardOutput(db, {
      taskId: message.taskId,
      reportMarkdown,
      extraction: extractionOutcome.extraction,
      metadata: {
        model,
        language: jobLanguage,
        generatedAt: completedAt.toISOString(),
        promptVersion: payload.promptVersion,
        searchTool: "googleSearch",
        ...(groundingStatus
          ? {
              groundingStatus,
              failureCode: groundingFailureCode,
              groundedEvidenceBundle,
              sourceDirectory:
                groundedEvidenceBundle?.sources.map((source) => ({
                  id: source.id,
                  title: source.title,
                  url: source.url,
                })) ?? [],
              claimReferences: groundedClaims.map((claim) => ({
                claimId: claim.id,
                sourceRefs: claim.sourceRefs,
              })),
            }
          : {}),
        extraction: {
          attempted: extractionOutcome.attempted,
          succeeded: extractionOutcome.succeeded,
          parserError: extractionOutcome.parserError,
          summary: extractionOutcome.extraction
            ? summarizeStructuredExtraction(extractionOutcome.extraction)
            : null,
        },
        quality: {
          isValid: qualityResolution.quality.isValid,
          retryUsed: qualityResolution.retryUsed,
          selectedAttempt: qualityResolution.selectedAttempt,
          wordCount: qualityResolution.quality.wordCount,
          inlineCitationCount: qualityResolution.quality.inlineCitationCount,
          referenceCount: qualityResolution.quality.referenceCount,
          sectionCoverage: qualityResolution.quality.sectionCoverage.matched,
          requiredSections: qualityResolution.quality.sectionCoverage.required,
          missingSectionKeys:
            qualityResolution.quality.sectionCoverage.missingKeys,
          underDepthSectionKeys:
            qualityResolution.quality.sectionCoverage.underDepthKeys,
        },
      },
    });

    await db
      .update(molecularTumorBoardReports)
      .set({
        status: "completed",
        reportMarkdown,
        schemaVersion: payload.schemaVersion,
        reportManifest: reportManifest ? JSON.stringify(reportManifest) : null,
        metadata: groundingStatus
          ? JSON.stringify({
              groundingStatus,
              failureCode: groundingFailureCode,
              sourceDirectory:
                groundedEvidenceBundle?.sources.map((source) => ({
                  id: source.id,
                  title: source.title,
                  url: source.url,
                })) ?? [],
              claimReferences: groundedClaims.map((claim) => ({
                claimId: claim.id,
                sourceRefs: claim.sourceRefs,
              })),
            })
          : null,
        lastError: null,
        completedAt,
        updatedAt: completedAt,
      })
      .where(eq(molecularTumorBoardReports.id, message.taskId));

    const finalizedTask = await db
      .update(aiTasks)
      .set({
        status: "completed",
        lastError: null,
        completedAt,
        updatedAt: completedAt,
      })
      .where(
        buildMolecularTumorBoardTaskWhere({
          taskId: message.taskId,
          patientId: message.patientId,
          statuses: ["processing"],
          guard: taskWriteGuard,
        }),
      )
      .returning({ id: aiTasks.id });

    if (finalizedTask.length === 0) {
      logger.warn("Skipping stale completion for reclaimed MTB attempt", {
        taskId: message.taskId,
        patientId: message.patientId,
        attempts: messageAttempts,
      });
      return;
    }

    await completePersistedAnalysisReportUpgradeByJob({
      database: db,
      engine: "molecular_tumor_board",
      jobId: message.taskId,
      generatedVersions: {
        promptVersion: payload.promptVersion,
        schemaVersion: payload.schemaVersion,
      },
      completedAt: completedAt.toISOString(),
    });
    await finalizeJobPayment(db, message.taskId, "molecular_tumor_board", true);

    await enqueueReportPdfJob({
      queue: context.bindings.queues.pdf,
      logger,
      reportType: "mtb",
      reportId: message.taskId,
      patientId: message.patientId,
      language: jobLanguage,
      traceId: message.taskId,
      metadata: {
        model,
        promptVersion: payload.promptVersion,
      },
    });

    const lineageContextHash = task.idempotencyKey;
    if (lineageContextHash) {
      context.execution.waitUntil(
        (async () => {
          try {
            // MTB runs from an explicit pathology/genomics pair, not a
            // patient_context_snapshots row. The report input hash is only a
            // provenance grouping key, and the selected insight IDs must stay
            // tied to the prompt inputs even if newer insights arrive later.
            await recordAnalysisLineageForInsights({
              db,
              patientId: message.patientId,
              contextHash: lineageContextHash,
              analysisType: "molecular_tumor_board",
              analysisRunId: message.taskId,
              insights: lineageInsights,
            });
          } catch (error) {
            const lineageError =
              error instanceof Error ? error : new Error(String(error));
            logger.warn("Failed to record molecular tumor board lineage", {
              error: lineageError.message,
            });
          }
        })(),
      );
    }

    logger.info("Molecular Tumor Board report completed successfully", {
      model,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    throw attachTaskWriteGuard(failure, taskWriteGuard);
  }
}

export function buildMolecularTumorBoardExternalEvidencePrompt(
  extraction: MolecularTumorBoardExtractionOutcome["extraction"],
  language: LanguageCode,
) {
  if (!extraction) {
    throw new Error("Structured source extraction is required for research");
  }
  const brief = buildDeidentifiedResearchBrief(extraction);
  return [
    "Use Google Search to research current therapy evidence, guidelines, resistance mechanisms, immunotherapy, cell therapy (including CAR-T, CAR-NK, and TCR-T), hereditary or germline implications, and clinical trials for this molecular tumor context.",
    "Search each of immunotherapy, cell therapy, and hereditary or germline implications explicitly rather than assuming a general therapy search covers them.",
    "Include evidence-grounded questions that the patient can discuss with the treating care team.",
    "Answer in natural text and attach a provider citation to every external clinical statement.",
    "Do not output JSON, URLs, patient identifiers, treatment directives, or dosing instructions.",
    `Response language: ${language}.`,
    `De-identified molecular research brief: ${brief}`,
  ].join("\n\n");
}

function extractLegacyModelAuthoredReferences(reportMarkdown: string) {
  return Array.from(
    new Set(reportMarkdown.match(/https:\/\/[^\s)\]]+/gu) ?? []),
  )
    .slice(0, 30)
    .flatMap((url, index) => {
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "https:") return [];
        return [
          {
            id: `external:${index + 1}`,
            type: "external" as const,
            title: parsed.hostname,
            date: null,
            freshness: "unknown" as const,
            url,
          },
        ];
      } catch {
        return [];
      }
    });
}

// ---------------------------------------------------------------------------
// Business Logic Helpers (Adapted for Worker)
// ---------------------------------------------------------------------------
