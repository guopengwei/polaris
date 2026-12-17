import {
  type GenerateContentResponse,
  GoogleGenAI,
  ThinkingLevel,
} from "@google/genai";
import { resolveGenaiConfig } from "@workers/lib/genai/config";
import { resolveTextGenerationContract } from "@workers/lib/genai/text-generation-contract";
import {
  type CircuitBreaker,
  CircuitBreakerOpenError,
} from "@workers/shared/circuit-breaker";
import {
  type EncryptedLlmCache,
  hashFingerprint,
  type LlmCacheReadResult,
} from "@workers/shared/llm-cache";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import OpenAI from "openai";
import { summaryLanguageInstruction } from "~/lib/i18n/summary-language";
import type { Logger } from "~/lib/observability/logger";

import { AiResponseError, AiTransportError, isRetryableError } from "../errors";

interface GeminiAdapterOptions {
  readonly env: Env;
  readonly logger: Logger;
  readonly cache?: EncryptedLlmCache;
  readonly breaker: CircuitBreaker;
  readonly apiKey?: string;
  readonly model?: string;
  readonly maxAttempts?: number;
  readonly backoffBaseMs?: number;
  readonly backoffMaxMs?: number;
  readonly client?: GoogleGenAI;
  readonly openAiClient?: OpenAI;
}

