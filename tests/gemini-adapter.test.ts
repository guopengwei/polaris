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

  it("uses cache after initial request", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 1,
    });
    const logger = createLogger("test-ai");

    const payload = {
      candidates: [
        {
          content: {
            parts: [{ text: "Generated summary" }],
          },
        },
      ],
    };

    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const adapter = new GeminiAdapter({
      env: context.env,
      cache,
      breaker,
      logger,
      fetcher: fetchSpy,
      maxAttempts: 1,
    });

    const first = await adapter.generateText({
      namespace: "pipeline",
      prompt: "Summarise document",
      metadata: { taskId: "task-1" },
    });

    expect(first.cached).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const second = await adapter.generateText({
      namespace: "pipeline",
      prompt: "Summarise document",
      metadata: { taskId: "task-1" },
    });

    expect(second.cached).toBe(true);
    expect(second.text).toBe("Generated summary");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("raises structured errors for HTTP failures", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 1,
    });
    const logger = createLogger("test-ai");

    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "rate limited" } }), {
        status: 429,
        headers: { "content-type": "application/json" },
      }),
    );

    const adapter = new GeminiAdapter({
      env: context.env,
      cache,
      breaker,
      logger,
      fetcher: fetchSpy,
      maxAttempts: 1,
    });

    await expect(
      adapter.generateText({ namespace: "errors", prompt: "fail me" }),
    ).rejects.toBeInstanceOf(AiResponseError);
  });

  it("retries transient transport errors before failing the task", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 1,
    });
    const logger = createLogger("test-ai");

    const payload = {
      candidates: [
        {
          content: {
            parts: [{ text: "Recovered summary" }],
          },
        },
      ],
    };

    const fetchSpy = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    const adapter = new GeminiAdapter({
      env: context.env,
      cache,
      breaker,
      logger,
      fetcher: fetchSpy,
      maxAttempts: 2,
      backoffBaseMs: 1,
      backoffMaxMs: 1,
    });

    const result = await adapter.generateText({
      namespace: "retry",
      prompt: "Summarise with retries",
      metadata: { attempt: 1 },
    });

    expect(result.cached).toBe(false);
    expect(result.text).toBe("Recovered summary");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
