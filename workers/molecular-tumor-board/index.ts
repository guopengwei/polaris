import {
  ApiError,
  type GenerateContentResponse,
  GoogleGenAI,
  ThinkingLevel,
  type ToolListUnion,
} from "@google/genai";
import {
  createWorkerContext,
  type WorkerContext,
} from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError, isHttpError } from "@workers/shared/errors";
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
const MOLECULAR_TUMOR_BOARD_MODEL = "gemini-3-pro-preview" as const;
const GOOGLE_SEARCH_TOOL = { googleSearch: {} } as const;
const PROMPT_VERSION = 4;
const MAX_QUEUE_ATTEMPTS = 5;
const RETRY_DELAY_SECONDS = 60;
const DEFAULT_MAX_PROCESSING_SECONDS = 45 * 60;
const DEFAULT_MAX_TOTAL_SECONDS = 6 * 60 * 60;

export type MolecularTumorBoardWorkerEnv = Env & {
  GEMINI_API_KEY?: string;
  MTB_MAX_PROCESSING_SECONDS?: string;
  MTB_MAX_TOTAL_SECONDS?: string;
};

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

function resolveTumorBoardModel(agent: unknown): string {
  if (typeof agent === "string" && agent.startsWith("gemini-")) {
    return agent;
  }
  return MOLECULAR_TUMOR_BOARD_MODEL;
}

