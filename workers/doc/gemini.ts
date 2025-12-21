import { Buffer } from "node:buffer";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { GenaiProviderMode } from "@workers/lib/genai/config";
import { createKaopuClient } from "@workers/lib/kaopu/client";
import OpenAI from "openai";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type {
  PDFDocumentProxy,
  TextContent,
} from "pdfjs-dist/types/src/display/api";
import type { GeminiIngestStrategy } from "~/lib/documents/ingest-strategy";
import { buildLanguageInstruction } from "~/lib/i18n/language-names";

const GOOGLE_MODEL_NAME = "gemini-3-flash-preview";
const MAX_GENERATE_ATTEMPTS = 3;
const BACKOFF_BASE_MS = 750;
const UPLOAD_POLL_INTERVAL_MS = 1_000;
const UPLOAD_TIMEOUT_MS = 120_000;
const REMOTE_OCR_TIMEOUT_MS = 30_000;
const REMOTE_OCR_MAX_ATTEMPTS = 2;
const REMOTE_OCR_BACKOFF_BASE_MS = 1_000;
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
  summary: string;
  rawResponse: unknown;
  model: string;
  latencyMs: number;
  documentType?: string | null;
  documentTypeSource?: "inline" | "heuristic" | "none";
};

type PdfTextPage = {
  pageNumber: number;
  text: string;
  charCount: number;
};

export class GeminiExtractionError extends Error {
  code?: string;
  status?: number;

  constructor(
    message: string,
    options: { cause?: unknown; code?: string; status?: number } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "GeminiExtractionError";
    this.code = options.code;
    this.status = options.status;
  }
}

type GenerateOptions = {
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
  kaopu?: {
    apiKey: string;
    baseUrl: string;
    ocrModel?: string;
    client?: OpenAI;
  };
  openAi?: {
    apiKey: string;
    baseUrl: string;
    client?: OpenAI;
    model?: string;
    defaultHeaders?: Record<string, string>;
    ocrEndpoint?: string;
    ocrApiKey?: string;
  };
  remoteOcr?: {
    endpoint: string;
    apiKey?: string;
    fileName?: string;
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

type RemoteOcrOptions = NonNullable<GenerateOptions["remoteOcr"]>;

async function generateWithRemoteOcr(
  options: GenerateOptions,
  remote: RemoteOcrOptions,
): Promise<GeminiMarkdownResult> {
  const startedAt = Date.now();
  const endpoint = remote.endpoint?.trim();
  if (!endpoint) {
    throw new GeminiExtractionError("Remote OCR endpoint is not configured");
  }

  const fileName = remote.fileName ?? buildRemoteFileName(options.mimeType);
  const fileBase64 = Buffer.from(options.buffer).toString("base64");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(remote.apiKey ? { "x-api-key": remote.apiKey } : {}),
    },
    body: JSON.stringify({
      filename: fileName,
      file_base64: fileBase64,
      is_bundle_subdocument: false,
    }),
  });

  if (!response.ok) {
    throw new GeminiExtractionError(
      `Remote OCR request failed with status ${response.status}`,
    );
  }

  const payload = (await response.json()) as Record<string, unknown>;
  const rawText =
    typeof payload.raw_text === "string" ? payload.raw_text.trim() : "";
  if (!rawText) {
    throw new GeminiExtractionError("Remote OCR returned empty text output");
  }

  const summaryText = extractSummaryText(payload.summary);
  const latencyMs = Date.now() - startedAt;

  return {
    markdown: rawText,
    summary: summaryText || rawText.slice(0, 500),
    rawResponse: payload,
    model: "remote_ocr",
    latencyMs,
  };
}

async function generateWithKaopuImage(
  options: GenerateOptions,
): Promise<GeminiMarkdownResult> {
  if (!options.kaopu) {
    throw new GeminiExtractionError("Kaopu OCR configuration missing");
  }
  const startedAt = Date.now();
  const client =
    options.kaopu.client ??
    createKaopuClient({
      apiKey: options.kaopu.apiKey,
      baseUrl: options.kaopu.baseUrl,
    });

  const model = options.kaopu.ocrModel ?? "hunyuanocr";
  const encoded = Buffer.from(options.buffer).toString("base64");
  const response = await client.chat.completions.create({
    model,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Extract all legible text from this image. Preserve line breaks and section order. Do not summarize.",
          },
          {
            type: "image_url",
            image_url: {
              url: `data:${options.mimeType};base64,${encoded}`,
            },
          },
        ],
      },
    ],
    max_tokens: 4096,
  });

  const text = extractChatMessage(response);
  if (!text) {
    throw new GeminiExtractionError("Kaopu OCR returned empty text");
  }

  const latencyMs = Date.now() - startedAt;
  return {
    markdown: text,
    summary: text.slice(0, 500),
    rawResponse: response,
    model,
    latencyMs,
  };
}

