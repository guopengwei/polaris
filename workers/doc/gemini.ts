import { Buffer } from "node:buffer";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { GenaiProviderMode } from "@workers/lib/genai/config";
import OpenAI from "openai";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type {
  PDFDocumentProxy,
  TextContent,
} from "pdfjs-dist/types/src/display/api";
import type { GeminiIngestStrategy } from "~/lib/documents/ingest-strategy";
import {
  type DocumentOperationObserver,
  measureDocumentOperation,
} from "~/lib/documents/processing-metrics";
import { DEFAULT_GEMINI_MODEL } from "~/lib/gemini/model";
import { buildLanguageInstruction } from "~/lib/i18n/language-names";
import { uploadWithinDocumentBudget } from "./file-upload";
import {
  computeRetryDelay,
  createAbortController,
  extractStatus,
  isAbortError,
  isRetryable,
  requestBudget,
} from "./provider-budget";

export const GOOGLE_MODEL_NAME = DEFAULT_GEMINI_MODEL;
const MAX_GENERATE_ATTEMPTS = 3;
const BACKOFF_BASE_MS = 750;
const UPLOAD_POLL_INTERVAL_MS = 1_000;
const UPLOAD_TIMEOUT_MS = 120_000;
const OPENAI_COMPLETION_TIMEOUT_MS = 45_000;
const OPENAI_COMPLETION_MAX_ATTEMPTS = 2;
const OPENAI_COMPLETION_BACKOFF_MS = 1_500;
const OPENAI_PDF_TEXT_CHAR_LIMIT = 180_000;
const MIN_TEXTUAL_PAGE_RATIO = 0.4;
const MIN_AVERAGE_CHAR_THRESHOLD = 60;
const DOCUMENT_TYPE_CONTEXT_LIMIT = 1_800;
const DOCUMENT_TYPE_MAX_LENGTH = 80;
const MIME_PATTERN = /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i;

const PATHOLOGY_HINTS = [
  "pathology",
  "histopathology",
  "biopsy",
  "cytology",
  "resection",
  "frozen section",
];

const GENOMICS_HINTS = [
  "genomic",
  "genomics",
  "genetics",
  "mutation",
  "mutational",
  "sequencing",
  "ngs",
  "panel",
  "molecular",
  "variant",
  "fusion",
  "cfdna",
];

export type GeminiLogger = {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
};

export type GeminiMarkdownResult = {
  markdown: string;
  /** Canonical page-preserving source text used by structured extraction. */
  sourceText?: string | null;
  summary: string;
  rawResponse: unknown;
  model: string;
  latencyMs: number;
  documentType?: string | null;
  documentTypeSource?: "inline" | "heuristic" | "none";
};

export type GeminiProviderOperation =
  | "file_upload"
  | "file_processing"
  | "file_delete"
  | "generate_content";

export type GeminiProviderDiagnostics = {
  provider: "google";
  operation: GeminiProviderOperation;
  status?: number;
  code?: string;
  reason?: string;
  blockReason?: string;
  finishReason?: string;
  candidateCount?: number;
  partCount?: number;
  textPartCount?: number;
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  totalTokenCount?: number;
};

type PdfTextPage = {
  pageNumber: number;
  text: string;
  charCount: number;
};

export class GeminiExtractionError extends Error {
  code?: string;
  status?: number;
  providerDiagnostics?: GeminiProviderDiagnostics;

  constructor(
    message: string,
    options: {
      cause?: unknown;
      code?: string;
      status?: number;
      providerDiagnostics?: GeminiProviderDiagnostics;
    } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "GeminiExtractionError";
    this.code = options.code;
    this.status = options.status;
    this.providerDiagnostics = options.providerDiagnostics;
  }
}

type GenerateOptions = {
  observe?: DocumentOperationObserver;
  stages?: { assertCurrent: () => Promise<void>; deadline: number };
  buffer: ArrayBuffer;
  documentTitle: string | null;
  mimeType: string;
  ingestStrategy: GeminiIngestStrategy;
  language?: string;
  logger: GeminiLogger;
  google?: {
    apiKey: string;
    client?: GoogleGenAI;
  };
  openAi?: {
    apiKey: string;
    baseUrl: string;
    client?: OpenAI;
    model?: string;
    defaultHeaders?: Record<string, string>;
  };
  providerMode?: GenaiProviderMode;
};

type GeminiPart = {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
  fileData?: {
    mimeType?: string;
    fileUri?: string;
  };
};

type GeminiContent = {
  role: "user";
  parts: GeminiPart[];
};

function resolveOpenAiModel(model?: string): string {
  const trimmed = model?.trim();
  if (trimmed) {
    return trimmed;
  }
  throw new GeminiExtractionError(
    "OPENAI_MODEL must be configured for OpenAI-compatible Gemini document extraction",
  );
}

