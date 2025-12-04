import { GoogleGenAI } from "@google/genai";

import type { GeminiIngestStrategy } from "~/lib/documents/ingest-strategy";

const MODEL_NAME = "gemini-2.5-flash";
const MAX_GENERATE_ATTEMPTS = 3;
const BACKOFF_BASE_MS = 750;
const UPLOAD_POLL_INTERVAL_MS = 1_000;
const UPLOAD_TIMEOUT_MS = 120_000;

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
  apiKey: string;
  buffer: ArrayBuffer;
  documentTitle: string | null;
  mimeType: string;
  ingestStrategy: GeminiIngestStrategy;
  logger: GeminiLogger;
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

export async function generateGeminiMarkdown(
  options: GenerateOptions,
): Promise<GeminiMarkdownResult> {
  const client = new GoogleGenAI({ apiKey: options.apiKey });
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
      model: response.modelVersion ?? MODEL_NAME,
      latencyMs,
    };
  } finally {
    if (uploadedFileName) {
      await deleteFileQuietly(client, uploadedFileName, options.logger);
    }
  }
}

async function buildContents(
  client: GoogleGenAI,
  options: GenerateOptions,
): Promise<{ contents: GeminiContent[]; uploadedFileName: string | null }> {
  const prompt = buildPrompt(options.documentTitle);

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
        model: MODEL_NAME,
        contents,
        config: {
          responseMimeType: "text/plain",
          maxOutputTokens: 128000,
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

function buildPrompt(title: string | null) {
  const header = title ? `Document Title: ${title}\n` : "";
  return (
    header +
    [
      "Return markdown summarizing the entire document, preserving original headings and sections where possible.",
      'Begin with a single paragraph labeled "Assistant Quick Take:" containing at most two sentences that capture the most critical updates for clinicians.',
      "Follow the quick take with structured markdown that calls out diagnoses, therapies, medications, labs, imaging, and follow-up actions.",
      "Use concise sentences and bullet lists for findings, and prefer the document's own section names when available.",
    ].join("\n")
  );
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
  const quickTakeIndex = lines.findIndex(
    (line) =>
      /^#+\s*assistant quick take\b[:-]*/iu.test(line.trim()) ||
      /^assistant quick take\b[:-]*/iu.test(line.trim()),
  );

  if (quickTakeIndex >= 0) {
    const line = lines[quickTakeIndex] ?? "";
    const summary = line
      .replace(/^#+/u, "")
      .replace(/assistant quick take\b[:-]*/iu, "")
      .trim();
    const nextLines = [...lines];
    nextLines.splice(quickTakeIndex, 1);
    if (nextLines[quickTakeIndex]?.trim() === "") {
      nextLines.splice(quickTakeIndex, 1);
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
  return cleaned || "Document summary unavailable.";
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
