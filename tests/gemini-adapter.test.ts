import { GeminiAdapter } from "@workers/ai/adapters/gemini";
import { CircuitBreaker } from "@workers/shared/circuit-breaker";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { createLogger } from "@workers/shared/logger";
import type OpenAI from "openai";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createTestContext } from "./utils/test-env";

describe("GeminiAdapter", () => {
  const contexts: Array<Awaited<ReturnType<typeof createTestContext>>> = [];

  afterEach(() => {
    while (contexts.length > 0) {
      const context = contexts.pop();
      context?.dispose();
    }
  });

  it("uses cache for identical requests", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 1,
    });
    const logger = createLogger("test-ai");

    // Mock the GoogleGenAI client to avoid actual API calls
    const adapter = new GeminiAdapter({
      env: context.env,
      cache,
      breaker,
      logger,
      apiKey: "test-key",
      maxAttempts: 1,
    });

    // Manually populate cache to test cache hit
    await cache.write({
      namespace: "pipeline",
      fingerprint: await import("@workers/shared/llm-cache").then((m) =>
        m.hashFingerprint([
          "gemini-3.5-flash",
          "Summarise document",
          "",
          "en",
          { taskId: "task-1" },
        ]),
      ),
      response: "Cached summary",
      metadata: { taskId: "task-1" },
      ttlSeconds: 3600,
    });

    const result = await adapter.generateText({
      namespace: "pipeline",
      prompt: "Summarise document",
      metadata: { taskId: "task-1" },
    });

    expect(result.cached).toBe(true);
    expect(result.text).toBe("Cached summary");
  });

  it("handles adapter construction with default values", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 1,
    });
    const logger = createLogger("test-ai");

    context.env.GEMINI_API_KEY = "test-api-key";

    const adapter = new GeminiAdapter({
      env: context.env,
      cache,
      breaker,
      logger,
    });

    expect(adapter).toBeInstanceOf(GeminiAdapter);
  });

  it("validates adapter configuration options", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 1,
    });
    const logger = createLogger("test-ai");

    const adapter = new GeminiAdapter({
      env: context.env,
      cache,
      breaker,
      logger,
      apiKey: "custom-key",
      model: "gemini-3.5-flash",
      maxAttempts: 2,
      backoffBaseMs: 100,
      backoffMaxMs: 1000,
    });

    expect(adapter).toBeInstanceOf(GeminiAdapter);
  });

  it("falls back to the OpenAI-compatible provider when Google Gemini is unavailable", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 1,
    });
    const logger = createLogger("test-ai");

    const env = {
      ...context.env,
      GEMINI_API_KEY: "",
      GENAI_PROVIDER_MODE: "openai",
      OPENAI_API_KEY: "openai-key",
      OPENAI_BASE_URL: "https://example.com/v1",
      OPENAI_MODEL: "gpt-4o-mini",
    } as unknown as typeof context.env;

    const createResponse = vi.fn().mockResolvedValue({
      choices: [
        {
          message: { role: "assistant", content: "fallback response" },
        },
      ],
      model: "gemini-3.5-flash",
    });

    const adapter = new GeminiAdapter({
      env,
      cache,
      breaker,
      logger,
      openAiClient: {
        chat: {
          completions: {
            create: createResponse,
          },
        },
      } as unknown as OpenAI,
    });

    const result = await adapter.generateText({
      namespace: "pipeline",
      prompt: "Summarize findings",
      metadata: { taskId: "fallback-test" },
    });

    expect(result.text).toBe("fallback response");
    expect(result.provider).toBe("openai");
    expect(createResponse).toHaveBeenCalledTimes(1);
  });

  it("allows Gemini model IDs for the OpenAI-compatible provider", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 1,
    });
    const logger = createLogger("test-ai");

    const env = {
      ...context.env,
      GEMINI_API_KEY: "",
      GENAI_PROVIDER_MODE: "openai",
      OPENAI_API_KEY: "openai-key",
      OPENAI_BASE_URL: "https://example.com/v1",
      OPENAI_MODEL: "gemini-3.5-flash",
    } as unknown as typeof context.env;

    const createResponse = vi.fn().mockResolvedValue({
      choices: [
        {
          message: { role: "assistant", content: "gemini fallback response" },
        },
      ],
      model: "gemini-3.5-flash",
    });

    const adapter = new GeminiAdapter({
      env,
      cache,
      breaker,
      logger,
      openAiClient: {
        chat: {
          completions: {
            create: createResponse,
          },
        },
      } as unknown as OpenAI,
    });

    const result = await adapter.generateText({
      namespace: "pipeline",
      prompt: "Summarize findings",
      metadata: { taskId: "gemini-compatible-fallback-test" },
    });

    expect(result.text).toBe("gemini fallback response");
    expect(result.provider).toBe("openai");
    expect(createResponse).toHaveBeenCalledWith(
      expect.objectContaining({ model: "gemini-3.5-flash" }),
    );
  });
});
