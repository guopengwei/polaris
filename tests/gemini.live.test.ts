import { GeminiAdapter } from "@workers/ai/adapters/gemini";
import { CircuitBreaker } from "@workers/shared/circuit-breaker";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { createLogger } from "@workers/shared/logger";
import { afterAll, describe, expect, it } from "vitest";

import { createTestContext } from "./utils/test-env";

const shouldRunLiveTest =
  process.env.GEMINI_LIVE_TEST === "1" &&
  typeof process.env.GEMINI_API_KEY === "string";

const liveDescribe = shouldRunLiveTest ? describe : describe.skip;

liveDescribe("Gemini adapter live integration", () => {
  let dispose: (() => void) | undefined;

  afterAll(() => {
    dispose?.();
  });

  it("calls Gemini API and receives a response", async () => {
    const context = await createTestContext();
    dispose = context.dispose;
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY must be provided for live tests.");
    }
    context.env.GEMINI_API_KEY = apiKey;

    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      name: "gemini-live",
      failureThreshold: 2,
      successThreshold: 1,
      cooldownMs: 5_000,
    });
    const logger = createLogger("gemini-live");

    const adapter = new GeminiAdapter({
      env: context.env,
      cache,
      breaker,
      logger,
      timeoutMs: 120_000,
    });

    const result = await adapter.generateText({
      namespace: "live-smoke",
      prompt:
        "Respond with one concise sentence confirming connectivity for the Polaris Gemini adapter smoke test.",
      metadata: { scenario: "live-smoke" },
      ttlSeconds: 300,
    });

    expect(result.text).toBeTypeOf("string");
    expect(result.text.length).toBeGreaterThan(0);
    expect(result.cached).toBe(false);
  }, 150_000);
});
