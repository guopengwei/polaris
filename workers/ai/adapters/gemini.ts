import {
  type GenerateContentResponse,
  GoogleGenAI,
  type Part,
} from "@google/genai";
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
}

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BACKOFF_BASE_MS = 500;
const DEFAULT_BACKOFF_MAX_MS = 5_000;
const BACKOFF_JITTER_MS = 250;

export class GeminiAdapter {
  private readonly logger: WorkerLogger;
  private readonly cache: EncryptedLlmCache;
  private readonly breaker: CircuitBreaker;
  private readonly client: GoogleGenAI;
  private readonly defaultModel: string;
  private readonly maxAttempts: number;
  private readonly backoffBaseMs: number;
  private readonly backoffMaxMs: number;

  constructor(options: GeminiAdapterOptions) {
    this.logger = options.logger.child({ system: "gemini-adapter" });
    this.cache = options.cache;
    this.breaker = options.breaker;
    const apiKey = options.apiKey ?? resolveApiKey(options.env);
    this.client = options.client ?? new GoogleGenAI({ apiKey });
    this.defaultModel = options.model ?? DEFAULT_MODEL;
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
    const model = config.model ?? this.defaultModel;
    const fingerprint = await hashFingerprint([
      model,
      config.prompt,
      config.context ?? "",
      config.language ?? "en",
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
          language: config.language ?? "en",
          promptMetadata: config.metadata ?? {},
          cachedAt: new Date().toISOString(),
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
    const startedAt = Date.now();

    // Build enhanced prompt with language instruction
    const language = config.language ?? "en";
    const languageInstruction = this.buildLanguageInstruction(language);
    const enhancedPrompt = languageInstruction
      ? `${languageInstruction}\n\n${config.prompt}`
      : config.prompt;

    try {
      const response: GenerateContentResponse =
        await this.client.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [{ text: enhancedPrompt }],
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
        language,
      });

      return {
        text,
        cached: false,
        cacheKey: fingerprint,
        model,
        metadata: {
          promptMetadata: config.metadata ?? {},
          durationMs: elapsedMs,
          language,
        },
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

function resolveApiKey(env: Env): string {
  const record = env as unknown as Record<string, unknown>;
  const value = record.GEMINI_API_KEY;
  if (typeof value !== "string" || value.length === 0) {
    throw new Error("GEMINI_API_KEY must be configured for GeminiAdapter");
  }
  return value;
}

function toGeminiResult(
  hit: LlmCacheReadResult,
  model: string,
  cached: boolean,
): GeminiResult {
  return {
    text: hit.response,
    cached,
    cacheKey: hit.cacheKey,
    model,
    metadata: hit.metadata ?? {},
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