function extractChatMessage(response: OpenAI.Chat.Completions.ChatCompletion) {
  const choice = response.choices?.[0];
  const content = choice?.message?.content as unknown;
  if (typeof content === "string") {
    return content.trim();
  }
  if (Array.isArray(content)) {
    return (content as Array<unknown>)
      .map((part: unknown) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          const value = (part as { text?: unknown }).text;
          return typeof value === "string" ? value : "";
        }
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

function extractSummaryText(summary: unknown): string {
  if (!summary) return "";
  if (typeof summary === "string") return summary.trim();
  if (typeof summary === "object") {
    const maybe = summary as Record<string, unknown>;
    const findings = maybe.key_findings;
    if (Array.isArray(findings)) {
      const joined = findings
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
        .join("\n");
      if (joined) return joined;
    }
    const documentType =
      typeof maybe.document_type === "string" ? maybe.document_type : "";
    if (documentType) return documentType;
  }
  return "";
}

function buildRemoteFileName(mimeType: string): string {
  const normalised = mimeType.toLowerCase();
  if (normalised.includes("pdf")) return "document.pdf";
  if (normalised.includes("word")) return "document.docx";
  return "document.bin";
}

function resolveOpenAiModel(model?: string): string {
  const trimmed = model?.trim();
  if (trimmed && !trimmed.toLowerCase().startsWith("gemini")) {
    return trimmed;
  }
  if (trimmed) {
    throw new GeminiExtractionError(
      "OpenAI model for Gemini fallback must be an OpenAI-compatible identifier (e.g. gpt-4o-mini), not a Gemini model name.",
    );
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
  const isPdf =
    options.mimeType === "application/pdf" ||
    options.mimeType === "application/octet-stream";
  const isWord =
    options.mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    options.mimeType === "application/msword";

  if (options.remoteOcr && (isPdf || isWord)) {
    try {
      const result = await generateWithRemoteOcr(options, options.remoteOcr);
      return attachDocumentType(result);
    } catch (error) {
      options.logger.warn(
        "Remote OCR failed, falling back to Gemini-based ingestion",
        { error: error instanceof Error ? error.message : String(error) },
      );
    }
  }

  if (options.kaopu && options.ingestStrategy === "gemini_image") {
    try {
      const result = await generateWithKaopuImage(options);
      return attachDocumentType(result);
    } catch (error) {
      options.logger.warn("Kaopu OCR failed, falling back to Gemini", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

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
        {
          error: error instanceof Error ? error.message : String(error),
        },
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
    );
    const latencyMs = Date.now() - requestStartedAt;

    const rawMarkdown = extractResponseMarkdown(response);
    if (!rawMarkdown) {
      throw new GeminiExtractionError(
        "Gemini returned an empty response for document extraction",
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
    const remoteOcrEndpoint = options.openAi?.ocrEndpoint?.trim();
    const remoteOcrApiKey = options.openAi?.ocrApiKey?.trim();
    const canUseRemoteOcr = Boolean(isScanned && remoteOcrEndpoint);
    let usedRemoteOcr = false;

    if (isScanned) {
      if (remoteOcrEndpoint) {
        options.logger.info("PDF appears scanned; using remote OCR endpoint.", {
          endpoint: remoteOcrEndpoint,
          textualRatio,
          averageChars,
          apiKeyPresent: Boolean(remoteOcrApiKey),
        });
      } else {
        options.logger.warn(
          "PDF appears scanned but no OCR endpoint is configured; falling back to raw text placeholders.",
          { textualRatio, averageChars },
        );
      }
    }

    let sourceText: string;
    if (canUseRemoteOcr && remoteOcrEndpoint) {
      usedRemoteOcr = true;
      sourceText = await performRemoteOcrForPdf(
        options.buffer,
        remoteOcrEndpoint,
        options.logger,
        remoteOcrApiKey,
      );
    } else {
      sourceText = pages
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
    }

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
      summary,
      rawResponse: serialiseRawResponse({
        response,
        pdfAnalysis: {
          pages: pages.length,
          averageChars,
          textualRatio,
          isScanned,
          ocrSkipped: isScanned && !usedRemoteOcr,
          remoteOcr: usedRemoteOcr,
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
                "You are a medical imaging assistant that summarises scans into clinical markdown.",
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

async function performRemoteOcrForPdf(
  buffer: ArrayBuffer,
  endpoint: string,
  logger: GeminiLogger,
  apiKey?: string,
) {
  let lastError: unknown;

  for (let attempt = 1; attempt <= REMOTE_OCR_MAX_ATTEMPTS; attempt += 1) {
    const { controller, cancel } = createAbortController(REMOTE_OCR_TIMEOUT_MS);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/pdf",
          accept: "application/json,text/plain",
          ...(apiKey ? { "x-api-key": apiKey } : {}),
        },
        body: buffer,
        signal: controller.signal,
      });
      cancel();

      if (!response.ok) {
        const retryable =
          response.status === 408 ||
          response.status === 429 ||
          response.status >= 500;
        if (retryable && attempt < REMOTE_OCR_MAX_ATTEMPTS) {
          logger.warn("Remote OCR service returned retryable status", {
            attempt,
            status: response.status,
          });
          await delay(
            computeRetryDelay(REMOTE_OCR_BACKOFF_BASE_MS, attempt, 15_000),
          );
          continue;
        }
        const errorBody = await readErrorBody(response);
        throw new GeminiExtractionError(
          `Remote OCR service returned ${response.status}`,
          {
            status: response.status,
            cause: errorBody,
          },
        );
      }

      const text = await parseRemoteOcrResponse(response);
      logger.info("Remote OCR service succeeded", {
        endpoint,
        responseBytes: text.length,
        attempt,
      });
      return text;
    } catch (error) {
      cancel();
      lastError = error;
      const retryable =
        isAbortError(error) ||
        isRetryable(error) ||
        extractStatus(error) === 503;
      logger.warn("Remote OCR service request failed", {
        attempt,
        retryable,
        error: error instanceof Error ? error.message : String(error),
      });
      if (!retryable || attempt === REMOTE_OCR_MAX_ATTEMPTS) {
        throw new GeminiExtractionError("Remote OCR service request failed", {
          cause: error,
        });
      }
      await delay(
        computeRetryDelay(REMOTE_OCR_BACKOFF_BASE_MS, attempt, 15_000),
      );
    }
  }

  throw new GeminiExtractionError("Remote OCR service request failed", {
    cause: lastError,
  });
}

async function buildContents(
  client: GoogleGenAI,
  options: GenerateOptions,
): Promise<{ contents: GeminiContent[]; uploadedFileName: string | null }> {
  const prompt = buildPrompt(options.documentTitle, options.language);

  if (options.ingestStrategy === "gemini_pdf") {
    const file = await uploadDocumentFile(
      client,
      options.buffer,
      options.mimeType,
      options.documentTitle,
      options.logger,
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
                mimeType: options.mimeType,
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
              mimeType: options.mimeType,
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
) {
  const blob = new Blob([buffer], { type: mimeType });
  const displayName = createDisplayName(title);
  logger.info("Uploading document to Gemini file API", {
    mimeType,
    displayName,
  });

  const file = await client.files.upload({
    file: blob,
    config: {
      mimeType,
      displayName,
    },
  });

  const uploadStartedAt = Date.now();
  let currentState = file.state ?? "STATE_UNSPECIFIED";

  while (currentState === "PROCESSING") {
    if (Date.now() - uploadStartedAt > UPLOAD_TIMEOUT_MS) {
      throw new GeminiExtractionError("Gemini file processing timed out");
    }
    await delay(UPLOAD_POLL_INTERVAL_MS);
    const refreshed = await client.files.get({ name: file.name ?? "" });
    currentState = refreshed.state ?? currentState;
    if (currentState === "FAILED") {
      throw new GeminiExtractionError(
        "Gemini failed to process the uploaded document",
      );
    }
    if (currentState === "ACTIVE") {
      return refreshed;
    }
  }

  return file;
}

async function deleteFileQuietly(
  client: GoogleGenAI,
  name: string,
  logger: GeminiLogger,
) {
  if (!name) return;
  try {
    await client.files.delete({ name });
  } catch (error) {
    logger.warn("Failed to delete Gemini file", {
      name,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function generateWithRetry(
  client: GoogleGenAI,
  contents: GeminiContent[],
  logger: GeminiLogger,
) {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_GENERATE_ATTEMPTS; attempt += 1) {
    try {
      logger.info("Calling Gemini generateContent", { attempt });
      return await client.models.generateContent({
        model: GOOGLE_MODEL_NAME,
        contents,
        config: {
          responseMimeType: "text/plain",
          maxOutputTokens: 64000,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });
    } catch (error) {
      lastError = error;
      const retryable = isRetryable(error);
      logger.warn("Gemini generateContent failed", {
        attempt,
        retryable,
        error: error instanceof Error ? error.message : String(error),
      });
      if (!retryable || attempt === MAX_GENERATE_ATTEMPTS) {
        throw toGeminiError("Gemini content generation failed", error);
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
    lines.push(
      'NOTE: Keep the literal label "Assistant Quick Take:" in English (do not translate that label).',
    );
  }

  if (title) {
    lines.push(`Document Title: ${title}`);
  }

  lines.push(
    ...[
      "Return markdown summarizing the entire document, preserving the original section structure and ordering where possible.",
      'The very first line must begin with the literal text "Assistant Quick Take:" (no headings, no bold/italics, no lists) followed by a single paragraph.',
      "That paragraph must contain at most two sentences that capture the most critical updates for clinicians.",
      "Follow the quick take with structured markdown that calls out diagnoses, therapies, medications, labs, imaging, and follow-up actions.",
      "Use concise sentences and bullet lists for findings.",
      'At the end of the response, add a single line exactly in the format: "Document Type: <concise clinical label>" (e.g., "Pathology report", "Genomic sequencing report", "MRI radiology report").',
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
  const quickTakePattern = /^assistant quick take\b/iu;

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

function createDisplayName(title: string | null) {
  const fallback = "patient-document.pdf";
  const base = title?.trim() || fallback;
  return base.slice(0, 120);
}

function isRetryable(error: unknown) {
  const status = extractStatus(error);
  if (status === 429 || status === 408) {
    return true;
  }
  if (typeof status === "number" && status >= 500) {
    return true;
  }
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (message.includes("timeout") || message.includes("network")) {
      return true;
    }
  }
  return false;
}

function extractStatus(error: unknown): number | undefined {
  if (typeof error === "object" && error && "status" in error) {
    const value = (error as { status?: number }).status;
    if (typeof value === "number") return value;
  }
  if (
    typeof error === "object" &&
    error &&
    "cause" in error &&
    typeof (error as { cause?: { status?: number } }).cause === "object"
  ) {
    const cause = (error as { cause?: { status?: number } }).cause;
    if (cause && typeof cause.status === "number") {
      return cause.status;
    }
  }
  return undefined;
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

function computeRetryDelay(baseMs: number, attempt: number, maxMs: number) {
  const jitter = Math.random() * 400;
  return Math.min(maxMs, baseMs * 2 ** (attempt - 1) + jitter);
}

function createAbortController(timeoutMs: number) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const cancel = () => clearTimeout(timeoutId);
  return { controller, cancel };
}

function isAbortError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === "object" && "name" in (error as { name?: unknown })) {
    return (error as { name?: unknown }).name === "AbortError";
  }
  return false;
}

async function readErrorBody(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return response.json().catch(() => undefined);
  }
  return response.text().catch(() => undefined);
}

async function parseRemoteOcrResponse(response: Response): Promise<string> {
  const contentType = response.headers.get("content-type") ?? "";
  let text: string | undefined;
  if (contentType.includes("application/json")) {
    const payload = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (payload) {
      text =
        typeof payload.text === "string"
          ? payload.text
          : typeof payload.markdown === "string"
            ? payload.markdown
            : typeof payload.raw_text === "string"
              ? payload.raw_text
              : undefined;
    }
  } else {
    text = await response.text();
  }

  if (!text || !text.trim()) {
    throw new GeminiExtractionError(
      "Remote OCR service returned an empty response",
      { status: response.status },
    );
  }
  return text;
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

function toGeminiError(message: string, cause: unknown) {
  const status = extractStatus(cause);
  const code =
    typeof cause === "object" && cause && "code" in cause
      ? String((cause as { code?: string | number }).code)
      : undefined;
  return new GeminiExtractionError(message, {
    cause,
    status,
    code,
  });
}

type TextContentItem = TextContent["items"][number];

function normaliseTextContent(items: TextContentItem[]): string {
  return items
    .map((item) =>
      typeof (item as { str?: string }).str === "string"
        ? (item as { str?: string }).str
        : "",
    )
    .join(" ")
    .replace(/\s+/gu, " ")
    .trim();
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

function _extractChatCompletionJson(
  response: OpenAI.Chat.Completions.ChatCompletion,
) {
  const text = extractChatCompletionText(response);
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