export async function generateGeminiMarkdown(
  options: GenerateOptions,
): Promise<GeminiMarkdownResult> {
  const providerMode = options.providerMode ?? "auto";
  const googleConfig = options.google;
  const openAiConfig = options.openAi;

  if (googleConfig && providerMode !== "openai") {
    try {
      const result = await generateWithGoogle(googleConfig, options);
      return attachDocumentType(result);
    } catch (error) {
      if (!openAiConfig || providerMode === "google" || !isRetryable(error)) {
        throw error;
      }
      options.logger.warn(
        "Google Gemini document extraction failed, attempting OpenAI-compatible fallback",
        createGoogleProviderLogMeta(error, "generate_content"),
      );
    }
  }

  if (openAiConfig && providerMode !== "google") {
    const result = await generateWithOpenAi(openAiConfig, options);
    return attachDocumentType(result);
  }

  throw new GeminiExtractionError(
    "No configured providers for document ingestion",
  );
}

function normaliseDocumentTypePrediction(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/["'`]/gu, "").replace(/\s+/gu, " ").trim();
  if (!cleaned) return null;
  const trimmed = cleaned.replace(/[.,;:]+$/u, "").trim();
  const truncated = trimmed.slice(0, DOCUMENT_TYPE_MAX_LENGTH).trim();
  if (!truncated || MIME_PATTERN.test(truncated)) return null;
  return truncated;
}

function extractInlineDocumentType(markdown: string): {
  cleanedMarkdown: string;
  inlineDocumentType: string | null;
} {
  let detected: string | null = null;
  const cleanedLines = markdown
    .split(/\r?\n/u)
    .filter((line) => {
      const match = line.match(/^\s*document\s*type\s*:\s*(.+)$/iu);
      if (match && !detected) {
        detected = match[1]?.trim() ?? null;
        return false;
      }
      return true;
    })
    .join("\n");

  return { cleanedMarkdown: cleanedLines, inlineDocumentType: detected };
}

function heuristicDocumentTypeFromText(text: string): string | null {
  const value = text.toLowerCase();
  if (matchesAnyHint(value, PATHOLOGY_HINTS)) {
    return "Pathology report";
  }
  if (matchesAnyHint(value, GENOMICS_HINTS)) {
    return "Genomic sequencing report";
  }

  const hasPetCt =
    /\bpet\s*[-/]?\s*ct\b/u.test(value) || /\bpet[-\s]?scan\b/u.test(value);
  const hasCt =
    hasPetCt ||
    /\bct\s+(scan|angiogram|imaging)\b/u.test(value) ||
    /\bcomputed tomography\b/u.test(value);
  const hasMri =
    /\bmri\b/u.test(value) || /\bmagnetic\s+resonance\b/u.test(value);
  const hasUltrasound =
    /\bultrasound\b/u.test(value) ||
    /\bsono(?:gram|graphy)?\b/u.test(value) ||
    /\busg\b/u.test(value);
  const hasXray = /\bx-?ray\b/u.test(value);
  const hasRadiologyCue =
    hasPetCt ||
    hasCt ||
    hasMri ||
    hasUltrasound ||
    hasXray ||
    /\bradiology\b/u.test(value) ||
    /\bimaging\b/u.test(value) ||
    /\bscan\b/u.test(value);

  if (hasRadiologyCue) {
    if (hasPetCt) return "PET/CT radiology report";
    if (hasCt) return "CT radiology report";
    if (hasMri) return "MRI radiology report";
    if (hasUltrasound) return "Ultrasound report";
    if (hasXray) return "X-ray report";
    return "Radiology report";
  }
  if (/\boperative\b/u.test(value) || /\bsurger(y|ical)\b/u.test(value)) {
    return "Operative note";
  }
  if (/\bdischarge summary\b/u.test(value) || /\badmission\b/u.test(value)) {
    return "Discharge summary";
  }
  const clinicNotePatterns = [
    /\bprogress note\b/u,
    /\bclinic note\b/u,
    /\bclinical note\b/u,
    /\boffice visit\b/u,
    /\bconsult(?:ation)? note\b/u,
    /\bencounter\b/u,
  ];
  if (clinicNotePatterns.some((pattern) => pattern.test(value))) {
    return "Clinic note";
  }
  const laboratoryPatterns = [
    /\blab(?:s|oratory)?\b/u,
    /\bcbc\b/u,
    /\bcmp\b/u,
    /\bmetabolic panel\b/u,
    /\bhematology\b/u,
  ];
  if (laboratoryPatterns.some((pattern) => pattern.test(value))) {
    return "Laboratory results";
  }
  return null;
}

function attachDocumentType(
  result: GeminiMarkdownResult,
): GeminiMarkdownResult {
  const { cleanedMarkdown, inlineDocumentType } = extractInlineDocumentType(
    result.markdown,
  );
  const inlineNormalised = normaliseDocumentTypePrediction(inlineDocumentType);

  const heuristic = heuristicDocumentTypeFromText(
    `${result.summary ?? ""}\n${cleanedMarkdown}`.slice(
      0,
      DOCUMENT_TYPE_CONTEXT_LIMIT,
    ),
  );

  const documentType = inlineNormalised ?? heuristic ?? null;
  const source: GeminiMarkdownResult["documentTypeSource"] = inlineNormalised
    ? "inline"
    : heuristic
      ? "heuristic"
      : "none";

  return {
    ...result,
    markdown: cleanedMarkdown,
    documentType,
    documentTypeSource: source,
  };
}

async function generateWithGoogle(
  config: NonNullable<GenerateOptions["google"]>,
  options: GenerateOptions,
): Promise<GeminiMarkdownResult> {
  const client = config.client ?? new GoogleGenAI({ apiKey: config.apiKey });
  const requestStartedAt = Date.now();
  let uploadedFileName: string | null = null;

  try {
    const contents = await buildContents(client, options);
    uploadedFileName = contents.uploadedFileName;

    const response = await generateWithRetry(
      client,
      contents.contents,
      options.logger,
      options.stages,
      options.observe,
    );
    const latencyMs = Date.now() - requestStartedAt;

    assertCompleteGeminiResponse(response);
    const rawMarkdown = extractResponseMarkdown(response);
    if (!rawMarkdown) {
      const providerDiagnostics = extractGoogleResponseDiagnostics(response);
      throw new GeminiExtractionError(
        formatGeminiEmptyResponse(providerDiagnostics),
        {
          code: "empty_model_response",
          providerDiagnostics,
        },
      );
    }
    const { summary, markdown } = extractQuickTake(rawMarkdown);

    return {
      markdown,
      summary,
      rawResponse: serialiseRawResponse(response),
      model: response.modelVersion ?? GOOGLE_MODEL_NAME,
      latencyMs,
    };
  } finally {
    if (uploadedFileName) {
      await deleteFileQuietly(client, uploadedFileName, options.logger);
    }
  }
}

async function generateWithOpenAi(
  config: NonNullable<GenerateOptions["openAi"]>,
  options: GenerateOptions,
): Promise<GeminiMarkdownResult> {
  const model = resolveOpenAiModel(config.model);
  const client =
    config.client ??
    new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
      defaultHeaders: config.defaultHeaders,
    });

  if (options.ingestStrategy === "gemini_pdf") {
    return await generatePdfMarkdownWithOpenAi(client, options, model);
  }
  return await generateImageMarkdownWithOpenAi(client, options, model);
}

