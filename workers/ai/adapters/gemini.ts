import {
  type GenerateContentResponse,
  GoogleGenAI,
  type Part,
} from "@google/genai";
import { resolveGenaiConfig } from "@workers/lib/genai/config";
import {
  type CircuitBreaker,
  CircuitBreakerOpenError,
} from "@workers/shared/circuit-breaker";
import {
  type EncryptedLlmCache,
  hashFingerprint,
  type LlmCacheReadResult,
} from "@workers/shared/llm-cache";
import type { WorkerLogger } from "@workers/shared/logger";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import OpenAI from "openai";

import {
  createKaopuClient,
  DEFAULT_KAOPU_MEDGEMMA_MODEL,
} from "../../lib/kaopu/client";
import { AiResponseError, AiTransportError, isRetryableError } from "../errors";

interface GeminiAdapterOptions {
  readonly env: Env;
  readonly logger: WorkerLogger;
  readonly cache: EncryptedLlmCache;
  readonly breaker: CircuitBreaker;
  readonly apiKey?: string;
  readonly model?: string;
  readonly maxAttempts?: number;
  readonly backoffBaseMs?: number;
  readonly backoffMaxMs?: number;
  readonly client?: GoogleGenAI;
  readonly openAiClient?: OpenAI;
  readonly kaopuClient?: OpenAI;
  readonly kaopuModel?: string;
}

export interface GeminiPromptConfig {
  readonly namespace: string;
  readonly prompt: string;
  readonly context?: string;
  readonly language?: string; // Target language for response (e.g., "en", "es", "fr")
  readonly metadata?: Record<string, unknown>;
  readonly ttlSeconds?: number;
  readonly temperature?: number;
  readonly maxOutputTokens?: number;
  readonly model?: string;
}

export interface GeminiResult {
  readonly text: string;
  readonly cached: boolean;
  readonly cacheKey: string;
  readonly model: string;
  readonly metadata: Record<string, unknown>;
  readonly provider: GeminiProvider;
}

type GeminiProvider = "google" | "openai" | "kaopu";
type ProviderMode = "auto" | "google" | "openai";

const DEFAULT_GOOGLE_MODEL = "gemini-3-flash-preview";
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BACKOFF_BASE_MS = 500;
const DEFAULT_BACKOFF_MAX_MS = 5_000;
const BACKOFF_JITTER_MS = 250;

export class GeminiAdapter {
  private readonly logger: WorkerLogger;
  private readonly cache: EncryptedLlmCache;
  private readonly breaker: CircuitBreaker;
  private readonly googleClient?: GoogleGenAI;
  private readonly openAiClient?: OpenAI;
  private readonly kaopuClient?: OpenAI;
  private readonly defaultModel: string;
  private readonly openAiModel?: string;
  private readonly kaopuModel?: string;
  private readonly maxAttempts: number;
  private readonly backoffBaseMs: number;
  private readonly backoffMaxMs: number;
  private readonly providerMode: ProviderMode;

  constructor(options: GeminiAdapterOptions) {
    this.logger = options.logger.child({ system: "gemini-adapter" });
    this.cache = options.cache;
    this.breaker = options.breaker;
    const config = resolveGenaiConfig(options.env);
    this.providerMode = config.mode;
    this.openAiModel = config.openAiModel;
    if (config.kaopu?.apiKey) {
      this.kaopuClient =
        options.kaopuClient ??
        createKaopuClient({
          apiKey: config.kaopu.apiKey,
          baseUrl: config.kaopu.baseUrl,
        });
      this.kaopuModel =
        options.kaopuModel ??
        config.kaopu.medgemmaModel ??
        DEFAULT_KAOPU_MEDGEMMA_MODEL;
    }
    const googleApiKey = options.apiKey ?? config.googleApiKey;
    if (this.providerMode !== "openai" && googleApiKey) {
      this.googleClient =
        options.client ?? new GoogleGenAI({ apiKey: googleApiKey });
    }
    if (this.providerMode !== "google" && config.openAi?.apiKey) {
      this.openAiClient =
        options.openAiClient ??
        new OpenAI({
          apiKey: config.openAi.apiKey,
          baseURL: config.openAi.baseUrl,
          defaultHeaders: config.openAi.defaultHeaders,
        });
    }
    if (!this.googleClient && !this.openAiClient && !this.kaopuClient) {
      throw new Error(
        "Neither Google nor OpenAI-compatible Gemini providers are configured",
      );
    }
    this.defaultModel =
      this.kaopuModel ?? options.model ?? DEFAULT_GOOGLE_MODEL;
    const resolvedMaxAttempts = resolvePositiveInteger(
      options.maxAttempts,
      DEFAULT_MAX_ATTEMPTS,
      1,
    );
    const resolvedBackoffBase = resolvePositiveInteger(
      options.backoffBaseMs,
      DEFAULT_BACKOFF_BASE_MS,
      1,
    );
    const resolvedBackoffMax = resolvePositiveInteger(
      options.backoffMaxMs,
      DEFAULT_BACKOFF_MAX_MS,
      resolvedBackoffBase,
    );
    this.maxAttempts = resolvedMaxAttempts;
    this.backoffBaseMs = resolvedBackoffBase;
    this.backoffMaxMs = Math.max(resolvedBackoffBase, resolvedBackoffMax);
  }

