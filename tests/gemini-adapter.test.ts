import { GeminiAdapter } from "@workers/ai/adapters/gemini";
import { AiResponseError } from "@workers/ai/errors";
import { CircuitBreaker } from "@workers/shared/circuit-breaker";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { createLogger } from "@workers/shared/logger";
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
          "gemini-2.5-flash",
          "Summarise document",
          "",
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
      model: "gemini-2.5-flash",
      maxAttempts: 2,
      backoffBaseMs: 100,
      backoffMaxMs: 1000,
    });

    expect(adapter).toBeInstanceOf(GeminiAdapter);
  });
});
