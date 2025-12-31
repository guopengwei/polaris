import {
  type GenerateContentResponse,
  GoogleGenAI,
  ThinkingLevel,
} from "@google/genai";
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
import { normalizeQueueLanguage } from "@workers/shared/queues";
import { and, desc, eq, inArray } from "drizzle-orm";

import { PhiAnonymizer } from "~/lib/anonymization/phi-anonymization";
import {
  aiTaskOutputs,
  aiTasks,
  documentInsights,
  documents,
  molecularTumorBoardReports,
} from "~/lib/database/schema";
import { getLanguageName } from "~/lib/i18n/language-names";
import type { LanguageCode } from "~/lib/i18n/types";
import { cleanMolecularTumorBoardReportMarkdown } from "~/lib/services/molecular-tumor-board-report-cleanup";
import type { MolecularTumorBoardQueueMessage } from "./types";

const MOLECULAR_TUMOR_BOARD_QUEUE_NAME = "polaris-molecular-tumor-board";
const MOLECULAR_TUMOR_BOARD_TASK_TYPE = "molecular_tumor_board";
const _DEFAULT_DEEP_RESEARCH_AGENT = "deep-research-pro-preview-12-2025";
const PROMPT_VERSION = 3;
const MAX_QUEUE_ATTEMPTS = 5;
const RETRY_DELAY_SECONDS = 60;

export type MolecularTumorBoardWorkerEnv = Env & {
  GEMINI_API_KEY?: string;
};

// ---------------------------------------------------------------------------
// Deep Research API Helpers (Copied to avoid server dependencies)
// ---------------------------------------------------------------------------

type InteractionStatus = "queued" | "processing" | "completed" | "failed";

interface DeepResearchInteraction {
  id: string;
  status: InteractionStatus;
  outputs?: Array<{ text?: string; [key: string]: unknown }>;
  error?: unknown;
  [key: string]: unknown;
}

interface CreateDeepResearchInteractionInput {
  input: string;
  agent: string;
  background?: boolean;
  previousInteractionId?: string;
}

const GEMINI_INTERACTIONS_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/interactions";

class DeepResearchError extends Error {
  constructor(
    message: string,
    public status: number,
    public detail?: string,
  ) {
    super(message);
    this.name = "DeepResearchError";
  }
}

function requireGeminiApiKey(env: MolecularTumorBoardWorkerEnv): string {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  return apiKey;
}

async function readErrorBody(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as unknown;
    if (body && typeof body === "object" && "error" in body) {
      const error = (body as { error?: unknown }).error;
      if (typeof error === "string") return error;
      if (error && typeof error === "object" && "message" in error) {
        const message = (error as { message?: unknown }).message;
        if (typeof message === "string") return message;
      }
      return JSON.stringify(error);
    }
    return JSON.stringify(body);
  } catch {
    try {
      return await response.text();
    } catch {
      return null;
    }
  }
}

async function geminiInteractionsFetch(
  env: MolecularTumorBoardWorkerEnv,
  url: string,
  init?: RequestInit,
) {
  const apiKey = requireGeminiApiKey(env);
  const headers = new Headers(init?.headers);
  headers.set("x-goog-api-key", apiKey);

  return await fetch(url, {
    ...init,
    headers,
  });
}

function parseInteraction(payload: unknown): DeepResearchInteraction {
  if (!payload || typeof payload !== "object") {
    throw new Error("Unexpected Deep Research interaction response");
  }
  const maybe = payload as Record<string, unknown>;
  const id = typeof maybe.id === "string" ? maybe.id : null;
  const status = typeof maybe.status === "string" ? maybe.status : null;
  if (!id || !status) {
    throw new Error("Deep Research interaction response missing id/status");
  }
  return maybe as unknown as DeepResearchInteraction;
}