export interface GeminiPromptConfig {
  readonly namespace: string;
  readonly prompt: string;
  readonly context?: string;
  readonly language?: string; // Target language for response (e.g., "en", "es", "fr")
  readonly metadata?: Record<string, unknown>;
  readonly ttlSeconds?: number;
  /** Explicit regeneration replaces a warm entry only after provider success. */
  readonly bypassCacheRead?: boolean;
  readonly validateText?: (text: string) => boolean;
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

type GeminiProvider = "google" | "openai";
type ProviderMode = "google" | "openai";

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BACKOFF_BASE_MS = 500;
const DEFAULT_BACKOFF_MAX_MS = 5_000;
const BACKOFF_JITTER_MS = 250;

export class GeminiAdapter {
  private readonly logger: Logger;
  private readonly cache?: EncryptedLlmCache;
  private readonly breaker: CircuitBreaker;
  private readonly googleClient?: GoogleGenAI;
  private readonly openAiClient?: OpenAI;
  private readonly env: Env;
  private readonly modelOverride?: string;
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
    this.env = options.env;
    this.modelOverride = options.model;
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
    if (!this.googleClient && !this.openAiClient) {
      throw new Error(
        "Neither Google nor OpenAI-compatible Gemini providers are configured",
      );
    }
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
    const contract = resolveTextGenerationContract(this.env, {
      model: config.model?.trim() || this.modelOverride,
      maxOutputTokens: config.maxOutputTokens,
    });
    const { model, provider, maxOutputTokens } = contract;
    if (!model)
      throw new Error("No model configured for the selected AI provider");
    const language = normalizeQueueLanguage(config.language);
    const promptMetadata = semanticPromptMetadata(config.metadata);
    const fingerprint = await hashFingerprint([
      "terminal-text-v1",
      { model, provider, maxOutputTokens },
      config.prompt,
      config.context ?? "",
      language,
      promptMetadata,
    ]);
    let cacheHit: LlmCacheReadResult | null = null;
    try {
      if (!config.bypassCacheRead) {
        cacheHit =
          (await this.cache?.read(config.namespace, fingerprint)) ?? null;
      }
    } catch (error) {
      this.logger.warn("Gemini cache read failed; generating fresh output", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
    if (
      cacheHit &&
      (!config.validateText || config.validateText(cacheHit.response))
    ) {
      this.logger.debug("Gemini cache hit", {
        namespace: config.namespace,
        cacheKey: cacheHit.cacheKey,
        model,
      });
      return toGeminiResult(cacheHit, model, true);
    }

    try {
      const result = await this.breaker.execute(() =>
        this.invokeWithRetry(
          model,
          { ...config, maxOutputTokens },
          fingerprint,
        ),
      );
      if (config.validateText && !config.validateText(result.text)) {
        throw new AiResponseError(
          "Generated output did not meet the expected language policy",
          {
            status: 502,
            retryable: false,
          },
        );
      }
      try {
        await this.cache?.write({
          namespace: config.namespace,
          fingerprint,
          response: result.text,
          metadata: {
            model,
            fingerprint,
            language,
            promptMetadata,
            cachedAt: new Date().toISOString(),
            provider: result.provider,
          },
          ttlSeconds: config.ttlSeconds,
        });
      } catch (error) {
        this.logger.warn("Gemini cache write failed; returning fresh output", {
          error: error instanceof Error ? error.message : String(error),
        });
      }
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
    const googleEnabled = this.googleClient && this.providerMode !== "openai";
    const openAiEnabled = this.openAiClient && this.providerMode !== "google";

    if (googleEnabled) {
      return await this.invokeGoogleModel(model, config, fingerprint, prompt);
    }

    if (openAiEnabled) {
      return await this.invokeOpenAiModel(model, config, fingerprint, prompt);
    }

    throw new Error("No Gemini providers are available for this request");
  }

  private buildPromptPayload(config: GeminiPromptConfig) {
    // Build enhanced prompt with language instruction
    const language = normalizeQueueLanguage(config.language);
    const languageInstruction = summaryLanguageInstruction(language);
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
          config: {
            maxOutputTokens: config.maxOutputTokens ?? 8192,
            // Assistant prompts are not population research briefs. No search tools.
            ...(config.context && {
              systemInstruction: {
                parts: [{ text: config.context }],
                role: "system",
              },
            }),
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });

      const finishReason = response.candidates?.[0]?.finishReason;
      if (finishReason !== "STOP") {
        throw new AiResponseError(
          `Gemini response did not complete. Finish reason: ${finishReason}`,
          { status: 502, retryable: finishReason === "MAX_TOKENS" },
        );
      }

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

      if (!text?.trim()) {
        const safetyRatings = response.candidates?.[0]?.safetyRatings;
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
      if (
        error instanceof AiResponseError ||
        error instanceof AiTransportError
      ) {
        throw error;
      }
      const status =
        typeof error === "object" && error !== null && "status" in error
          ? Number(error.status)
          : undefined;
      const message = error instanceof Error ? error.message : "";
      const retryable =
        status === 408 ||
        status === 429 ||
        (status !== undefined && status >= 500 && status < 600) ||
        /timeout|network/i.test(message);
      throw new AiTransportError("Gemini provider request failed", {
        retryable,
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
      const targetModel = model;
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
        max_tokens: config.maxOutputTokens ?? 65536,
      });

      const choice = response.choices?.[0];
      if (choice?.finish_reason !== "stop" || choice.message?.refusal) {
        throw new AiResponseError(
          "OpenAI-compatible Gemini response did not complete",
          {
            status: 502,
            retryable: false,
          },
        );
      }
      const text = extractChatCompletionText(response);
      if (!text?.trim()) {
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
      if (error instanceof AiResponseError) throw error;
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

  private computeBackoff(attempt: number): number {
    const exponential = Math.min(
      this.backoffMaxMs,
      this.backoffBaseMs * 2 ** (attempt - 1),
    );
    const jitter = Math.random() * BACKOFF_JITTER_MS;
    return Math.round(exponential + jitter);
  }
}

function semanticPromptMetadata(
  metadata: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!metadata) return {};
  const volatile = new Set([
    "taskId",
    "traceId",
    "requestId",
    "queuedAt",
    "attempt",
    "attempts",
  ]);
  return Object.fromEntries(
    Object.entries(metadata).filter(([key]) => !volatile.has(key)),
  );
}

function toGeminiResult(
  hit: LlmCacheReadResult,
  model: string,
  cached: boolean,
): GeminiResult {
  const providerRaw = hit.metadata?.provider;
  const provider: GeminiProvider =
    providerRaw === "openai" || providerRaw === "google"
      ? providerRaw
      : "google";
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