  async generateText(config: GeminiPromptConfig): Promise<GeminiResult> {
    const model = this.resolveRequestedModel(config.model);
    const language = normalizeQueueLanguage(config.language);
    const fingerprint = await hashFingerprint([
      model,
      config.prompt,
      config.context ?? "",
      language,
      config.metadata ?? {},
    ]);
    const cacheHit = await this.cache.read(config.namespace, fingerprint);
    if (cacheHit) {
      this.logger.debug("Gemini cache hit", {
        namespace: config.namespace,
        cacheKey: cacheHit.cacheKey,
        model,
      });
      return toGeminiResult(cacheHit, model, true);
    }

    try {
      const result = await this.breaker.execute(() =>
        this.invokeWithRetry(model, config, fingerprint),
      );
      await this.cache.write({
        namespace: config.namespace,
        fingerprint,
        response: result.text,
        metadata: {
          model,
          fingerprint,
          language,
          promptMetadata: config.metadata ?? {},
          cachedAt: new Date().toISOString(),
          provider: result.provider,
        },
        ttlSeconds: config.ttlSeconds,
      });
      return { ...result, cached: false };
    } catch (error) {
      if (error instanceof CircuitBreakerOpenError) {
        throw new AiTransportError("Gemini circuit breaker open", {
          retryable: true,
          cause: error,
        });
      }
      throw error;
    }
  }