async function createDeepResearchInteraction(
  env: MolecularTumorBoardWorkerEnv,
  input: CreateDeepResearchInteractionInput,
): Promise<DeepResearchInteraction> {
  const body = {
    input: input.input,
    agent: input.agent,
    background: input.background ?? true,
    ...(input.previousInteractionId
      ? { previous_interaction_id: input.previousInteractionId }
      : null),
  };

  const response = await geminiInteractionsFetch(
    env,
    GEMINI_INTERACTIONS_BASE_URL,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

  if (!response.ok) {
    const detail = await readErrorBody(response);
    const message = detail
      ? `Deep Research create failed (${response.status}): ${detail}`
      : `Deep Research create failed (${response.status})`;
    throw new DeepResearchError(message, response.status, detail ?? undefined);
  }

  return parseInteraction((await response.json()) as unknown);
}

async function getDeepResearchInteraction(
  env: MolecularTumorBoardWorkerEnv,
  interactionId: string,
): Promise<DeepResearchInteraction> {
  const response = await geminiInteractionsFetch(
    env,
    `${GEMINI_INTERACTIONS_BASE_URL}/${encodeURIComponent(interactionId)}`,
    { method: "GET" },
  );

  if (!response.ok) {
    const detail = await readErrorBody(response);
    const message = detail
      ? `Deep Research fetch failed (${response.status}): ${detail}`
      : `Deep Research fetch failed (${response.status})`;
    throw new DeepResearchError(message, response.status, detail ?? undefined);
  }

  return parseInteraction((await response.json()) as unknown);
}

function getDeepResearchOutputText(
  interaction: DeepResearchInteraction,
): string | null {
  const outputs = Array.isArray(interaction.outputs) ? interaction.outputs : [];
  const last = outputs.at(-1);
  const text = last && typeof last.text === "string" ? last.text : null;
  return text && text.trim().length > 0 ? text : null;
}

function createGeminiClient(env: MolecularTumorBoardWorkerEnv): {
  google: GoogleGenAI;
} {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured for molecular tumor board worker",
    );
  }
  const google = new GoogleGenAI({ apiKey });
  return { google };
}

