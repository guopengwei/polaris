import type { Env } from "@workers/shared/bindings";

export type GenaiProviderMode = "auto" | "google" | "openai";

export type OpenAiGenaiConfig = {
  apiKey: string;
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
  ocrEndpoint?: string;
  ocrApiKey?: string;
} | null;

export type GenaiConfig = {
  readonly mode: GenaiProviderMode;
  readonly googleApiKey?: string;
  readonly openAi: OpenAiGenaiConfig;
  readonly openAiModel?: string;
  readonly kaopu?: {
    baseUrl: string;
    apiKey: string;
    ocrModel?: string;
    medgemmaModel?: string;
  } | null;
};

const DEFAULT_OPENAI_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_OPENAI_REFERER = "https://polaris.dpath.ai";
const DEFAULT_OPENAI_TITLE = "Polaris Gemini Fallback";

export function resolveGenaiConfig(env: Env): GenaiConfig {
  const mode = resolveProviderMode(env);
  const googleApiKey = resolveOptionalGeminiApiKey(env);
  const openAi = resolveOpenAiConfig(env);
  const openAiModel = resolveOpenAiModel(env);
  const kaopu = resolveKaopuConfig(env);

  return {
    mode,
    googleApiKey,
    openAi,
    openAiModel,
    kaopu,
  };
}

function resolveOptionalGeminiApiKey(env: Env): string | undefined {
  const record = env as unknown as Record<string, unknown>;
  const value = record.GEMINI_API_KEY;
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function resolveOpenAiConfig(env: Env): OpenAiGenaiConfig {
  const record = env as unknown as Record<string, unknown>;
  const apiKey = record.OPENAI_API_KEY;
  if (typeof apiKey !== "string" || apiKey.length === 0) {
    return null;
  }
  const base = record.OPENAI_BASE_URL;
  const baseUrl =
    typeof base === "string" && base.length > 0
      ? base
      : DEFAULT_OPENAI_BASE_URL;
  const defaultHeaders = resolveOpenAiDefaultHeaders(env, baseUrl);
  const ocrEndpoint = resolveOpenAiOcrEndpoint(env);
  const ocrApiKey = resolveOpenAiOcrApiKey(env);
  return { apiKey, baseUrl, defaultHeaders, ocrEndpoint, ocrApiKey };
}

function resolveOpenAiModel(env: Env): string | undefined {
  const record = env as unknown as Record<string, unknown>;
  const model = record.OPENAI_MODEL;
  return typeof model === "string" && model.length > 0 ? model : undefined;
}

function resolveKaopuConfig(env: Env) {
  const record = env as unknown as Record<string, unknown>;
  const apiKey = record.KAOPU_API_KEY;
  if (typeof apiKey !== "string" || apiKey.length === 0) {
    return null;
  }
  const baseUrlRaw = record.KAOPU_BASE_URL;
  const baseUrl =
    typeof baseUrlRaw === "string" && baseUrlRaw.length > 0
      ? baseUrlRaw
      : "http://157.148.21.100:9000/v1";
  const ocrModel =
    typeof record.KAOPU_OCR_MODEL === "string" &&
    record.KAOPU_OCR_MODEL.length > 0
      ? record.KAOPU_OCR_MODEL
      : undefined;
  const medgemmaModel =
    typeof record.KAOPU_MEDGEMMA_MODEL === "string" &&
    record.KAOPU_MEDGEMMA_MODEL.length > 0
      ? record.KAOPU_MEDGEMMA_MODEL
      : undefined;

  return { baseUrl, apiKey, ocrModel, medgemmaModel };
}

function resolveProviderMode(env: Env): GenaiProviderMode {
  const record = env as unknown as Record<string, unknown>;
  const raw = record.GENAI_PROVIDER_MODE;
  if (raw === "google" || raw === "openai" || raw === "auto") {
    return raw;
  }
  if (typeof raw === "string") {
    const normalised = raw.trim().toLowerCase();
    if (normalised === "google" || normalised === "openai") {
      return normalised;
    }
  }
  return "auto";
}

function resolveOpenAiOcrEndpoint(env: Env): string | undefined {
  const record = env as unknown as Record<string, unknown>;
  const value = record.OPENAI_OCR_ENDPOINT;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveOpenAiOcrApiKey(env: Env): string | undefined {
  const record = env as unknown as Record<string, unknown>;
  const value = record.OPENAI_OCR_API_KEY;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveOpenAiDefaultHeaders(
  env: Env,
  baseUrl: string,
): Record<string, string> | undefined {
  const openRouter = baseUrl.includes("openrouter.ai");
  const record = env as unknown as Record<string, unknown>;
  const referer =
    typeof record.OPENAI_HTTP_REFERER === "string" &&
    record.OPENAI_HTTP_REFERER.length > 0
      ? record.OPENAI_HTTP_REFERER
      : typeof record.APP_BASE_URL === "string" &&
          record.APP_BASE_URL.length > 0
        ? record.APP_BASE_URL
        : DEFAULT_OPENAI_REFERER;
  const title =
    typeof record.OPENAI_HTTP_TITLE === "string" &&
    record.OPENAI_HTTP_TITLE.length > 0
      ? record.OPENAI_HTTP_TITLE
      : DEFAULT_OPENAI_TITLE;

  if (openRouter) {
    return {
      "HTTP-Referer": referer,
      "X-Title": title,
    };
  }

  return undefined;
}
