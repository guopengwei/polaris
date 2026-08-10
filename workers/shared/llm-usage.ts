import type { GoogleGenAI } from "@google/genai";

import type { MetricsDispatcher } from "./metrics";

export type LlmTokenUsage = {
  requestTokens: number;
  responseTokens: number;
  totalTokens: number;
};

type UsageRecord = Record<string, unknown>;

function asRecord(value: unknown): UsageRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UsageRecord)
    : null;
}

function finiteTokenCount(record: UsageRecord, keys: readonly string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return Math.max(0, Math.trunc(value));
    }
    if (typeof value === "string") {
      const parsed = Number.parseInt(value, 10);
      if (Number.isFinite(parsed)) return Math.max(0, parsed);
    }
  }
  return 0;
}

export function extractLlmTokenUsage(response: unknown): LlmTokenUsage {
  const responseRecord = asRecord(response) ?? {};
  const candidates = [
    asRecord(responseRecord.usageMetadata),
    asRecord(responseRecord.usage),
    asRecord(responseRecord.totalUsage),
    responseRecord,
  ].filter((value): value is UsageRecord => value !== null);

  for (const usage of candidates) {
    const requestTokens = finiteTokenCount(usage, [
      "promptTokenCount",
      "prompt_tokens",
      "promptTokens",
      "inputTokens",
      "input_tokens",
      "requestTokens",
    ]);
    const responseTokens = finiteTokenCount(usage, [
      "candidatesTokenCount",
      "completion_tokens",
      "completionTokens",
      "outputTokens",
      "output_tokens",
      "responseTokens",
    ]);
    const reportedTotal = finiteTokenCount(usage, [
      "totalTokenCount",
      "total_tokens",
      "totalTokens",
    ]);
    if (requestTokens > 0 || responseTokens > 0 || reportedTotal > 0) {
      return {
        requestTokens,
        responseTokens,
        totalTokens: Math.max(reportedTotal, requestTokens + responseTokens),
      };
    }
  }
  return { requestTokens: 0, responseTokens: 0, totalTokens: 0 };
}

export function recordLlmUsage(
  metrics: MetricsDispatcher,
  input: {
    provider: "google" | "openai";
    feature: string;
    model: string;
    status: "succeeded" | "failed";
    response?: unknown;
    durationMs: number;
    requestId?: string | null;
    traceId?: string | null;
  },
): void {
  const usage = extractLlmTokenUsage(input.response);
  metrics.record("llm.usage", {
    dims: {
      provider: input.provider,
      feature: input.feature,
      model: input.model,
      status: input.status,
    },
    values: {
      requestTokens: usage.requestTokens,
      responseTokens: usage.responseTokens,
      totalTokens: usage.totalTokens,
      durationMs: Math.max(0, input.durationMs),
      callCount: 1,
    },
    ...(input.requestId ? { requestId: input.requestId } : {}),
    ...(input.traceId ? { traceId: input.traceId } : {}),
  });
}

/**
 * Wrap a Google client once so each billed generateContent attempt emits the
 * same fixed, PHI-free usage contract. Prompts, responses, and error text are
 * never written to metrics.
 */
export function instrumentGoogleGenAi(
  client: GoogleGenAI,
  options: {
    metrics: MetricsDispatcher;
    feature: string;
    requestId?: string | null;
    traceId?: string | null;
  },
): GoogleGenAI {
  const models = client.models;
  const instrumentedModels = new Proxy(models as object, {
    get(target, property) {
      const value = Reflect.get(target, property, target);
      if (property !== "generateContent" || typeof value !== "function") {
        return typeof value === "function" ? value.bind(target) : value;
      }
      return async (...args: unknown[]) => {
        const request = asRecord(args[0]);
        const model =
          typeof request?.model === "string" ? request.model : "unknown";
        const startedAt = Date.now();
        try {
          const response = await Reflect.apply(value, target, args);
          recordLlmUsage(options.metrics, {
            provider: "google",
            feature: options.feature,
            model,
            status: "succeeded",
            response,
            durationMs: Date.now() - startedAt,
            requestId: options.requestId,
            traceId: options.traceId,
          });
          return response;
        } catch (error) {
          recordLlmUsage(options.metrics, {
            provider: "google",
            feature: options.feature,
            model,
            status: "failed",
            durationMs: Date.now() - startedAt,
            requestId: options.requestId,
            traceId: options.traceId,
          });
          throw error;
        }
      };
    },
  });

  return new Proxy(client as object, {
    get(target, property) {
      if (property === "models") return instrumentedModels;
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as GoogleGenAI;
}