function getResponseText(response: GenerateContentResponse): string | null {
  try {
    return response.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  } catch {
    return null;
  }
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
    "- Keep medical terminology (drug names, gene symbols, variants, biomarkers, trial identifiers) in English.",
    "- Output ONLY the translated Markdown. Do not add commentary.",
    "",
    "Report:",
    report,
  ].join("\n");

  const response = await client.google.models.generateContent({
    model: "gemini-3-flash-preview",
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

// ---------------------------------------------------------------------------
// Worker Logic
// ---------------------------------------------------------------------------

export default {
  async fetch(request: Request, _env: MolecularTumorBoardWorkerEnv) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return jsonResponse({ status: "ok" as const });
    }
    return new Response("Not found", { status: 404 });
  },

  async queue(
    batch: MessageBatch<MolecularTumorBoardQueueMessage>,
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

    for (const msg of batch.messages) {
      const payload = msg.body;
      const startedAt = Date.now();
      try {
        await processTask(context, payload, metrics, msg);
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
        const retryable =
          isRetryableMolecularTumorBoardError(failure) &&
          msg.attempts < MAX_QUEUE_ATTEMPTS;
        context.logger.error("Molecular Tumor Board task failed", {
          taskId: payload.taskId,
          patientId: payload.patientId,
          error: failure.message,
          stack: failure.stack,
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
          msg.retry({ delaySeconds: RETRY_DELAY_SECONDS });
          context.logger.warn(
            "Retrying Molecular Tumor Board task after failure",
            {
              taskId: payload.taskId,
              patientId: payload.patientId,
              attempts: msg.attempts,
              retryDelaySeconds: RETRY_DELAY_SECONDS,
            },
          );
          continue;
        }
        await markMolecularTumorBoardFailure(getWorkerDb(env), {
          taskId: payload.taskId,
          patientId: payload.patientId,
          error: failure.message,
        });
        msg.ack();
      }
    }
  },
};

type MolecularTumorBoardPayload = {
  interactionId?: string;
  agent: string;
  promptVersion: number;
  language: LanguageCode;
  sourceDocuments: {
    pathologyDocumentId: string;
    genomicsDocumentId: string;
  };
  inputMetrics: {
    pathologyChars: number;
    genomicsChars: number;
    totalChars: number;
  };
};

async function processTask(
  context: WorkerContext<MolecularTumorBoardWorkerEnv>,
  message: MolecularTumorBoardQueueMessage,
  metrics: MetricsDispatcher,
  _queueMessage: Message<MolecularTumorBoardQueueMessage>,
) {
  const db = getWorkerDb(context.env);
  const logger = context.logger.child({
    taskId: message.taskId,
    patientId: message.patientId,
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

  // -----------------------------------------------------------------------
  // Step 0: Recovery (Check existing interaction)
  // -----------------------------------------------------------------------
  let currentInteraction: DeepResearchInteraction | null = null;
  if (payload.interactionId) {
    try {
      currentInteraction = await getDeepResearchInteraction(
        context.env,
        payload.interactionId,
      );
    } catch (error) {
      if (!(error instanceof DeepResearchError)) {
        throw error;
      }

      if (
        error.status === 409 ||
        error.status === 404 ||
        error.status === 410
      ) {
        logger.warn(
          "Deep Research interaction unavailable. Resetting interactionId.",
          { interactionId: payload.interactionId, httpStatus: error.status },
        );
        payload.interactionId = undefined;
        currentInteraction = null;
      } else if (error.status === 499) {
        logger.warn(
          "Deep Research interaction fetch cancelled (499). Re-enqueueing poll.",
          { interactionId: payload.interactionId, action: message.action },
        );

        await db
          .update(aiTasks)
          .set({ updatedAt: now })
          .where(eq(aiTasks.id, message.taskId));

        await db
          .update(molecularTumorBoardReports)
          .set({ updatedAt: now })
          .where(eq(molecularTumorBoardReports.id, message.taskId));

        await enqueuePoll(context.env, message, RETRY_DELAY_SECONDS);
        return;
      } else {
        throw error;
      }
    }
  }

  if (
    currentInteraction &&
    message.action === "start" &&
    resolveAiTaskStatus(currentInteraction.status) === "failed"
  ) {
    logger.warn(
      "Deep Research interaction already failed. Restarting interaction.",
      { interactionId: currentInteraction.id },
    );
    payload.interactionId = undefined;
    currentInteraction = null;
  }

  // -----------------------------------------------------------------------
  // Step 1: Initialize Interaction (if needed)
  // -----------------------------------------------------------------------
  if (!payload.interactionId) {
    logger.info("Initializing Deep Research interaction", {
      language: jobLanguage,
    });

    // Load source documents
    const sources = await getTumorBoardSourcesById(
      db,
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
      await markMolecularTumorBoardFailure(db, {
        taskId: message.taskId,
        patientId: message.patientId,
        error,
        completedAt: now,
      });
      return;
    }

    // Anonymize
    const anonymizer = new PhiAnonymizer();
    const anonymizedPathology = anonymizeTumorBoardDocument(
      pathology,
      anonymizer,
    );
    const anonymizedGenomics = anonymizeTumorBoardDocument(
      genomics,
      anonymizer,
    );

    // Build Prompt
    const prompt = buildMolecularTumorBoardPrompt({
      language: jobLanguage,
      pathologyReport: anonymizedPathology,
      genomicsReport: anonymizedGenomics,
    });

    // Create Interaction
    const interaction = await createDeepResearchInteraction(context.env, {
      input: prompt,
      agent: payload.agent,
      background: true,
    });

    // Update Task
    payload = {
      ...payload,
      interactionId: interaction.id,
      inputMetrics: {
        pathologyChars: anonymizedPathology.extractedText.length,
        genomicsChars: anonymizedGenomics.extractedText.length,
        totalChars: prompt.length,
      },
    };

    await db
      .update(aiTasks)
      .set({
        status: resolveAiTaskStatus(interaction.status),
        lastError: null,
        traceId: interaction.id,
        payload: JSON.stringify(payload),
        startedAt: now,
        completedAt: null,
        updatedAt: now,
      })
      .where(eq(aiTasks.id, message.taskId));

    await db
      .update(molecularTumorBoardReports)
      .set({
        status: resolveAiTaskStatus(interaction.status),
        lastError: null,
        startedAt: now,
        completedAt: null,
        updatedAt: now,
      })
      .where(eq(molecularTumorBoardReports.id, message.taskId));

    logger.info("Deep Research interaction started", {
      interactionId: interaction.id,
    });

    // Schedule Poll
    await enqueuePoll(context.env, message, 10);
    return;
  }

  // -----------------------------------------------------------------------
  // Step 2: Poll Status
  // -----------------------------------------------------------------------
  if (currentInteraction) {
    const interaction = currentInteraction;
    const status = resolveAiTaskStatus(interaction.status);

    if (status === "completed") {
      let reportMarkdown = getDeepResearchOutputText(interaction);
      if (!reportMarkdown) {
        throw new Error("Deep Research completed but output is empty");
      }

      const client = createGeminiClient(context.env);
      reportMarkdown = await applyLanguageGuardrail(
        client,
        {
          taskId: message.taskId,
          expectedLanguage: jobLanguage,
        },
        reportMarkdown,
        logger,
        metrics,
        context.requestId,
      );
      reportMarkdown = cleanMolecularTumorBoardReportMarkdown(reportMarkdown);

      await db
        .update(aiTasks)
        .set({
          status: "completed",
          lastError: null,
          completedAt: now,
          updatedAt: now,
        })
        .where(eq(aiTasks.id, message.taskId));

      await db
        .update(molecularTumorBoardReports)
        .set({
          status: "completed",
          reportMarkdown,
          lastError: null,
          completedAt: now,
          updatedAt: now,
        })
        .where(eq(molecularTumorBoardReports.id, message.taskId));

      await upsertTumorBoardOutput(db, {
        taskId: message.taskId,
        reportMarkdown,
        metadata: {
          interactionId: interaction.id,
          agent: payload.agent,
          language: jobLanguage,
          generatedAt: now.toISOString(),
          promptVersion: PROMPT_VERSION,
        },
      });

      await finalizeJobPayment(
        db,
        message.taskId,
        "molecular_tumor_board",
        true,
      );

      logger.info("Deep Research task completed successfully");
      return;
    }

    if (status === "failed") {
      const lastError =
        formatDeepResearchError(interaction.error) ?? "Research failed.";

      await db
        .update(aiTasks)
        .set({
          status: "failed",
          lastError,
          completedAt: now,
          updatedAt: now,
        })
        .where(eq(aiTasks.id, message.taskId));

      await db
        .update(molecularTumorBoardReports)
        .set({
          status: "failed",
          lastError,
          completedAt: now,
          updatedAt: now,
        })
        .where(eq(molecularTumorBoardReports.id, message.taskId));

      await finalizeJobPayment(
        db,
        message.taskId,
        "molecular_tumor_board",
        false,
      );

      logger.error("Deep Research task failed", { error: lastError });
      return;
    }

    // Still processing
    // Update heartbeat
    await db
      .update(aiTasks)
      .set({ updatedAt: now })
      .where(eq(aiTasks.id, message.taskId));

    await db
      .update(molecularTumorBoardReports)
      .set({ updatedAt: now })
      .where(eq(molecularTumorBoardReports.id, message.taskId));

    logger.info("Deep Research task still processing", { status });
    // Re-enqueue poll with delay (e.g., 30s)
    await enqueuePoll(context.env, message, 30);
  }
}

async function enqueuePoll(
  env: MolecularTumorBoardWorkerEnv,
  message: MolecularTumorBoardQueueMessage,
  delaySeconds: number,
) {
  if (!env.MOLECULAR_TUMOR_BOARD_QUEUE) {
    throw new Error(
      "MOLECULAR_TUMOR_BOARD_QUEUE is not bound in worker environment",
    );
  }
  // Use the queue binding to send a message
  await env.MOLECULAR_TUMOR_BOARD_QUEUE.send(
    { ...message, action: "poll" },
    { delaySeconds },
  );
}

// ---------------------------------------------------------------------------
// Business Logic Helpers (Adapted for Worker)
// ---------------------------------------------------------------------------

type TumorBoardSourceDocument = {
  documentId: string;
  title: string | null;
  documentType: string | null;
  uploadedAt: string | null;
  updatedAt: string | null;
  extractedText: string;
};

type TumorBoardSources = {
  pathologyReport: TumorBoardSourceDocument | null;
  genomicsReport: TumorBoardSourceDocument | null;
};

async function getTumorBoardSourcesById(
  db: ReturnType<typeof getWorkerDb>,
  patientId: string,
  sourceDocuments: MolecularTumorBoardPayload["sourceDocuments"],
): Promise<TumorBoardSources> {
  const documentIds = [
    sourceDocuments.pathologyDocumentId,
    sourceDocuments.genomicsDocumentId,
  ].filter(Boolean);

  if (documentIds.length === 0) {
    return { pathologyReport: null, genomicsReport: null };
  }

  const candidateDocs = await db.query.documents.findMany({
    where: and(
      eq(documents.patientId, patientId),
      eq(documents.status, "ready"),
      inArray(documents.id, documentIds),
    ),
    limit: documentIds.length,
  });

  if (candidateDocs.length === 0) {
    return { pathologyReport: null, genomicsReport: null };
  }

  const insights = await loadLatestDocumentInsights(db, documentIds);
  const docsById = new Map(candidateDocs.map((doc) => [doc.id, doc]));
  const resolveDoc = (documentId: string): TumorBoardSourceDocument | null => {
    const doc = docsById.get(documentId);
    if (!doc) return null;
    const insight = insights.get(documentId);
    const extractedText = insight?.markdown ?? insight?.extractedText ?? null;
    if (!extractedText) return null;

    return {
      documentId: doc.id,
      title: doc.title,
      documentType: doc.documentType,
      uploadedAt: toIsoString(doc.uploadedAt),
      updatedAt: toIsoString(insight?.updatedAt) ?? toIsoString(doc.updatedAt),
      extractedText,
    };
  };

  return {
    pathologyReport: resolveDoc(sourceDocuments.pathologyDocumentId),
    genomicsReport: resolveDoc(sourceDocuments.genomicsDocumentId),
  };
}

async function loadLatestDocumentInsights(
  db: ReturnType<typeof getWorkerDb>,
  documentIds: readonly string[],
): Promise<
  Map<
    string,
    {
      extractedText: string | null;
      markdown: string | null;
      updatedAt: number | Date | string | null;
    }
  >
> {
  if (documentIds.length === 0) return new Map();
  const rows = await db
    .select({
      documentId: documentInsights.documentId,
      extractedText: documentInsights.extractedText,
      markdown: documentInsights.markdown,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(inArray(documentInsights.documentId, [...documentIds]))
    .orderBy(desc(documentInsights.updatedAt));

  const latest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    if (!latest.has(row.documentId)) {
      latest.set(row.documentId, row);
    }
  }

  return new Map(
    [...latest.entries()].map(([documentId, row]) => [
      documentId,
      {
        extractedText: row.extractedText,
        markdown: row.markdown,
        updatedAt: row.updatedAt,
      },
    ]),
  );
}

function anonymizeTumorBoardDocument(
  document: TumorBoardSourceDocument,
  anonymizer: PhiAnonymizer,
): TumorBoardSourceDocument {
  const anonymizeField = (value: string | null) =>
    value ? anonymizer.anonymize(value, { removeAllDates: true }) : value;

  return {
    ...document,
    title: anonymizeField(document.title),
    documentType: anonymizeField(document.documentType),
    uploadedAt: null,
    updatedAt: null,
    extractedText: anonymizer.anonymize(document.extractedText, {
      removeAllDates: true,
    }),
  };
}

function buildMolecularTumorBoardPrompt(input: {
  language: LanguageCode;
  pathologyReport: TumorBoardSourceDocument;
  genomicsReport: TumorBoardSourceDocument;
}) {
  const languageInstruction =
    input.language !== "en"
      ? `
# LANGUAGE
Write the report in ${getLanguageName(input.language)}. Keep gene symbols, variant nomenclature, drug names, and clinical terminology in English.
`
      : "";

  const pathologyLabel =
    input.pathologyReport.title ??
    input.pathologyReport.documentType ??
    "Pathology report";
  const genomicsLabel =
    input.genomicsReport.title ??
    input.genomicsReport.documentType ??
    "Genomic report";

  return `${languageInstruction}# ROLE
You are a **Molecular Tumor Board** assistant specializing in precision oncology. You synthesize pathology + genomics, align findings to clinical evidence, and provide a clinically responsible, source-cited report.

# IMPORTANT SAFETY + PRIVACY
- Do NOT output patient names, addresses, phone numbers, MRNs, or other identifiers.
- OCR text can contain errors. If data is ambiguous, call it out and recommend verification from the original report.
- This is informational and not medical advice. Encourage discussion with the treating oncology team.

# INPUT (RAW OCR)
Below are the raw OCR extractions for the patient’s key reports. Use them as primary ground truth, and use external sources only to interpret evidence, guidelines, therapies, and clinical trials.

<PATHOLOGY_REPORT
  id="${input.pathologyReport.documentId}"
  label="${escapeAttribute(pathologyLabel)}"
  uploaded_at="${input.pathologyReport.uploadedAt ?? ""}"
  updated_at="${input.pathologyReport.updatedAt ?? ""}"
>
${input.pathologyReport.extractedText}
</PATHOLOGY_REPORT>

<GENOMICS_REPORT
  id="${input.genomicsReport.documentId}"
  label="${escapeAttribute(genomicsLabel)}"
  uploaded_at="${input.genomicsReport.uploadedAt ?? ""}"
  updated_at="${input.genomicsReport.updatedAt ?? ""}"
>
${input.genomicsReport.extractedText}
</GENOMICS_REPORT>

# OBJECTIVE
Produce a comprehensive **Molecular Tumor Board Analysis Report** that an oncologist could use to guide discussion and next steps.

# OUTPUT REQUIREMENTS (MARKDOWN)
Use clear markdown headings. Include tables where helpful. Prefer concise bullets over long paragraphs. Include **citations with URLs** for key claims (guidelines, pivotal trials, resistance mechanisms, drug indications, biomarkers, trial eligibility).

# REPORT STRUCTURE
## 1) Case Summary (1–2 paragraphs)
- Tumor type, primary site, stage (if stated), specimen type, relevant dates.
- Current/most recent treatment status (if present).
- One-line “tumor board question” (e.g., “What are actionable alterations and best therapy/trial options?”).

## 2) Pathology Summary
- Histology/subtype, grade, stage details (TNM if present), margins, lymph nodes.
- Key IHC/ISH (ER/PR/HER2, PD-L1, MSI/MMR, ALK/ROS1, etc.) if present.
- Notes on specimen adequacy for molecular testing.
- Any discordant/uncertain items that need clarification.

## 3) Genomic Findings (Raw → Interpreted)
Provide a table with columns:
- Gene / Alteration (HGVS if present)
- Alteration Type (SNV/indel/CNV/fusion/amp/del)
- VAF / Copy number / Tumor fraction (if provided)
- Tier/Classification (AMP/ASCO/CAP tiers if possible)
- Predicted Functional Effect / Pathway
- Clinical Significance (oncogenic, likely oncogenic, VUS, benign)

## 4) Actionability Assessment
Organize by alteration and include:
- **On-label therapies** (tumor-type specific indications)
- **Tumor-agnostic biomarkers** (e.g., MSI-H, TMB-high, NTRK fusions)
- **Off-label/compassionate** options with rationale
- **Resistance** biomarkers and implications
For each therapy: mechanism, evidence level, typical line of therapy, and major safety considerations.

## 5) Suggested Additional Testing / Data Gaps
- Missing biomarkers that would materially change management.
- Recommended confirmatory tests for uncertain OCR items.
- Germline vs somatic considerations (if relevant).

## 6) Clinical Trial Options (Prioritized)
Provide 5–12 options prioritized by evidence + feasibility.
For each: trial title, NCT ID, key inclusion criteria, target alteration, phase, geography notes (if available), and why it matches.

## 7) Practical Recommendations & Next Steps
- A short, ordered action plan (next 2 weeks / next 2–8 weeks).
- Questions to ask the oncologist.
- If multiple reasonable paths exist, present options with pros/cons.

## 8) References
- Use a single numbered list (start at 1) that matches inline [n] citations.
- Each item: concise title, source (journal/year), and a direct URL (PubMed/DOI/guideline/FDA). Do NOT use redirect/grounding URLs.
- Do NOT add a separate "Sources" section or extra link list. The numbered list above is the only references block.

# QUALITY BAR
Be explicit about uncertainty. Never invent results not present in the OCR. If a key element is missing, say so.
`;
}

function escapeAttribute(value: string): string {
  return value.replaceAll('"', "&quot;").replaceAll("\n", " ").trim();
}

function resolveAiTaskStatus(
  value: unknown,
): "queued" | "processing" | "completed" | "failed" {
  if (value === "queued") return "queued";
  if (value === "processing") return "processing";
  if (value === "completed") return "completed";
  if (value === "failed") return "failed";
  return "processing";
}

function formatDeepResearchError(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

async function upsertTumorBoardOutput(
  db: ReturnType<typeof getWorkerDb>,
  input: {
    taskId: string;
    reportMarkdown: string;
    metadata: Record<string, unknown>;
  },
) {
  const now = new Date();
  const cleanReport = cleanMolecularTumorBoardReportMarkdown(
    input.reportMarkdown,
  );
  await db
    .insert(aiTaskOutputs)
    .values({
      taskId: input.taskId,
      artifactType: "molecular_tumor_board_report",
      artifactKey: "latest",
      result: JSON.stringify({ reportMarkdown: cleanReport }),
      metadata: JSON.stringify(input.metadata),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [aiTaskOutputs.taskId],
      set: {
        artifactType: "molecular_tumor_board_report",
        artifactKey: "latest",
        result: JSON.stringify({ reportMarkdown: cleanReport }),
        metadata: JSON.stringify(input.metadata),
        updatedAt: now,
      },
    });
}

async function markMolecularTumorBoardFailure(
  db: ReturnType<typeof getWorkerDb>,
  input: {
    taskId: string;
    patientId?: string;
    error: string;
    completedAt?: Date;
  },
) {
  const timestamp = input.completedAt ?? new Date();
  const taskWhere = input.patientId
    ? and(eq(aiTasks.id, input.taskId), eq(aiTasks.patientId, input.patientId))
    : eq(aiTasks.id, input.taskId);

  await db
    .update(aiTasks)
    .set({
      status: "failed",
      lastError: input.error,
      completedAt: timestamp,
      updatedAt: timestamp,
    })
    .where(taskWhere);

  await db
    .update(molecularTumorBoardReports)
    .set({
      status: "failed",
      lastError: input.error,
      completedAt: timestamp,
      updatedAt: timestamp,
    })
    .where(eq(molecularTumorBoardReports.id, input.taskId));

  await finalizeJobPayment(db, input.taskId, "molecular_tumor_board", false);
}

function isRetryableMolecularTumorBoardError(error: Error): boolean {
  const isRetryableStatus = (status: number) =>
    status >= 500 || status === 429 || status === 408 || status === 499;

  if (isHttpError(error)) {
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

function parseStatusCodeFromError(message: string): number | null {
  const match = message.match(/(?:\(|\s)([1-5]\d{2})(?:\)|\s)/);
  const statusSegment = match?.[1];
  if (!statusSegment) return null;
  const status = Number.parseInt(statusSegment, 10);
  return Number.isNaN(status) ? null : status;
}

function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIsoString(
  value: number | Date | string | null | undefined,
): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
  }
  return null;
}