  private async invokeWithRetry(
    model: string,
    config: GeminiPromptConfig,
    fingerprint: string,
  ): Promise<GeminiResult> {
    let attempt = 0;
    let lastError: unknown;

    while (attempt < this.maxAttempts) {
      attempt += 1;
      try {
        return await this.invokeModel(model, config, fingerprint);
      } catch (error) {
        lastError = error;
        const retryable = isRetryableError(error);
        if (!retryable || attempt >= this.maxAttempts) {
          throw error instanceof Error ? error : new Error(String(error));
        }
        const delayMs = this.computeBackoff(attempt);
        this.logger.warn("Gemini request attempt failed", {
          attempt,
          delayMs,
          maxAttempts: this.maxAttempts,
          namespace: config.namespace,
          model,
          retryable,
          error:
            error instanceof Error
              ? error.message
              : typeof error === "string"
                ? error
                : "unknown error",
        });
        await delay(delayMs);
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("Gemini request failed without an error");
  }

  private async invokeModel(
    model: string,
    config: GeminiPromptConfig,
    fingerprint: string,
  ): Promise<GeminiResult> {
    const prompt = this.buildPromptPayload(config);
    const kaopuEnabled = Boolean(this.kaopuClient);
    const googleEnabled = this.googleClient && this.providerMode !== "openai";
    const openAiEnabled = this.openAiClient && this.providerMode !== "google";
    let kaopuError: unknown;
    let googleError: unknown;

    if (kaopuEnabled) {
      try {
        return await this.invokeKaopuModel(
          this.kaopuModel ?? model,
          config,
          fingerprint,
          prompt,
        );
      } catch (error) {
        kaopuError = error;
        // Continue to Gemini/OpenRouter fallbacks
        this.logger.warn("Primary Kaopu provider unavailable, using fallback", {
          namespace: config.namespace,
          model: this.kaopuModel ?? model,
          reason:
            error instanceof Error
              ? error.message
              : typeof error === "string"
                ? error
                : "unknown_error",
        });
      }
    }

    if (googleEnabled) {
      try {
        return await this.invokeGoogleModel(model, config, fingerprint, prompt);
      } catch (error) {
        googleError = error;
        if (!openAiEnabled || !shouldFallbackToOpenAi(error)) {
          throw error;
        }
        this.logger.warn(
          "Primary Gemini provider unavailable, using fallback",
          {
            namespace: config.namespace,
            model,
            reason:
              error instanceof Error
                ? error.message
                : typeof error === "string"
                  ? error
                  : "unknown_error",
          },
        );
      }
    }

    if (openAiEnabled) {
      return await this.invokeOpenAiModel(model, config, fingerprint, prompt);
    }

    if (googleError) {
      throw googleError;
    }
    if (kaopuError) {
      throw kaopuError;
    }

    throw new Error("No Gemini providers are available for this request");
  }

  private resolveRequestedModel(requestedModel?: string): string {
    const trimmed = requestedModel?.trim();
    if (trimmed) {
      return trimmed;
    }
    if (this.kaopuModel) {
      return this.kaopuModel;
    }
    if (
      this.providerMode === "openai" ||
      (!this.googleClient && this.openAiClient)
    ) {
      return this.requireOpenAiModel();
    }
    return this.defaultModel;
  }

  private resolveOpenAiModel(requestedModel?: string): string {
    const candidate = requestedModel?.trim();
    if (candidate && !candidate.toLowerCase().startsWith("gemini")) {
      return candidate;
    }
    const configured = this.openAiModel?.trim();
    if (configured && !configured.toLowerCase().startsWith("gemini")) {
      return configured;
    }
    if (configured) {
      throw new Error(
        "OpenAI model configured for Gemini fallback must be an OpenAI-compatible model identifier (e.g. gpt-4o-mini), not a Gemini model name.",
      );
    }
    throw new Error(
      "OPENAI_MODEL must be configured when using the OpenAI-compatible Gemini provider.",
    );
  }

  private requireOpenAiModel(): string {
    const model = this.resolveOpenAiModel(this.openAiModel);
    if (!model) {
      throw new Error(
        "OPENAI_MODEL must be configured when using the OpenAI-compatible Gemini provider.",
      );
    }
    return model;
  }

  private buildPromptPayload(config: GeminiPromptConfig) {
    // Build enhanced prompt with language instruction
    const language = normalizeQueueLanguage(config.language);
    const languageInstruction = this.buildLanguageInstruction(language);
    const enhancedPrompt = languageInstruction
      ? `${languageInstruction}\n\n${config.prompt}`
      : config.prompt;

    return { language, enhancedPrompt };
  }

  private async invokeGoogleModel(
    model: string,
    config: GeminiPromptConfig,
    fingerprint: string,
    prompt: { enhancedPrompt: string; language: string },
  ): Promise<GeminiResult> {
    const startedAt = Date.now();
    if (!this.googleClient) {
      throw new Error("Google Gemini client is not configured");
    }

    try {
      const response: GenerateContentResponse =
        await this.googleClient.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [{ text: prompt.enhancedPrompt }],
            },
          ],
          ...(config.context && {
            systemInstruction: {
              parts: [{ text: config.context }],
              role: "system",
            },
          }),
          config: {
            temperature: config.temperature ?? 0.35,
            maxOutputTokens: config.maxOutputTokens ?? 768,
          },
        });

      const rawText = (
        response as unknown as {
          text?: string | (() => string);
        }
      ).text;
      let text: string | undefined;

      try {
        text = typeof rawText === "function" ? rawText() : rawText;
      } catch (_e) {
        // text() accessor might throw if the response was blocked
      }