async function generatePdfMarkdownWithOpenAi(
  client: OpenAI,
  options: GenerateOptions,
  modelOverride: string,
): Promise<GeminiMarkdownResult> {
  const startedAt = Date.now();
  const loadingTask = getDocument({
    data: options.buffer,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    worker: undefined,
  });
  const pdf = await loadingTask.promise;

  try {
    const { pages, totalChars, textualPages } = await extractPdfText(pdf);
    const averageChars = pages.length > 0 ? totalChars / pages.length : 0;
    const textualRatio = pages.length > 0 ? textualPages / pages.length : 0;
    const isScanned =
      textualRatio < MIN_TEXTUAL_PAGE_RATIO ||
      averageChars < MIN_AVERAGE_CHAR_THRESHOLD;

    if (isScanned) {
      throw new GeminiExtractionError(
        "PDF requires page-image OCR before clinical extraction",
        { code: "document_ocr_required", status: 422 },
      );
    }

    const sourceText = pages
      .map((page) => {
        const hasText = page.text.trim().length > 0;
        const fallbackMessage = isScanned
          ? "(image-only page; OCR unavailable in this runtime)"
          : "(no visible text)";
        return `Page ${page.pageNumber}:\n${
          hasText ? page.text : fallbackMessage
        }`;
      })
      .join("\n\n");

    if (!sourceText.trim()) {
      throw new GeminiExtractionError(
        "Unable to extract text from the provided PDF document",
      );
    }

    const truncated =
      sourceText.length > OPENAI_PDF_TEXT_CHAR_LIMIT
        ? `${sourceText.slice(0, OPENAI_PDF_TEXT_CHAR_LIMIT)}\n\n[Truncated for length]`
        : sourceText;

    const prompt = buildPrompt(options.documentTitle, options.language);
    const response = await callOpenAiWithRetry(
      (signal) =>
        client.chat.completions.create(
          {
            model: modelOverride,
            messages: [
              {
                role: "system",
                content:
                  "You are an expert medical assistant that converts entire documents into structured markdown summaries.",
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: `${prompt}\n\nDocument Content:\n${truncated}`,
                  },
                ],
              },
            ],
            max_tokens: 4096,
          },
          { signal, timeout: OPENAI_COMPLETION_TIMEOUT_MS },
        ),
      options.logger,
      { context: "openai_pdf_extraction", model: modelOverride },
    );

    assertCompleteOpenAiResponse(response);
    const markdown = extractChatCompletionText(response);
    if (!markdown) {
      throw new GeminiExtractionError(
        "OpenAI-compatible provider returned an empty response for document extraction",
      );
    }
    const { summary, markdown: cleanedMarkdown } = extractQuickTake(markdown);

    const latencyMs = Date.now() - startedAt;
    return {
      markdown: cleanedMarkdown,
      sourceText,
      summary,
      rawResponse: serialiseRawResponse({
        response,
        pdfAnalysis: {
          pages: pages.length,
          averageChars,
          textualRatio,
          isScanned,
        },
      }),
      model: response.model ?? modelOverride,
      latencyMs,
    };
  } finally {
    await pdf.cleanup?.();
    await pdf.destroy();
    await loadingTask.destroy?.();
  }
}

