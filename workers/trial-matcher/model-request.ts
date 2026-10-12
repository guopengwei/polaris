import type { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { ThinkingLevel as Levels } from "@google/genai";
import {
  type EncryptedLlmCache,
  hashFingerprint,
} from "@workers/shared/llm-cache";
import type { WorkerLogger } from "@workers/shared/logger";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import { getResponseText } from "~/lib/gemini/response";
import { SEARCH_MODEL, TRIAL_MATCHER_MODEL_TIMEOUT_MS } from "./constants";

export async function generateTrialModelContent(
  dependencies: {
    client: GoogleGenAI;
    cache?: EncryptedLlmCache;
    cacheScope?: string;
    logger: WorkerLogger;
  },
  prompt: string,
  config: {
    maxTokens: number;
    responseMimeType?: string;
    timeoutMs?: number;
    thinkingLevel?: ThinkingLevel;
    validateResponse?: (raw: string) => unknown;
  },
  cacheOptions?: {
    namespace: string;
    fingerprintParts: (string | Record<string, unknown>)[];
    ttlSeconds?: number;
  },
): Promise<string> {
  const { client, cache, cacheScope, logger } = dependencies;
  const fingerprint = cacheOptions
    ? await hashFingerprint([
        SEARCH_MODEL,
        cacheScope ?? "",
        ...cacheOptions.fingerprintParts,
      ])
    : null;

  if (cacheOptions && cache && fingerprint) {
    try {
      const hit = await cache.read(cacheOptions.namespace, fingerprint);
      if (hit?.response) {
        config.validateResponse?.(hit.response);
        logger.debug("LLM cache hit", {
          namespace: cacheOptions.namespace,
          cacheKey: hit.cacheKey,
        });
        return hit.response;
      }
    } catch (error) {
      logger.warn("LLM cache read failed, proceeding without cache", {
        namespace: cacheOptions.namespace,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const requestTimeoutMs = config.timeoutMs ?? TRIAL_MATCHER_MODEL_TIMEOUT_MS;
  const controller = new AbortController();
  const timeout = setTimeout(
    () =>
      controller.abort(
        new DOMException(
          `Trial matcher model request timed out after ${requestTimeoutMs}ms`,
          "TimeoutError",
        ),
      ),
    requestTimeoutMs,
  );
  let requestError: Error | null = null;
  const requestStarted = Date.now();

  try {
    const response = await client.models.generateContent({
      model: SEARCH_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        abortSignal: controller.signal,
        httpOptions: { timeout: requestTimeoutMs },
        maxOutputTokens: config.maxTokens,
        ...(config.responseMimeType
          ? { responseMimeType: config.responseMimeType }
          : {}),
        thinkingConfig: {
          thinkingLevel: config.thinkingLevel ?? Levels.MEDIUM,
        },
      },
    });
    logger.info("trial_provider_timing", {
      durationMs: Date.now() - requestStarted,
      model: SEARCH_MODEL,
      promptTokens: response.usageMetadata?.promptTokenCount,
      outputTokens: response.usageMetadata?.candidatesTokenCount,
      thinkingTokens: response.usageMetadata?.thoughtsTokenCount,
    });
    const raw = getResponseText(response);
    if (raw && raw.trim().length > 0) {
      config.validateResponse?.(raw);
      if (cacheOptions && cache && fingerprint) {
        try {
          await cache.write({
            namespace: cacheOptions.namespace,
            fingerprint,
            response: raw,
            ttlSeconds: cacheOptions.ttlSeconds,
          });
        } catch (error) {
          logger.warn("LLM cache write failed, continuing without cache", {
            namespace: cacheOptions.namespace,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
      return raw;
    }
  } catch (error) {
    logger.warn(
      "analysis_provider_failure",
      providerDiagnostics(error, SEARCH_MODEL, "generate_content"),
    );
    const failure = controller.signal.reason ?? error;
    requestError =
      failure instanceof Error
        ? failure
        : new Error(String(failure), { cause: failure });
  } finally {
    clearTimeout(timeout);
  }

  throw requestError ?? new Error("LLM response was empty");
}