      if (!text) {
        const candidates = response.candidates;
        const firstCandidate = candidates?.[0];
        const finishReason = firstCandidate?.finishReason;
        const safetyRatings = firstCandidate?.safetyRatings;

        // Attempt to recover partial text if truncated by max tokens
        if (finishReason === "MAX_TOKENS" && firstCandidate?.content?.parts) {
          const parts = firstCandidate.content.parts;
          if (Array.isArray(parts)) {
            text = parts
              .map((part: Part) =>
                typeof part.text === "string" ? part.text : "",
              )
              .filter((segment) => segment.length > 0)
              .join("");

            if (text) {
              this.logger.warn("Gemini response truncated (MAX_TOKENS)", {
                model,
                fingerprint,
                textLength: text.length,
              });
            }
          }
        }

        if (!text) {
          this.logger.error("Gemini response missing text", {
            finishReason,
            safetyRatings,
            model,
            fingerprint,
          });

          throw new AiResponseError(
            `Gemini response did not include text output. Finish reason: ${finishReason || "UNKNOWN"}`,
            {
              status: 200,
              retryable: false,
            },
          );
        }
      }

      const elapsedMs = Date.now() - startedAt;
      this.logger.info("Gemini request completed", {
        model,
        durationMs: elapsedMs,
        fingerprint,
        language: prompt.language,
        provider: "google",
      });

