import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import { createCanvas } from "@napi-rs/canvas";
import { type GeminiLogger, generateGeminiMarkdown } from "@workers/doc/gemini";

if (typeof OffscreenCanvas === "undefined") {
  class NodeOffscreenCanvas {
    width: number;
    height: number;
    #canvas;

    constructor(width: number, height: number) {
      this.width = Math.ceil(width);
      this.height = Math.ceil(height);
      this.#canvas = createCanvas(this.width, this.height);
    }

    getContext(type: "2d") {
      if (type !== "2d") return null;
      return this.#canvas.getContext("2d");
    }

    async convertToBlob(options?: { type?: string; quality?: number }) {
      const mimeType: "image/png" | "image/jpeg" =
        options?.type === "image/jpeg" ? "image/jpeg" : "image/png";
      const quality = options?.quality ?? 0.85;
      const buffer =
        mimeType === "image/jpeg"
          ? this.#canvas.toBuffer(mimeType, quality)
          : this.#canvas.toBuffer(mimeType);
      const view = new Uint8Array(buffer.length);
      view.set(buffer);
      return new Blob([view], { type: mimeType });
    }
  }

  (
    globalThis as typeof globalThis & {
      OffscreenCanvas: typeof OffscreenCanvas;
    }
  ).OffscreenCanvas = NodeOffscreenCanvas as unknown as typeof OffscreenCanvas;
}

const logger: GeminiLogger = {
  info: (message, meta) => console.log(`ℹ️  ${message}`, meta ?? ""),
  warn: (message, meta) => console.warn(`⚠️  ${message}`, meta ?? ""),
  error: (message, meta) => console.error(`❌ ${message}`, meta ?? ""),
};

async function main() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY must be set (e.g. source .dev.vars) before running this script.",
    );
  }
  const baseUrl = process.env.OPENAI_BASE_URL ?? "https://openrouter.ai/api/v1";
  const openAiModel = process.env.OPENAI_MODEL;
  const ocrEndpoint = process.env.OPENAI_OCR_ENDPOINT;
  const ocrApiKey = process.env.OPENAI_OCR_API_KEY;
  const providerMode =
    (process.env.GENAI_PROVIDER_MODE as "auto" | "google" | "openai") ??
    "openai";
  const defaultHeaders = baseUrl.includes("openrouter.ai")
    ? {
        "HTTP-Referer":
          process.env.OPENAI_HTTP_REFERER ??
          process.env.APP_BASE_URL ??
          "https://polaris.dpath.ai",
        "X-Title":
          process.env.OPENAI_HTTP_TITLE ?? "Polaris Gemini Fallback (Local)",
      }
    : undefined;

  const pdfPath = path.resolve(
    process.argv[2] ?? "SYC-Bloodtest_25Aug2025.pdf",
  );
  console.log(`📄 Loading PDF from ${pdfPath}`);
  const buffer = await readFile(pdfPath);
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  );

  console.log("🤖 Running document extraction via OpenAI-compatible fallback…");
  const result = await generateGeminiMarkdown({
    buffer: arrayBuffer,
    documentTitle: path.basename(pdfPath),
    mimeType: "application/pdf",
    ingestStrategy: "gemini_pdf",
    logger,
    providerMode,
    openAi: {
      apiKey,
      baseUrl,
      model: openAiModel,
      defaultHeaders,
      ocrEndpoint,
      ocrApiKey,
    },
  });

  console.log(
    `✅ Extraction complete in ${result.latencyMs}ms using ${result.model}`,
  );
  console.log(`Summary: ${result.summary}`);
  if (result.markdown) {
    console.log(
      `Markdown sample:\n${result.markdown.slice(0, 600)}${
        result.markdown.length > 600 ? "…" : ""
      }`,
    );
  }
}

main().catch((error) => {
  console.error("Fallback PDF extraction failed:", error);
  process.exitCode = 1;
});
