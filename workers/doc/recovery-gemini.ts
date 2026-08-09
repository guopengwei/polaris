import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { instrumentGoogleGenAi } from "@workers/shared/llm-usage";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import { buildLanguageInstruction } from "~/lib/i18n/language-names";

const MODEL_NAME = "gemini-3.6-flash";

export type RecoveryPageInput = {
  pageNumber: number;
  mimeType: string;
  buffer: ArrayBuffer;
};

export type MultipageRecoveryResult = {
  markdown: string;
  summary: string;
  rawResponse: unknown;
  model: string;
  latencyMs: number;
  documentType: string | null;
  warnings: string[];
};

export async function recoverMultipageReportMarkdown({
  apiKey,
  pages,
  title,
  language,
  client: injectedClient,
  metrics,
}: {
  apiKey: string;
  pages: RecoveryPageInput[];
  title: string | null;
  language?: string;
  client?: GoogleGenAI;
  metrics?: MetricsDispatcher;
}): Promise<MultipageRecoveryResult> {
  const baseClient = injectedClient ?? new GoogleGenAI({ apiKey });
  const client = metrics
    ? instrumentGoogleGenAi(baseClient, {
        metrics,
        feature: "document.multipage-recovery",
      })
    : baseClient;
  const startedAt = Date.now();
  const response = await client.models.generateContent({
    model: MODEL_NAME,
    contents: [
      {
        role: "user",
        parts: [
          { text: buildRecoveryPrompt(title, language) },
          ...pages.flatMap((page) => [
            { text: `Page ${page.pageNumber}` },
            {
              inlineData: {
                mimeType: page.mimeType,
                data: arrayBufferToBase64(page.buffer),
              },
            },
          ]),
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      maxOutputTokens: 64000,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
    },
  });

  const text = extractResponseText(response);
  const parsed = JSON.parse(stripJsonFence(text ?? "{}")) as {
    summary?: string;
    markdown?: string;
    documentType?: string | null;
    warnings?: string[];
  };
  const markdown = parsed.markdown?.trim() ?? "";
  const summary = parsed.summary?.trim() ?? "";
  if (!markdown || !summary) {
    throw new Error("Gemini returned an incomplete recovered report");
  }
  return {
    markdown,
    summary,
    rawResponse: response,
    model: response.modelVersion ?? MODEL_NAME,
    latencyMs: Date.now() - startedAt,
    documentType: parsed.documentType?.trim() || null,
    warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
  };
}

function buildRecoveryPrompt(title: string | null, language?: string) {
  const lines: string[] = [];
  const languageInstruction = language
    ? buildLanguageInstruction(language)
    : "";
  if (languageInstruction) {
    lines.push(languageInstruction);
  }
  if (title) {
    lines.push(`Document Title: ${title}`);
  }
  lines.push(
    "You are reconstructing one clinical report from multiple page photos.",
    "Pages are provided in user-reviewed order. Preserve that order and merge the pages into one coherent report.",
    "Return only valid JSON with string fields `summary`, `markdown`, nullable string field `documentType`, and array field `warnings`.",
    "The markdown must preserve headings, tables, key-value sections, diagnoses, therapies, medications, labs, imaging, biomarkers, and follow-up actions where visible.",
    "Do not invent facts for cropped, missing, or unreadable pages. Add a concise warning for each material readability issue.",
    "If pages overlap or repeat, deduplicate repeated headers/footers without dropping clinical findings.",
    "PRIVACY: Redact Protected Health Information (PHI) from your output. Replace patient names with [NAME], addresses with [ADDRESS], phone/fax numbers with [PHONE], emails with [EMAIL], SSNs/MRNs/account numbers with [REDACTED]. PRESERVE all clinical terms, biomarker names, lab values, medication names, diagnoses, dates, and medical terminology exactly as written. PRESERVE clinician names in their professional capacity.",
  );
  return lines.join("\n");
}

function extractResponseText(response: {
  text?: string | (() => string | null | undefined);
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}) {
  const inline = response.text;
  try {
    const value = typeof inline === "function" ? inline() : inline;
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  } catch {
    // Fall through to candidate recovery.
  }

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((part) => part.text)
    .filter((part): part is string => typeof part === "string")
    .join("");
  return text.trim() ? text : null;
}

function stripJsonFence(value: string) {
  return value
    .trim()
    .replace(/^```(?:json)?\s*/iu, "")
    .replace(/\s*```$/u, "");
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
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