      return {
        text,
        cached: false,
        cacheKey: fingerprint,
        model,
        metadata: {
          promptMetadata: config.metadata ?? {},
          durationMs: elapsedMs,
          language: prompt.language,
          provider: "google",
        },
        provider: "google",
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const isRetryable =
        errorMessage.includes("timeout") ||
        errorMessage.includes("network") ||
        errorMessage.includes("503") ||
        errorMessage.includes("429");

      if (errorMessage.includes("timeout")) {
        throw new AiTransportError(
          `Gemini request timed out: ${errorMessage}`,
          {
            retryable: true,
            cause: error,
          },
        );
      }

      throw new AiTransportError(`Gemini request failed: ${errorMessage}`, {
        retryable: isRetryable,
        cause: error,
      });
    }
  }

  private async invokeOpenAiModel(
    model: string,
    config: GeminiPromptConfig,
    fingerprint: string,
    prompt: { enhancedPrompt: string; language: string },
  ): Promise<GeminiResult> {
    const startedAt = Date.now();
    if (!this.openAiClient) {
      throw new Error("OpenAI-compatible Gemini client is not configured");
    }

    try {
      const targetModel = this.resolveOpenAiModel(config.model ?? model);
      const response = await this.openAiClient.chat.completions.create({
        model: targetModel,
        messages: [
          ...(config.context
            ? [{ role: "system" as const, content: config.context }]
            : []),
          {
            role: "user",
            content: prompt.enhancedPrompt,
          },
        ],
        temperature: config.temperature ?? 0.35,
        max_tokens: config.maxOutputTokens ?? 768,
      });

      const text = extractChatCompletionText(response);
      if (!text) {
        throw new AiResponseError(
          "OpenAI-compatible Gemini response did not include text output",
          {
            status: 200,
            retryable: false,
          },
        );
      }

      const elapsedMs = Date.now() - startedAt;
      this.logger.info("OpenAI-compatible Gemini request completed", {
        model: targetModel,
        durationMs: elapsedMs,
        fingerprint,
        language: prompt.language,
        provider: "openai",
      });

      return {
        text,
        cached: false,
        cacheKey: fingerprint,
        model: targetModel,
        metadata: {
          promptMetadata: config.metadata ?? {},
          durationMs: elapsedMs,
          language: prompt.language,
          provider: "openai",
          requestedModel: targetModel,
        },
        provider: "openai",
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new AiTransportError(
        `OpenAI-compatible Gemini request failed: ${errorMessage}`,
        {
          retryable: isRetryableError(error),
          cause: error,
        },
      );
    }
  }

  private async invokeKaopuModel(
    model: string,
    config: GeminiPromptConfig,
    fingerprint: string,
    prompt: { enhancedPrompt: string; language: string },
  ): Promise<GeminiResult> {
    const startedAt = Date.now();
    if (!this.kaopuClient) {
      throw new Error("Kaopu client is not configured");
    }

    const targetModel =
      model || this.kaopuModel || DEFAULT_KAOPU_MEDGEMMA_MODEL;
    const safePrompt = truncateForKaopu(prompt.enhancedPrompt);

    try {
      const response = await this.kaopuClient.chat.completions.create({
        model: targetModel,
        messages: [
          ...(config.context
            ? [{ role: "system" as const, content: config.context }]
            : []),
          {
            role: "user",
            content: safePrompt,
          },
        ],
        temperature: config.temperature ?? 0.35,
        max_tokens: Math.min(config.maxOutputTokens ?? 8000, 8000),
      });

      const text = extractChatCompletionText(response);
      if (!text) {
        throw new AiResponseError(
          "Kaopu response did not include text output",
          {
            status: 200,
            retryable: false,
          },
        );
      }

      const elapsedMs = Date.now() - startedAt;
      this.logger.info("Kaopu request completed", {
        model: targetModel,
        durationMs: elapsedMs,
        fingerprint,
        language: prompt.language,
        provider: "kaopu",
      });

      return {
        text,
        cached: false,
        cacheKey: fingerprint,
        model: targetModel,
        metadata: {
          promptMetadata: config.metadata ?? {},
          durationMs: elapsedMs,
          language: prompt.language,
          provider: "kaopu",
          requestedModel: targetModel,
        },
        provider: "kaopu",
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new AiTransportError(`Kaopu request failed: ${errorMessage}`, {
        retryable: isRetryableError(error),
        cause: error,
      });
    }
  }

  private buildLanguageInstruction(language: string): string {
    const instructions: Record<string, string> = {
      en: "Please respond in English.",
      es: "Por favor responde en español.",
      fr: "Veuillez répondre en français.",
      de: "Bitte antworten Sie auf Deutsch.",
      zh: "请用中文回复。",
      "zh-Hant": "請用中文回覆。",
      ja: "日本語で回答してください。",
      ko: "한국어로 답변해 주세요.",
      id: "Silakan balas dalam bahasa Indonesia.",
      ms: "Sila jawab dalam bahasa Melayu.",
      th: "กรุณาตอบเป็นภาษาไทย",
      vi: "Vui lòng trả lời bằng tiếng Việt.",
      ar: "الرجاء الرد باللغة العربية.",
    };

    return instructions[language] ?? (instructions.en as string);
  }

  private computeBackoff(attempt: number): number {
    const exponential = Math.min(
      this.backoffMaxMs,
      this.backoffBaseMs * 2 ** (attempt - 1),
    );
    const jitter = Math.random() * BACKOFF_JITTER_MS;
    return Math.round(exponential + jitter);
  }
}

function toGeminiResult(
  hit: LlmCacheReadResult,
  model: string,
  cached: boolean,
): GeminiResult {
  const provider =
    (hit.metadata?.provider as GeminiProvider | undefined) ?? "google";
  return {
    text: hit.response,
    cached,
    cacheKey: hit.cacheKey,
    model,
    metadata: hit.metadata ?? {},
    provider,
  };
}

function resolvePositiveInteger(
  value: number | undefined,
  fallback: number,
  min = 1,
): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= min) {
    return Math.floor(value);
  }
  return fallback;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldFallbackToOpenAi(error: unknown): boolean {
  if (error instanceof AiTransportError) {
    return true;
  }
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (
      message.includes("api key") ||
      message.includes("quota") ||
      message.includes("unavailable") ||
      message.includes("timeout")
    ) {
      return true;
    }
  }
  return false;
}

function extractChatCompletionText(
  response: OpenAI.Chat.Completions.ChatCompletion,
): string | null {
  const choice = response.choices?.[0];
  if (!choice) return null;
  const content = choice.message?.content;
  if (typeof content === "string") {
    return content;
  }
  const maybeParts = content as unknown;
  if (Array.isArray(maybeParts)) {
    const text = (maybeParts as Array<{ text?: unknown } | string>)
      .map((part: { text?: unknown } | string) => {
        if (typeof part === "string") {
          return part;
        }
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
    return text.trim() ? text : null;
  }
  return null;
}

function truncateForKaopu(prompt: string): string {
  const MAX_CHARS = 120_000; // Approximate cap for ~32k tokens
  if (prompt.length <= MAX_CHARS) {
    return prompt;
  }
  return `${prompt.slice(0, MAX_CHARS)}\n\n[truncated for length]`;
}
