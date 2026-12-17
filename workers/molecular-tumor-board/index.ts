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
import { generateGeminiContent } from "@workers/shared/gemini-request";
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
import { consumeLlmJobDelivery } from "@workers/shared/llm-jobs/delivery";
import { isLlmJobRuntimeV2MtbEnabled } from "@workers/shared/llm-jobs/flags";
import { createMtbOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import type {
  LlmJobDeliveryOutcome,
  LlmJobWriteGuard,
} from "@workers/shared/llm-jobs/types";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import { finalizeJobPayment } from "@workers/shared/payment";
import { recordProviderFailure } from "@workers/shared/provider-diagnostics";
import {
  llmJobQueueMessageSchema,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { withStagingMaintenance } from "@workers/shared/staging-maintenance";
import { and, eq, inArray, lt } from "drizzle-orm";
import {
  isMtbGoogleSearchEnabled,
  type MtbResult,
  mtbExtractionSchema,
} from "~/lib/analysis-report/mtb-result";
import { renderMtbResultMarkdown } from "~/lib/analysis-report/mtb-result-markdown";
import { buildAnalysisReportManifestV2 } from "~/lib/analysis-report/normalization";
import { MOLECULAR_TUMOR_BOARD_MODEL } from "~/lib/constants/molecular-tumor-board";
import { sha256Hex } from "~/lib/crypto/hash";
import { aiTasks, molecularTumorBoardReports } from "~/lib/database/schema";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";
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
  GROUNDED_PROMPT_VERSION,
  getRetryDelaySeconds,
  LEGACY_PROMPT_VERSION,
  MAX_QUEUE_ATTEMPTS,
  MOLECULAR_TUMOR_BOARD_QUEUE_NAME,
  MOLECULAR_TUMOR_BOARD_TASK_TYPE,
  PROMPT_VERSION,
} from "./constants";
import { projectMtbExtraction } from "./fact-evidence";
import {
  resolveCachedMtbInterpretation,
  runMtbInterpretation,
} from "./interpretation";
import {
  attachTaskWriteGuard,
  buildMolecularTumorBoardTaskWhere,
  markMolecularTumorBoardFailure,
  readTaskWriteGuard,
  upsertTumorBoardOutput,
} from "./persistence";
import {
  buildDeterministicMolecularTumorBoardReport,
  buildMolecularTumorBoardEvidencePacket,
  buildMolecularTumorBoardExtractionPrompt,
  buildMtbInterpretationPrompt,
  runMolecularTumorBoardExtractionPass,
  summarizeStructuredExtraction,
} from "./prompts";
import {
  assessMolecularTumorBoardReportQuality,
  assessMtbResultQuality,
} from "./quality";
import { assembleMtbResult, finalizeMtbResult } from "./result-assembly";
import { buildMtbResultManifest, mtbManifestFindings } from "./result-manifest";
import { loadPinnedTumorBoardSources } from "./sources";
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

const diagnostics = createLogger("molecular-tumor-board-worker");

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
  input: { prompt: string; model: string; deadlineAt: number },
): Promise<string> {
  let response: GenerateContentResponse;
  try {
    response = await generateGeminiContent(
      client.google.models,
      {
        model: input.model,
        contents: [{ role: "user", parts: [{ text: input.prompt }] }],
        config: {
          maxOutputTokens: 65536,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      },
      input.deadlineAt,
    );
  } catch (error) {
    const { httpStatus, timeoutStage, retryAfterMs } = providerDiagnostics(
      error,
      input.model,
      "generate_content",
    );
    diagnostics.warn("analysis_provider_failure", {
      httpStatus,
      timeoutStage,
      retryAfterMs,
    });
    if (error instanceof DOMException && error.name === "TimeoutError")
      throw error;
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

// ---------------------------------------------------------------------------
// Worker Logic
// ---------------------------------------------------------------------------

const handlers = {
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
      const canonical = runtimeV2Enabled
        ? llmJobQueueMessageSchema.safeParse(msg.body)
        : null;
      if (canonical?.success) {
        await consumeLlmJobDelivery(
          db,
          msg,
          canonical.data,
          {
            worker: "molecular-tumor-board",
            leaseMs,
            retryDelaySeconds: getRetryDelaySeconds(1),
            owner: mtbDeliveryOwner(db),
            execute: (job, guard) =>
              execute(
                msg,
                hydrateMtbMessageFromCanonicalJob(job),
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
      let payload: MolecularTumorBoardQueueMessage;
      try {
        payload = parseMtbQueueMessage(msg.body);
      } catch (error) {
        context.logger.error("Invalid MTB queue message", {
          messageId: msg.id,
          error: error instanceof Error ? error.message : String(error),
        });
        msg.ack();
        continue;
      }
      const outcome = await execute(msg, payload, null);
      await outcome.afterCommit?.();
      if (outcome.status === "retry")
        msg.retry({ delaySeconds: outcome.delaySeconds });
      else msg.ack();
    }

    async function execute(
      msg: Message<unknown>,
      payload: MolecularTumorBoardQueueMessage,
      canonicalGuard: LlmJobWriteGuard | null,
      leaseDeadlineAt?: number,
    ): Promise<LlmJobDeliveryOutcome> {
      const startedAt = Date.now();
      try {
        const failureCode = await processTask(
          { ...context, executionGuard: canonicalGuard },
          payload,
          metrics,
          canonicalGuard?.attempt ?? msg.attempts,
          leaseDeadlineAt,
        );

        if (canonicalGuard && failureCode)
          return { status: "failed", code: failureCode };
        return {
          status: "completed",
          afterCommit: async () => {
            metrics.queueJob({
              queue: MOLECULAR_TUMOR_BOARD_QUEUE_NAME,
              jobType: "molecular-tumor-board",
              status: "succeeded",
              durationMs: Date.now() - startedAt,
              attempts: msg.attempts,
              traceId: payload.taskId,
              requestId: context.requestId,
            });
          },
        };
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

        if (retryable) {
          const reset = () =>
            resetMtbRetryProjection(db, payload, taskWriteGuard);
          if (canonicalGuard) {
            return {
              status: "retry",
              code: failure.message,
              delaySeconds: retryDelaySeconds,
              afterCommit: async () => {
                await reset();
              },
            };
          }
          if (!(await reset())) {
            context.logger.warn(
              "Skipping retry reset for stale reclaimed MTB attempt",
              {
                taskId: payload.taskId,
                patientId: payload.patientId,
                attempts: msg.attempts,
              },
            );
            return { status: "completed" };
          }
          return {
            status: "retry",
            code: failure.message,
            delaySeconds: retryDelaySeconds,
          };
        }
        const failureCode = classifyMolecularTumorBoardFailure(failure);
        if (canonicalGuard) return { status: "failed", code: failureCode };
        const markedFailed = await markMolecularTumorBoardFailure(db, {
          taskId: payload.taskId,
          patientId: payload.patientId,
          error: failureCode,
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
        return { status: "failed", code: failureCode };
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

export default withStagingMaintenance("molecular-tumor-board", handlers);

// Canonical diagnostics are intentionally coarser than the four public MTB
// report codes. Restore only those known codes to the family projection.
function mtbDeliveryOwner(
  db: ReturnType<typeof getWorkerDb>,
): ReturnType<typeof createMtbOwnerTerminalizer> {
  const owner = createMtbOwnerTerminalizer(db);
  return {
    ...owner,
    fail: (job, safeCode) => {
      const intent = safeParseJson<{ code?: unknown }>(job.terminalOutcome);
      const code = intent?.code;
      return owner.fail(
        job,
        code === "mtb_manifest_version_mismatch" ||
          code === "mtb_structured_output_invalid" ||
          code === "mtb_source_unavailable" ||
          code === "mtb_provider_error"
          ? code
          : safeCode,
      );
    },
  };
}

async function resetMtbRetryProjection(
  db: ReturnType<typeof getWorkerDb>,
  payload: MolecularTumorBoardQueueMessage,
  guard: MolecularTumorBoardTaskWriteGuard | null | undefined,
) {
  const now = new Date();
  const retried = await db
    .update(aiTasks)
    .set({ status: "queued", lastError: null, startedAt: null, updatedAt: now })
    .where(
      buildMolecularTumorBoardTaskWhere({
        taskId: payload.taskId,
        patientId: payload.patientId,
        statuses: ["queued", "processing"],
        guard,
      }),
    )
    .returning({ id: aiTasks.id });
  if (!retried.length) return false;
  await db
    .update(molecularTumorBoardReports)
    .set({ status: "queued", lastError: null, startedAt: null, updatedAt: now })
    .where(
      and(
        eq(molecularTumorBoardReports.id, payload.taskId),
        eq(molecularTumorBoardReports.patientId, payload.patientId),
        inArray(molecularTumorBoardReports.status, ["queued", "processing"]),
      ),
    );
  return true;
}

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
            ownerTerminalizer: mtbDeliveryOwner(db),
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
  _metrics: MetricsDispatcher,
  messageAttempts: number,
  leaseDeadlineAt?: number,
) {
  const db = getWorkerDb(context.env, context.executionGuard);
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

  // A legacy notification (including a poll) cannot acquire a preparing
  // direct start or a Case Refresh generation before/after registration.
  if (
    !context.executionGuard &&
    (task.idempotencyKey?.startsWith("case-refresh-item:") ||
      (task.mtbStartState && task.mtbStartState !== "legacy"))
  )
    return;

  if (task.status === "completed" || task.status === "failed") {
    logger.info("Task already final", {
      taskStatus: task.status,
      taskLastError: task.status === "failed" ? task.lastError : undefined,
    });
    return task.status === "failed"
      ? (task.lastError ?? "mtb_provider_error")
      : undefined;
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

  const queuedAtMs = toEpochMs(task.queuedAt) ?? nowMs;
  // Both paid generation passes share the claimed attempt and total task budgets.
  const deadlineAt = Math.min(
    nowMs + maxProcessingSeconds * 1000,
    queuedAtMs + maxTotalSeconds * 1000,
    leaseDeadlineAt ?? Number.POSITIVE_INFINITY,
  );
  if (task.status === "processing") {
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
      if (context.executionGuard) return error;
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
      if (context.executionGuard) return error;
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
    requestedPromptVersion >= 8 && maxAllowedPromptVersion >= 8
      ? 8
      : requestedPromptVersion >= GROUNDED_PROMPT_VERSION &&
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
    const sourceReport = await db.query.molecularTumorBoardReports.findFirst({
      columns: { inputHash: true },
      where: and(
        eq(molecularTumorBoardReports.id, message.taskId),
        eq(molecularTumorBoardReports.patientId, message.patientId),
      ),
    });
    const inputHash = sourceReport?.inputHash;
    if (!inputHash || !/^[a-f0-9]{64}$/u.test(inputHash))
      throw new Error("MTB_SOURCE_DIGEST_MISMATCH");
    const sources = await loadPinnedTumorBoardSources(
      getR2Binding(context.env),
      message.patientId,
      payload,
      inputHash,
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

    // Enforce complete role coverage before even reusing a cached result.
    if (payload.promptVersion >= ENHANCED_PROMPT_VERSION) {
      buildMolecularTumorBoardEvidencePacket({
        pathologyReport: pathology,
        genomicsReport: genomics,
      });
    }
    const sourceProof = {
      sourceDigest: payload.sourcePackage?.digest ?? "",
      sourceText: {
        "patient:pathology": pathology.extractedText,
        "patient:genomics": genomics.extractedText,
      },
    };
    const runExtractionPass = shouldRunTwoPassExtraction(
      context.env,
      payload.promptVersion,
    );
    const extractionInputDigest = await sha256Hex(
      JSON.stringify({
        source: sourceProof.sourceDigest,
        evidenceContract: "mtb-exact-facts-v3",
        model,
        language: jobLanguage,
        promptVersion: payload.promptVersion,
      }),
    );
    const cachedExtraction = mtbExtractionSchema.safeParse(
      payload.structuredExtraction,
    );
    const extractionOutcome =
      payload.promptVersion >= 8 &&
      payload.extractionInputDigest === extractionInputDigest &&
      cachedExtraction.success
        ? {
            attempted: true,
            succeeded: true,
            extraction: cachedExtraction.data,
            parserError: null,
          }
        : runExtractionPass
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
                  deadlineAt,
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

    const provenanceGap =
      getMergedDictionary(jobLanguage).dashboard.molecularTumorBoard.result.gaps
        .provenance;
    extractionOutcome.extraction = projectMtbExtraction(
      extractionOutcome.extraction,
      sourceProof,
      provenanceGap,
    ).projected;
    const incompleteProvenance =
      extractionOutcome.extraction?.sourceGaps.includes(provenanceGap);

    if (payload.promptVersion >= 8 && extractionOutcome.extraction) {
      payload = {
        ...payload,
        extractionInputDigest,
        structuredExtraction: extractionOutcome.extraction,
      };
    }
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
        totalChars: extractionPromptChars,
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
      !incompleteProvenance &&
      payload.googleSearch !== false &&
      isMtbGoogleSearchEnabled(context.env, payload.promptVersion);
    let groundingStatus: "verified" | "partial" = "partial";
    let groundingFailureCode: GroundedEvidenceError["code"] | null = null;
    const researchInputDigest = await sha256Hex(
      JSON.stringify({
        source: sourceProof.sourceDigest,
        evidenceContract: "mtb-exact-facts-v3",
        extraction: extractionOutcome.extraction,
        language: jobLanguage,
        promptVersion: payload.promptVersion,
      }),
    );
    let groundedEvidenceBundle: GroundedEvidenceBundleV1 | null =
      useGroundedEvidenceV1 &&
      isGroundedEvidenceBundleV1(payload.groundedEvidenceBundle) &&
      payload.groundedEvidenceInputDigest === researchInputDigest
        ? payload.groundedEvidenceBundle
        : null;
    let groundedClaims: GroundedClaimV1[] = [];
    if (
      useGroundedEvidenceV1 &&
      (payload.promptVersion < 8 || extractionOutcome.extraction)
    ) {
      try {
        if (!groundedEvidenceBundle) {
          const collector = new GoogleInteractionsGroundedEvidenceCollector({
            apiKey: client.apiKey,
          });
          groundedEvidenceBundle = await collector.collect({
            model,
            deadlineAt,
            prompt: buildMolecularTumorBoardExternalEvidencePrompt(
              extractionOutcome.extraction,
              jobLanguage,
            ),
          });
          payload = {
            ...payload,
            groundedEvidenceBundle,
            groundedEvidenceInputDigest: researchInputDigest,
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
          client.google,
        );
        groundedClaims = await transformer.transform(groundedEvidenceBundle, {
          model,
          deadlineAt,
          allowedTopics: [
            "treatment_alternative",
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

    let structuredResult: MtbResult | null = null;
    let tierDowngrades = 0;
    if (payload.promptVersion >= 8) {
      const interpretationInputDigest = await sha256Hex(
        JSON.stringify({
          researchInputDigest,
          groundedClaims,
          groundingStatus,
        }),
      );
      const interpretation =
        incompleteProvenance || !extractionOutcome.extraction
          ? null
          : await resolveCachedMtbInterpretation({
              digest: interpretationInputDigest,
              cachedDigest: payload.interpretationInputDigest,
              cached: payload.interpretation,
              generate: () =>
                runMtbInterpretation({
                  prompt: buildMtbInterpretationPrompt({
                    extraction: extractionOutcome.extraction,
                    language: jobLanguage,
                    pathologyReport: pathology,
                    genomicsReport: genomics,
                    claims: groundedClaims,
                  }),
                  generateReport: (prompt) =>
                    generateMolecularTumorBoardReport(client, {
                      prompt,
                      model,
                      deadlineAt,
                    }),
                }),
            });
      const finalized = finalizeMtbResult({
        extraction: extractionOutcome.extraction,
        interpretation,
        language: jobLanguage,
        groundingStatus,
        bundle: groundedEvidenceBundle,
        ...sourceProof,
        claims: groundedClaims,
      });
      structuredResult = finalized.result;
      tierDowngrades = finalized.tierDowngrades;
      // Checkpoint the published projection, never unchecked discussion
      // quotations. Retries still reuse the interpretation pass.
      payload = {
        ...payload,
        interpretation: interpretation
          ? {
              summary: structuredResult.summary,
              alterations: structuredResult.alterations.map(
                ({ id, tier, clinicalNotes }) => ({ id, tier, clinicalNotes }),
              ),
              discussionItems: structuredResult.discussionItems,
              limitations: structuredResult.limitations,
            }
          : null,
        interpretationInputDigest,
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
      _metrics.record("report.tierDowngrades", {
        dims: { worker: "molecular-tumor-board" },
        values: { tierDowngrades },
        traceId: message.taskId,
        requestId: context.requestId,
      });
    }
    let reportMarkdown = structuredResult
      ? renderMtbResultMarkdown(
          structuredResult,
          getMergedDictionary(jobLanguage).dashboard.molecularTumorBoard.result,
        )
      : buildDeterministicMolecularTumorBoardReport({
          language: jobLanguage,
          extraction: extractionOutcome.extraction,
          groundingStatus,
          bundle: groundedEvidenceBundle,
          claims: groundedClaims,
        });
    reportMarkdown = cleanMolecularTumorBoardReportMarkdown(reportMarkdown);
    const deliveredQuality = structuredResult
      ? assessMtbResultQuality(structuredResult)
      : assessMolecularTumorBoardReportQuality({
          reportMarkdown,
          promptVersion: payload.promptVersion,
          groundingStatus,
        });
    if (!deliveredQuality.isValid)
      throw new Error(
        "Molecular tumor board report failed final quality validation",
      );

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
      : [];
    const facts =
      structuredResult ??
      assembleMtbResult({
        ...sourceProof,
        language: jobLanguage,
        extraction: extractionOutcome.extraction,
        interpretation: null,
        groundingStatus,
        bundle: groundedEvidenceBundle,
      });
    const provenanceFindings = mtbManifestFindings(facts);
    const incompleteFacts =
      !provenanceFindings.length ||
      [...facts.alterations, ...facts.biomarkers].some(
        (item) => !item.evidence.length,
      );
    const groundedFindings = groundedClaims.map((claim) => ({
      statement: claim.statement,
      priority: "standard" as const,
      certainty: "moderate" as const,
      evidenceRefs: claim.sourceRefs,
    }));
    const reportManifest = structuredResult
      ? await buildMtbResultManifest(structuredResult, {
          promptVersion: payload.promptVersion,
          generatedAt: completedAt,
          inputSnapshotIdentity: inputHash,
        })
      : payload.schemaVersion === 2
        ? await buildAnalysisReportManifestV2({
            engine: "molecular_tumor_board",
            versions: {
              promptVersion: payload.promptVersion,
              schemaVersion: payload.schemaVersion,
            },
            audience: "patient",
            language: jobLanguage,
            generatedAt: completedAt,
            inputSnapshotIdentity: inputHash,
            assessmentStatus:
              groundingStatus === "partial" ||
              incompleteFacts ||
              extractionOutcome.extraction?.sourceGaps.length
                ? "partial"
                : "assessed",
            bottomLine:
              provenanceFindings[0]?.statement ??
              "Molecular findings require clinician review in tumor context.",
            keyFindings: [...provenanceFindings, ...groundedFindings].slice(
              0,
              30,
            ),
            dataGaps: [
              ...(extractionOutcome.extraction?.sourceGaps ?? []),
              ...(incompleteFacts
                ? [
                    getMergedDictionary(jobLanguage).dashboard
                      .molecularTumorBoard.result.gaps.provenance,
                  ]
                : []),
            ].map((details) => ({
              title: details,
              details,
              priority: "high" as const,
              evidenceRefs: [],
            })),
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
                evidenceRefs: [],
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
      structuredResult,
      extraction: extractionOutcome.extraction,
      metadata: {
        model,
        language: jobLanguage,
        generatedAt: completedAt.toISOString(),
        promptVersion: payload.promptVersion,
        searchTool: useGroundedEvidenceV1 ? "googleSearch" : null,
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
          ...deliveredQuality,
          tierDowngrades,
          retryUsed: false,
          selectedAttempt: "initial",
        },
      },
    });

    await db
      .update(molecularTumorBoardReports)
      .set({
        status: "completed",
        reportMarkdown,
        structuredResult: structuredResult
          ? JSON.stringify(structuredResult)
          : null,
        resultSchema: structuredResult?.schema ?? null,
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
    if (!context.executionGuard)
      await finalizeJobPayment(
        db,
        message.taskId,
        "molecular_tumor_board",
        true,
      );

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

    const lineageContextHash = inputHash;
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
    const failure =
      error instanceof DOMException && error.name === "TimeoutError"
        ? new HttpError(408, "Molecular tumor board generation timed out", {
            cause: error,
          })
        : error instanceof Error
          ? error
          : new Error(String(error));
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
    "Use Google Search to research current therapy evidence, guidelines, resistance mechanisms, immunotherapy, cell therapy (including CAR-T, CAR-NK, and TCR-T), hereditary or germline implications for this molecular tumor context. Do not recommend clinical trials; trial matching is a separate feature.",
    "Search each of immunotherapy, cell therapy, and hereditary or germline implications explicitly rather than assuming a general therapy search covers them.",
    "Include evidence-grounded questions that the patient can discuss with the treating care team.",
    "Answer in natural text and attach a provider citation to every external clinical statement.",
    "Do not output JSON, URLs, patient identifiers, treatment directives, or dosing instructions.",
    `Response language: ${language}.`,
    `De-identified molecular research brief: ${brief}`,
  ].join("\n\n");
}

// ---------------------------------------------------------------------------
// Business Logic Helpers (Adapted for Worker)
// ---------------------------------------------------------------------------
