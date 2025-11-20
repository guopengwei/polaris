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

type FetchLike = (input: RequestInfo, init?: RequestInit) => Promise<Response>;

interface GeminiAdapterOptions {
  readonly env: Env;
  readonly logger: WorkerLogger;
  readonly cache: EncryptedLlmCache;
  readonly breaker: CircuitBreaker;
  readonly fetcher?: FetchLike;
  readonly apiKey?: string;
  readonly timeoutMs?: number;
  readonly model?: string;
  readonly maxAttempts?: number;
  readonly backoffBaseMs?: number;
  readonly backoffMaxMs?: number;
}

export interface GeminiPromptConfig {
  readonly namespace: string;
  readonly prompt: string;
  readonly context?: string;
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

type GeminiResponse = {
  readonly candidates?: Array<{
    readonly content?: {
      readonly parts?: Array<{
        readonly text?: string;
      }>;
    };
  }>;
  readonly promptFeedback?: Record<string, unknown>;
};

const DEFAULT_MODEL = "gemini-3-pro-preview";
const DEFAULT_TIMEOUT_MS = 90_000;
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BACKOFF_BASE_MS = 500;
const DEFAULT_BACKOFF_MAX_MS = 5_000;
const BACKOFF_JITTER_MS = 250;

export class GeminiAdapter {
  private readonly env: Env;
  private readonly logger: WorkerLogger;
  private readonly cache: EncryptedLlmCache;
  private readonly breaker: CircuitBreaker;
  private readonly fetcher: FetchLike;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly defaultModel: string;
  private readonly maxAttempts: number;
  private readonly backoffBaseMs: number;
  private readonly backoffMaxMs: number;

  constructor(options: GeminiAdapterOptions) {
    this.env = options.env;
    this.logger = options.logger.child({ system: "gemini-adapter" });
    this.cache = options.cache;
    this.breaker = options.breaker;
    this.fetcher = options.fetcher ?? fetch;
    this.apiKey = options.apiKey ?? resolveApiKey(options.env);
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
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
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    const body = buildRequestBody(config);
    const url = new URL(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    );
    url.searchParams.set("key", this.apiKey);

    const startedAt = Date.now();
    let response: Response | null = null;
    try {
      response = await this.fetcher(url.toString(), {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new AiTransportError("Gemini request timed out", {
          retryable: true,
          cause: error,
        });
      }
      throw new AiTransportError("Gemini transport failure", {
        retryable: true,
        cause: error,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      const retryable =
        response.status >= 500 ||
        response.status === 408 ||
        response.status === 429;
      const message = await safeReadError(response);
      throw new AiResponseError(
        `Gemini API returned ${response.status}: ${message}`,
        { status: response.status, retryable },
      );
    }

    const payload = (await response.json()) as GeminiResponse;
    const text = extractText(payload);
    if (!text) {
      throw new AiResponseError("Gemini response did not include text output", {
        status: response.status,
        retryable: false,
      });
    }

    const elapsedMs = Date.now() - startedAt;
    this.logger.info("Gemini request completed", {
      model,
      durationMs: elapsedMs,
      fingerprint,
    });

    return {
      text,
      cached: false,
      cacheKey: fingerprint,
      model,
      metadata: {
        promptMetadata: config.metadata ?? {},
        promptFeedback: payload.promptFeedback ?? null,
        durationMs: elapsedMs,
      },
    };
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

function buildRequestBody(config: GeminiPromptConfig) {
  const contents = [{ parts: [{ text: config.prompt }] }];
  const body: {
    contents: Array<{ parts: Array<{ text: string }> }>;
    systemInstruction?: { parts: Array<{ text: string }> };
    generationConfig: {
      temperature: number;
      maxOutputTokens: number;
      responseMimeType: string;
    };
  } = {
    contents,
    generationConfig: {
      temperature: config.temperature ?? 0.35,
      maxOutputTokens: config.maxOutputTokens ?? 768,
      responseMimeType: "text/plain",
    },
  };

  if (config.context) {
    body.systemInstruction = {
      parts: [{ text: config.context }],
    };
  }

  return body;
}

function extractText(response: GeminiResponse): string | null {
  const [candidate] = response.candidates ?? [];
  if (!candidate?.content?.parts) {
    return null;
  }
  for (const part of candidate.content.parts) {
    if (typeof part?.text === "string" && part.text.trim().length > 0) {
      return part.text.trim();
    }
  }
  return null;
}

async function safeReadError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      error?: { message?: unknown };
    };
    if (typeof data?.error?.message === "string") {
      return data.error.message;
    }
    return JSON.stringify(data);
  } catch {
    try {
      return await response.text();
    } catch {
      return "unknown error";
    }
  }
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