async function generateMolecularTumorBoardReport(
  client: { google: GoogleGenAI },
  input: { prompt: string; model: string },
): Promise<string> {
  const tools: ToolListUnion = [GOOGLE_SEARCH_TOOL];

  let response: GenerateContentResponse;
  try {
    response = await client.google.models.generateContent({
      model: input.model,
      contents: [{ role: "user", parts: [{ text: input.prompt }] }],
      config: {
        topP: 0.95,
        maxOutputTokens: 65536,
        tools,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
      },
    });
  } catch (error) {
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
  if (firstCandidate?.finishReason === "MAX_TOKENS") {
    console.warn("Gemini molecular tumor board report truncated (MAX_TOKENS)");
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
          const db = getWorkerDb(env);
          const now = new Date();
          await db
            .update(aiTasks)
            .set({
              status: "queued",
              lastError: null,
              startedAt: null,
              updatedAt: now,
            })
            .where(
              and(
                eq(aiTasks.id, payload.taskId),
                eq(aiTasks.patientId, payload.patientId),
                inArray(aiTasks.status, ["queued", "processing"]),
              ),
            );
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
      const minutes = Math.round(maxProcessingSeconds / 60);
      const error = `Molecular tumor board generation timed out after ${minutes}m.`;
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
      const hours = Math.round(maxTotalSeconds / 3600);
      const error = `Molecular tumor board task exceeded max age (${hours}h).`;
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

  logger.info("Generating Molecular Tumor Board report", {
    language: jobLanguage,
    model,
  });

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

  const anonymizer = new PhiAnonymizer();
  const anonymizedPathology = anonymizeTumorBoardDocument(
    pathology,
    anonymizer,
  );
  const anonymizedGenomics = anonymizeTumorBoardDocument(genomics, anonymizer);

  const prompt = buildMolecularTumorBoardPrompt({
    language: jobLanguage,
    pathologyReport: anonymizedPathology,
    genomicsReport: anonymizedGenomics,
  });

  payload = {
    ...payload,
    agent: model,
    language: jobLanguage,
    inputMetrics: {
      pathologyChars: anonymizedPathology.extractedText.length,
      genomicsChars: anonymizedGenomics.extractedText.length,
      totalChars: prompt.length,
    },
  };

  await db
    .update(aiTasks)
    .set({
      status: "processing",
      lastError: null,
      traceId,
      payload: JSON.stringify(payload),
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    })
    .where(eq(aiTasks.id, message.taskId));

  await db
    .update(molecularTumorBoardReports)
    .set({
      status: "processing",
      lastError: null,
      agent: model,
      language: jobLanguage,
      promptVersion: PROMPT_VERSION,
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    })
    .where(eq(molecularTumorBoardReports.id, message.taskId));

  let reportMarkdown = await generateMolecularTumorBoardReport(client, {
    prompt,
    model,
  });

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

  const completedAt = new Date();

  await db
    .update(aiTasks)
    .set({
      status: "completed",
      lastError: null,
      completedAt,
      updatedAt: completedAt,
    })
    .where(eq(aiTasks.id, message.taskId));

  await db
    .update(molecularTumorBoardReports)
    .set({
      status: "completed",
      reportMarkdown,
      lastError: null,
      completedAt,
      updatedAt: completedAt,
    })
    .where(eq(molecularTumorBoardReports.id, message.taskId));

  await upsertTumorBoardOutput(db, {
    taskId: message.taskId,
    reportMarkdown,
    metadata: {
      model,
      language: jobLanguage,
      generatedAt: completedAt.toISOString(),
      promptVersion: PROMPT_VERSION,
      searchTool: "googleSearch",
    },
  });

  await finalizeJobPayment(db, message.taskId, "molecular_tumor_board", true);

  logger.info("Molecular Tumor Board report completed successfully", {
    model,
  });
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
Produce a highly detailed and comprehensive **Molecular Tumor Board Analysis Report** that an oncologist could use to guide discussion and next steps. Prioritize depth of analysis and completeness over brevity.

# EVIDENCE GATHERING (GOOGLE SEARCH)
Use Google Search grounding to find reputable, up-to-date evidence for key clinical claims:
- Guidelines (NCCN/ESMO/ASCO), drug labels (FDA/EMA), PubMed-indexed trials, and ClinicalTrials.gov.
- Prefer sources published within the last 36 months when possible.

# OUTPUT REQUIREMENTS (MARKDOWN)
Use clear markdown headings. Include tables where helpful.
**CRITICAL:** This must be an extensive, deep-dive clinical analysis. Do not summarize for brevity.
- Provide comprehensive, detailed explanations for every finding.
- Explore biological mechanisms and resistance pathways in depth.
- Include **citations with URLs** for key claims (guidelines, pivotal trials, resistance mechanisms, drug indications, biomarkers, trial eligibility).

# REPORT STRUCTURE

## 1. Executive Clinical Summary
A 3-4 sentence high-level overview of the tumor's molecular profile and tumor characteristics analysis on a genetic basis.

## 2. Variant Analysis & Biological Significance
For each pathogenic variant, provide a concise paragraph explaining its biological function and role in tumorigenesis.
**Crucial:** Discuss potential resistance mechanisms if relevant (e.g., if an EGFR T790M mutation is present alongside an activating mutation).

## 3. Pathway Analysis
Map reported alterations to key oncogenic pathways (e.g., RTK/RAS/MAPK, PI3K/AKT/mTOR, DNA damage response, cell cycle, WNT/β-catenin, p53, epigenetic modifiers). Include:
- A short narrative explaining which pathways appear activated/inactivated and how they relate to the tumor phenotype.
- A table linking genes/variants → pathway(s) → functional effect (activation/loss) → therapeutic opportunities and resistance implications.

## 4. Therapeutic Implications
- **FDA-Approved Therapies (On-Label):** Drugs approved for this specific tumor type with this specific mutation.
- **Off-Label Therapies:** Drugs approved for other tumor types that target these mutations (with evidence level).
- **Potential Resistance:** Drugs that are likely ineffective due to specific mutations (e.g., KRAS mutations conferring resistance to anti-EGFR antibodies in CRC).

## 5. Immunotherapy Assessment
Analyze the likelihood of response to Immune Checkpoint Inhibitors (ICIs) based on the provided MSI, TMB, and PD-L1 data, combined with specific gene signatures (e.g., STK11/KEAP1 status vs. POLE mutations).

## 6. Cell therapy Assessment
Analyze the likelihood of response to CAR-T, CAR-NK, TCR-T therapies based on the provided NGS and IHC data.

## 7. Hereditary Cancer Risk
Flag any variants that suspect Germline origin (e.g., BRCA1/2 with high VAF, TP53, Lynch Syndrome genes) and recommend if Genetic Counseling is indicated.

## 8. References
Cite the key guidelines or landmark trials (e.g., KEYNOTE, AURA3) used to make these decisions.
- Use a single numbered list (start at 1) that matches inline [n] citations.
- Each item: concise title, source (journal/year), and a direct URL (PubMed/DOI/guideline/FDA). Do NOT use redirect/grounding URLs.

# QUALITY BAR
Be explicit about uncertainty. Never invent results not present in the OCR. If a key element is missing, say so.
`;
}

function escapeAttribute(value: string): string {
  return value.replaceAll('"', "&quot;").replaceAll("\n", " ").trim();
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

function parsePositiveInt(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function toEpochMs(
  value: Date | number | string | null | undefined,
): number | null {
  if (value == null) return null;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") {
    return value < 10_000_000_000 ? value * 1000 : value;
  }

  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) return parsed;

  const asNumber = Number.parseInt(value, 10);
  if (Number.isNaN(asNumber)) return null;
  return asNumber < 10_000_000_000 ? asNumber * 1000 : asNumber;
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