async function generateImageMarkdownWithOpenAi(
  client: OpenAI,
  options: GenerateOptions,
  modelOverride: string,
): Promise<GeminiMarkdownResult> {
  const startedAt = Date.now();
  const prompt = buildPrompt(options.documentTitle, options.language);
  const base64 = bufferToBase64(options.buffer);
  const response = await callOpenAiWithRetry(
    (signal) =>
      client.chat.completions.create(
        {
          model: modelOverride,
          messages: [
            {
              role: "system",
              content:
                "You transcribe photographs of clinical documents. Do not interpret an image as a diagnostic radiology scan unless the source itself is a radiology report.",
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: prompt,
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${options.mimeType};base64,${base64}`,
                  },
                },
              ],
            },
          ],
          max_tokens: 2048,
        },
        { signal, timeout: OPENAI_COMPLETION_TIMEOUT_MS },
      ),
    options.logger,
    { context: "openai_image_extraction", model: modelOverride },
  );

  assertCompleteOpenAiResponse(response);
  const markdown = extractChatCompletionText(response);
  if (!markdown) {
    throw new GeminiExtractionError(
      "OpenAI-compatible provider returned an empty response for image extraction",
    );
  }
  const { summary, markdown: cleanedMarkdown } = extractQuickTake(markdown);

  return {
    markdown: cleanedMarkdown,
    summary,
    rawResponse: serialiseRawResponse(response),
    model: response.model ?? modelOverride,
    latencyMs: Date.now() - startedAt,
  };
}

async function extractPdfText(pdf: PDFDocumentProxy) {
  const pages: PdfTextPage[] = [];
  let totalChars = 0;
  let textualPages = 0;

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const text = normaliseTextContent(textContent.items ?? []);
    const charCount = text.length;
    totalChars += charCount;
    if (charCount >= 40) {
      textualPages += 1;
    }
    pages.push({ pageNumber, text, charCount });
    page.cleanup();
  }

  return { pages, totalChars, textualPages };
}

async function buildContents(
  client: GoogleGenAI,
  options: GenerateOptions,
): Promise<{ contents: GeminiContent[]; uploadedFileName: string | null }> {
  const prompt = buildPrompt(options.documentTitle, options.language);
  const mimeType = resolveIngestMimeType(options);

  if (
    options.ingestStrategy === "gemini_pdf" ||
    (options.stages && options.buffer.byteLength > 4 * 1024 * 1024)
  ) {
    const file = await uploadDocumentFile(
      client,
      options.buffer,
      mimeType,
      options.documentTitle,
      options.logger,
      options.stages,
      options.observe,
      options.google?.apiKey,
    );

    const fileUri = file.uri ?? file.name;
    if (!fileUri) {
      throw new GeminiExtractionError(
        "Uploaded Gemini file did not return a reference URI",
      );
    }

    return {
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              fileData: {
                mimeType,
                fileUri,
              },
            },
          ],
        },
      ],
      uploadedFileName: file.name ?? null,
    };
  }

  return {
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: bufferToBase64(options.buffer),
            },
          },
        ],
      },
    ],
    uploadedFileName: null,
  };
}

async function uploadDocumentFile(
  client: GoogleGenAI,
  buffer: ArrayBuffer,
  mimeType: string,
  title: string | null,
  logger: GeminiLogger,
  stages?: GenerateOptions["stages"],
  observe?: DocumentOperationObserver,
  apiKey?: string,
) {
  const displayName = createDisplayName(title);
  logger.info("Uploading document to Gemini file API", {
    mimeType,
  });

  let file: Awaited<ReturnType<GoogleGenAI["files"]["upload"]>>;
  try {
    await stages?.assertCurrent();
    file = await measureDocumentOperation(
      observe,
      "file_upload",
      GOOGLE_MODEL_NAME,
      1,
      () =>
        stages && apiKey
          ? uploadWithinDocumentBudget(buffer, mimeType, apiKey, stages)
          : client.files.upload({
              file: new Blob([buffer], { type: mimeType }),
              config: {
                mimeType,
                ...requestBudget(stages),
                displayName: stages ? "document" : displayName,
              },
            }),
    );
  } catch (error) {
    throw toGeminiError("Gemini file upload failed", error, "file_upload");
  }

  try {
    return await measureDocumentOperation(
      observe,
      "file_activation",
      GOOGLE_MODEL_NAME,
      1,
      async () => {
        const uploadStartedAt = Date.now();
        let currentState = file.state ?? "STATE_UNSPECIFIED";

        while (currentState === "PROCESSING") {
          if (Date.now() - uploadStartedAt > UPLOAD_TIMEOUT_MS) {
            throw new GeminiExtractionError("Gemini file processing timed out");
          }
          await delay(UPLOAD_POLL_INTERVAL_MS);
          let refreshed: Awaited<ReturnType<GoogleGenAI["files"]["get"]>>;
          try {
            await stages?.assertCurrent();
            refreshed = await client.files.get({
              name: file.name ?? "",
              ...(stages ? { config: requestBudget(stages) } : {}),
            });
          } catch (error) {
            throw toGeminiError(
              "Gemini file processing status check failed",
              error,
              "file_processing",
            );
          }
          currentState = refreshed.state ?? currentState;
          if (currentState === "ACTIVE") {
            return refreshed;
          }
        }

        if (currentState === "FAILED") {
          throw new GeminiExtractionError(
            "Gemini failed to process the uploaded document",
          );
        }
        return file;
      },
    );
  } catch (error) {
    if (file.name) await deleteFileQuietly(client, file.name, logger);
    throw error;
  }
}

async function deleteFileQuietly(
  client: GoogleGenAI,
  name: string,
  logger: GeminiLogger,
) {
  if (!name) return;
  try {
    await client.files.delete({
      name,
      config: { httpOptions: { timeout: 5000 } },
    });
  } catch (error) {
    logger.warn(
      "Failed to delete Gemini file",
      createGoogleProviderLogMeta(error, "file_delete"),
    );
  }
}

async function generateWithRetry(
  client: GoogleGenAI,
  contents: GeminiContent[],
  logger: GeminiLogger,
  stages?: GenerateOptions["stages"],
  observe?: DocumentOperationObserver,
) {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_GENERATE_ATTEMPTS; attempt += 1) {
    try {
      await stages?.assertCurrent();
      logger.info("Calling Gemini generateContent", { attempt });
      return await measureDocumentOperation(
        observe,
        "transcription",
        GOOGLE_MODEL_NAME,
        attempt,
        () =>
          client.models.generateContent({
            model: GOOGLE_MODEL_NAME,
            contents,
            config: {
              ...requestBudget(stages),
              responseMimeType: "text/plain",
              maxOutputTokens: 64000,
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.HIGH,
              },
            },
          }),
      );
    } catch (error) {
      lastError = error;
      const retryable = isRetryable(error);
      logger.warn("Gemini generateContent failed", {
        attempt,
        retryable,
        ...createGoogleProviderLogMeta(error, "generate_content"),
      });
      if (stages || !retryable || attempt === MAX_GENERATE_ATTEMPTS) {
        throw toGeminiError(
          "Gemini content generation failed",
          error,
          "generate_content",
        );
      }
      await delay(computeBackoff(attempt));
    }
  }

  throw new GeminiExtractionError("Gemini content generation failed", {
    cause: lastError,
  });
}

function computeBackoff(attempt: number) {
  const jitter = Math.random() * 400;
  return Math.min(10_000, BACKOFF_BASE_MS * 2 ** (attempt - 1) + jitter);
}

function matchesAnyHint(value: string, hints: readonly string[]): boolean {
  if (!value) return false;
  return hints.some((hint) =>
    new RegExp(`\\b${escapeRegex(hint)}\\b`, "iu").test(value),
  );
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildPrompt(title: string | null, language?: string) {
  const languageInstruction = language
    ? buildLanguageInstruction(language)
    : "";

  const lines: string[] = [];
  if (languageInstruction) {
    lines.push(languageInstruction);
  }

  if (title) {
    lines.push(`Document Title: ${title}`);
  }

  lines.push(
    ...[
      "Return a lossless clinical transcription in markdown. Preserve every clinical finding, value, comparator, unit, date, negation, specimen, method, addendum, table row, and section in source order; never summarize away repeated or apparently normal findings.",
      'The very first line must begin with the internal marker "POLARIS_SUMMARY:" (no headings, no bold/italics, no lists) followed by a single patient-facing paragraph in the requested language. The marker is an immutable parser identifier and is removed before display.',
      "That paragraph must contain at most two sentences that capture the most critical updates for clinicians.",
      "When the document contains molecular/IHC/biomarker results that affect treatment decisions, include the key biomarker statuses in the quick take (including negative/wild-type results) without guessing or adding tests not present in the document.",
      "Follow the quick take with structured markdown that calls out diagnoses, therapies, medications, labs, imaging, and follow-up actions.",
      "If the document includes pathology, IHC, molecular/genomic testing, or mutation profiling, include a dedicated section that lists explicitly reported biomarkers/genes and their results. Do NOT omit negative/normal findings (e.g., wild-type, not detected, negative, retained/intact expression). If a report contains a very large 'genes tested' list, summarize it but still list any clinically important genes called out in the interpretation/summary (e.g., KRAS, BRCA1/BRCA2) even when negative.",
      "If germline testing results are present, include them even when negative (e.g., BRCA1/BRCA2: no pathogenic variant detected) and label germline vs somatic when the document states it.",
      "Use concise sentences and bullet lists for findings.",
      'At the end of the response, add a single localized line meaning "Document Type: <concise clinical label>" in the requested language.',
      "PRIVACY: Redact Protected Health Information (PHI) from your output. Replace patient names with [NAME], addresses with [ADDRESS], phone/fax numbers with [PHONE], emails with [EMAIL], SSNs/MRNs/account numbers with [REDACTED]. PRESERVE all clinical terms, biomarker names, lab values, medication names, diagnoses, dates, and medical terminology exactly as written. PRESERVE clinician names in their professional capacity.",
    ],
  );

  return lines.join("\n");
}

function extractResponseMarkdown(
  response: Awaited<ReturnType<GoogleGenAI["models"]["generateContent"]>>,
) {
  const inlineValue = (
    response as {
      text?: string | (() => string | null | undefined);
    }
  ).text;
  let inlineText: string | null | undefined;

  try {
    inlineText =
      typeof inlineValue === "function" ? inlineValue() : inlineValue;
  } catch (_e) {
    // Ignore errors from text() accessor (e.g. on truncation/safety block)
  }

  if (typeof inlineText === "string" && inlineText.trim()) {
    return inlineText;
  }

  // Handle candidates manually to recover partial text (e.g. MAX_TOKENS)
  const candidates = response.candidates ?? [];
  const firstCandidate = candidates[0];

  if (firstCandidate) {
    const parts = firstCandidate.content?.parts ?? [];
    const segments = parts
      .filter((part) => part.thought !== true)
      .map((p) => p.text)
      .filter((t): t is string => typeof t === "string" && t.length > 0);

    if (segments.length > 0) {
      return segments.join("");
    }
  }

  return null;
}

function extractQuickTake(markdown: string) {
  const lines = markdown.split(/\r?\n/u);
  const labelPattern = /^(?:#{1,6}\s*)?(?:>\s*)?(?:[-*+]\s+)?/iu;
  const quickTakePattern = /^(?:assistant quick take\b|polaris_summary:)/iu;

  const stripQuickTakeLabel = (line: string): string | null => {
    const trimmed = line.trim();
    if (!trimmed) return null;

    const stripped = trimmed.replace(labelPattern, "").trimStart();
    const withoutLeadingEmphasis = stripped.replace(/^(\*\*|__)\s*/u, "");
    if (!quickTakePattern.test(withoutLeadingEmphasis)) {
      return null;
    }
    const remainder = withoutLeadingEmphasis
      .replace(quickTakePattern, "")
      .replace(/^[\s:*_\-–—]+/u, "")
      .trim();
    return remainder;
  };

  const isHorizontalRule = (line: string | undefined): boolean => {
    if (!line) return false;
    const trimmed = line.trim();
    return /^(-{3,}|\*{3,}|_{3,})$/u.test(trimmed);
  };

  const isStructuralLine = (line: string): boolean => {
    const trimmed = line.trim();
    if (!trimmed) return true;
    if (/^#{1,6}\s/u.test(trimmed)) return true;
    if (isHorizontalRule(trimmed)) return true;
    if (/^([-*+]|\d+\.)\s+/u.test(trimmed)) return true;
    return false;
  };

  const quickTakeIndex = lines.findIndex(
    (line) => stripQuickTakeLabel(line) !== null,
  );

  if (quickTakeIndex >= 0) {
    const nextLines = [...lines];
    const line = nextLines[quickTakeIndex] ?? "";
    const inlineSummary = stripQuickTakeLabel(line) ?? "";
    nextLines.splice(quickTakeIndex, 1);
    let summary = inlineSummary;

    const sliceStart = quickTakeIndex;
    const removeTrailingBlank = () => {
      if (nextLines[sliceStart]?.trim() === "") {
        nextLines.splice(sliceStart, 1);
      }
    };

    if (!summary) {
      while (nextLines[sliceStart]?.trim() === "") {
        nextLines.splice(sliceStart, 1);
      }

      const paragraph: string[] = [];
      while (sliceStart < nextLines.length) {
        const candidate = nextLines[sliceStart] ?? "";
        if (isStructuralLine(candidate)) {
          break;
        }
        paragraph.push(candidate.trim());
        nextLines.splice(sliceStart, 1);
      }
      summary = paragraph.join(" ").trim();
      removeTrailingBlank();
    } else {
      removeTrailingBlank();
    }

    if (isHorizontalRule(nextLines[sliceStart])) {
      nextLines.splice(sliceStart, 1);
      removeTrailingBlank();
    }

    return {
      summary: summary || truncateSummary(markdown),
      markdown: nextLines.join("\n").trim(),
    };
  }

  return {
    summary: truncateSummary(markdown),
    markdown,
  };
}

function truncateSummary(markdown: string) {
  const cleaned = markdown.replace(/\s+/gu, " ").trim();
  if (!cleaned) {
    return "Document summary unavailable.";
  }
  const MAX_LENGTH = 400;
  return cleaned.length > MAX_LENGTH
    ? `${cleaned.slice(0, MAX_LENGTH - 3).trimEnd()}...`
    : cleaned;
}

function bufferToBase64(buffer: ArrayBuffer): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(buffer).toString("base64");
  }
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function resolveIngestMimeType(options: GenerateOptions): string {
  const mimeType = options.mimeType.trim().toLowerCase();
  if (options.ingestStrategy === "gemini_pdf") {
    if (
      (mimeType === "application/octet-stream" || mimeType.length === 0) &&
      isPdfHeader(options.buffer)
    ) {
      return "application/pdf";
    }
  }
  return options.mimeType;
}

function isPdfHeader(buffer: ArrayBuffer): boolean {
  const view = new Uint8Array(buffer.slice(0, 5));
  return (
    view.length === 5 &&
    view[0] === 0x25 &&
    view[1] === 0x50 &&
    view[2] === 0x44 &&
    view[3] === 0x46 &&
    view[4] === 0x2d
  );
}

function createDisplayName(title: string | null) {
  const fallback = "patient-document.pdf";
  const base = title?.trim() || fallback;
  return base.slice(0, 120);
}

function serialiseRawResponse(payload: unknown) {
  try {
    return JSON.parse(JSON.stringify(payload));
  } catch {
    return null;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function callOpenAiWithRetry<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  logger: GeminiLogger,
  meta: { context: string; model: string },
): Promise<T> {
  let lastError: unknown;

  for (
    let attempt = 1;
    attempt <= OPENAI_COMPLETION_MAX_ATTEMPTS;
    attempt += 1
  ) {
    const { controller, cancel } = createAbortController(
      OPENAI_COMPLETION_TIMEOUT_MS,
    );
    try {
      const result = await operation(controller.signal);
      cancel();
      return result;
    } catch (error) {
      cancel();
      lastError = error;
      const retryable =
        isAbortError(error) ||
        isRetryable(error) ||
        extractStatus(error) === 503;
      logger.warn("OpenAI-compatible Gemini request failed", {
        context: meta.context,
        model: meta.model,
        attempt,
        retryable,
        error: error instanceof Error ? error.message : String(error),
      });
      if (!retryable || attempt === OPENAI_COMPLETION_MAX_ATTEMPTS) {
        throw error;
      }
      await delay(
        computeRetryDelay(OPENAI_COMPLETION_BACKOFF_MS, attempt, 20_000),
      );
    }
  }

  throw lastError ?? new Error("OpenAI-compatible Gemini request failed");
}

function toGeminiError(
  message: string,
  cause: unknown,
  operation: GeminiProviderOperation,
) {
  const providerDiagnostics = extractGoogleProviderDiagnostics(
    cause,
    operation,
  );
  return new GeminiExtractionError(
    formatGeminiProviderFailure(message, providerDiagnostics),
    {
      cause,
      status: providerDiagnostics.status,
      code: providerDiagnostics.code ?? providerDiagnostics.reason,
      providerDiagnostics,
    },
  );
}

function extractGoogleProviderDiagnostics(
  error: unknown,
  operation: GeminiProviderOperation,
): GeminiProviderDiagnostics {
  const payload = parseProviderErrorPayload(error);
  const nestedError = getRecord(payload?.error);
  const directError = getRecord(error);
  const status =
    extractStatus(error) ??
    extractNumericDiagnostic(nestedError?.code) ??
    extractNumericDiagnostic(payload?.code);
  const reason =
    extractSafeDiagnosticToken(nestedError?.status) ??
    extractSafeDiagnosticToken(payload?.status);
  const code = extractSafeDiagnosticToken(directError?.code);

  return {
    provider: "google",
    operation,
    status,
    code,
    reason,
  };
}

function createGoogleProviderLogMeta(
  error: unknown,
  operation: GeminiProviderOperation,
): Record<string, unknown> {
  const diagnostics =
    error instanceof GeminiExtractionError && error.providerDiagnostics
      ? error.providerDiagnostics
      : extractGoogleProviderDiagnostics(error, operation);
  return {
    provider: diagnostics.provider,
    providerOperation: diagnostics.operation,
    ...(diagnostics.status === undefined
      ? {}
      : { providerStatus: diagnostics.status }),
    ...(diagnostics.code ? { providerCode: diagnostics.code } : {}),
    ...(diagnostics.reason ? { providerReason: diagnostics.reason } : {}),
  };
}

function formatGeminiProviderFailure(
  message: string,
  diagnostics: GeminiProviderDiagnostics,
): string {
  const details: string[] = [];
  if (diagnostics.status !== undefined) {
    details.push(`status ${diagnostics.status}`);
  }
  if (diagnostics.reason) {
    details.push(`reason ${diagnostics.reason}`);
  }
  if (diagnostics.code && diagnostics.code !== diagnostics.reason) {
    details.push(`code ${diagnostics.code}`);
  }
  return details.length > 0 ? `${message} (${details.join("; ")})` : message;
}

function parseProviderErrorPayload(
  error: unknown,
): Record<string, unknown> | undefined {
  const message = error instanceof Error ? error.message : undefined;
  if (!message) return undefined;

  const start = message.indexOf("{");
  const end = message.lastIndexOf("}");
  if (start < 0 || end <= start) return undefined;

  try {
    return getRecord(JSON.parse(message.slice(start, end + 1)));
  } catch {
    return undefined;
  }
}

function getRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : undefined;
}

function extractNumericDiagnostic(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value)
    ? value
    : undefined;
}

function extractSafeDiagnosticToken(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const token = value.trim();
  return /^[A-Z][A-Z0-9_]{0,63}$/u.test(token) ? token : undefined;
}

type GoogleGenerateContentResponse = Awaited<
  ReturnType<GoogleGenAI["models"]["generateContent"]>
>;

function extractGoogleResponseDiagnostics(
  response: GoogleGenerateContentResponse,
): GeminiProviderDiagnostics {
  const candidates = response.candidates ?? [];
  const parts = candidates.flatMap((candidate) =>
    candidate.content?.parts ? [...candidate.content.parts] : [],
  );
  const blockReason = extractSafeDiagnosticToken(
    response.promptFeedback?.blockReason,
  );
  const finishReason = extractSafeDiagnosticToken(candidates[0]?.finishReason);
  const usage = response.usageMetadata;

  return {
    provider: "google",
    operation: "generate_content",
    reason: blockReason ?? finishReason,
    blockReason,
    finishReason,
    candidateCount: candidates.length,
    partCount: parts.length,
    textPartCount: parts.filter(
      (part) =>
        part.thought !== true &&
        typeof part.text === "string" &&
        part.text.length > 0,
    ).length,
    promptTokenCount: extractNumericDiagnostic(usage?.promptTokenCount),
    candidatesTokenCount: extractNumericDiagnostic(usage?.candidatesTokenCount),
    thoughtsTokenCount: extractNumericDiagnostic(usage?.thoughtsTokenCount),
    totalTokenCount: extractNumericDiagnostic(usage?.totalTokenCount),
  };
}

function formatGeminiEmptyResponse(
  diagnostics: GeminiProviderDiagnostics,
): string {
  const details = [`candidates ${diagnostics.candidateCount ?? 0}`];
  if ((diagnostics.candidateCount ?? 0) > 0) {
    details.push(`text parts ${diagnostics.textPartCount ?? 0}`);
  }
  if (diagnostics.blockReason) {
    details.push(`block reason ${diagnostics.blockReason}`);
  }
  if (diagnostics.finishReason) {
    details.push(`finish reason ${diagnostics.finishReason}`);
  }
  return `Gemini returned an empty response for document extraction (${details.join("; ")})`;
}

type TextContentItem = TextContent["items"][number];

function normaliseTextContent(items: TextContentItem[]): string {
  return items
    .map((item) =>
      typeof (item as { str?: string }).str === "string"
        ? `${(item as { str?: string }).str}${
            (item as { hasEOL?: boolean }).hasEOL ? "\n" : " "
          }`
        : "",
    )
    .join("")
    .replace(/[ \t]+\n/gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .replace(/[ \t]{2,}/gu, " ")
    .trim();
}

function assertCompleteGeminiResponse(response: GoogleGenerateContentResponse) {
  const finishReason = response.candidates?.[0]?.finishReason;
  if (
    finishReason &&
    finishReason !== "STOP" &&
    finishReason !== "FINISH_REASON_UNSPECIFIED"
  ) {
    const providerDiagnostics = extractGoogleResponseDiagnostics(response);
    throw new GeminiExtractionError(
      `Gemini document extraction did not complete (${finishReason})`,
      {
        code: "incomplete_model_response",
        status: 502,
        providerDiagnostics,
      },
    );
  }
}

function assertCompleteOpenAiResponse(
  response: OpenAI.Chat.Completions.ChatCompletion,
) {
  const finishReason = response.choices?.[0]?.finish_reason;
  if (finishReason && finishReason !== "stop") {
    throw new GeminiExtractionError(
      `OpenAI-compatible document extraction did not complete (${finishReason})`,
      { code: "incomplete_model_response", status: 502 },
    );
  }
}

function extractChatCompletionText(
  response: OpenAI.Chat.Completions.ChatCompletion,
) {
  const choice = response.choices?.[0];
  if (!choice) return null;
  const content = choice.message?.content;
  if (typeof content === "string") return content;
  const maybeParts = content as unknown;
  if (Array.isArray(maybeParts)) {
    return (maybeParts as Array<{ text?: unknown } | string>)
      .map((part: { text?: unknown } | string) => {
        if (typeof part === "string") return part;
        if (
          typeof part === "object" &&
          "text" in part &&
          typeof part.text === "string"
        ) {
          return part.text as string;
        }
        return "";
      })
      .join("");
  }
  return null;
}
