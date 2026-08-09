import type { CircuitBreaker } from "@workers/shared/circuit-breaker";
import type { EncryptedLlmCache } from "@workers/shared/llm-cache";
import type { WorkerLogger } from "@workers/shared/logger";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import type OpenAI from "openai";
import { describe, expect, it, vi } from "vitest";

import { GeminiAdapter } from "../workers/ai/adapters/gemini";

function createHarness(response: unknown, failure?: Error) {
  const record = vi.fn();
  const metrics: MetricsDispatcher = {
    httpRequest: vi.fn(),
    queueJob: vi.fn(),
    record,
  };

  const loggerShape: Record<string, unknown> = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
  loggerShape.child = vi.fn(() => loggerShape);
  const logger = loggerShape as unknown as WorkerLogger;

  const cache = {
    read: vi.fn().mockResolvedValue(null),
    write: vi.fn().mockResolvedValue(undefined),
  } as unknown as EncryptedLlmCache;

  const breaker = {
    execute: vi.fn(async (operation: () => Promise<unknown>) => operation()),
  } as unknown as CircuitBreaker;

  const create = failure
    ? vi.fn().mockRejectedValue(failure)
    : vi.fn().mockResolvedValue(response);
  const openAiClient = {
    chat: { completions: { create } },
  } as unknown as OpenAI;

  const adapter = new GeminiAdapter({
    env: {
      GENAI_PROVIDER_MODE: "openai",
      OPENAI_API_KEY: "test-key",
      OPENAI_BASE_URL: "https://api.example.test/v1",
      OPENAI_MODEL: "test-model",
    } as unknown as Env,
    logger,
    cache,
    breaker,
    metrics,
    requestId: "request-id",
    traceId: "trace-id",
    openAiClient,
    maxAttempts: 1,
  });

  return { adapter, create, record };
}

const prompt = {
  namespace: "clinical-summary",
  prompt: "private patient prompt",
  context: "private patient context",
};

describe("GeminiAdapter LLM usage accounting", () => {
  it("records the actual OpenAI-compatible response usage once", async () => {
    const { adapter, create, record } = createHarness({
      choices: [{ message: { content: "private provider response" } }],
      usage: { prompt_tokens: 31, completion_tokens: 9, total_tokens: 40 },
    });

    await expect(adapter.generateText(prompt)).resolves.toMatchObject({
      text: "private provider response",
      provider: "openai",
    });

    expect(create).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledWith("llm.usage", {
      dims: {
        provider: "openai",
        feature: "clinical-summary",
        model: "test-model",
        status: "succeeded",
      },
      values: {
        requestTokens: 31,
        responseTokens: 9,
        totalTokens: 40,
        durationMs: expect.any(Number),
        callCount: 1,
      },
      requestId: "request-id",
      traceId: "trace-id",
    });
    expect(JSON.stringify(record.mock.calls)).not.toContain("private patient");
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      "private provider response",
    );
  });

  it("does not double-count a billed response with unusable output", async () => {
    const { adapter, record } = createHarness({
      choices: [{ message: { content: null } }],
      usage: { prompt_tokens: 12, completion_tokens: 0, total_tokens: 12 },
    });

    await expect(adapter.generateText(prompt)).rejects.toThrow(
      "did not include text output",
    );

    expect(record).toHaveBeenCalledOnce();
    expect(record.mock.calls[0]?.[1]).toMatchObject({
      dims: { provider: "openai", status: "succeeded" },
      values: {
        requestTokens: 12,
        responseTokens: 0,
        totalTokens: 12,
        callCount: 1,
      },
    });
  });

  it("records a failed attempt without prompt or error text", async () => {
    const { adapter, create, record } = createHarness(
      undefined,
      new Error("private upstream failure"),
    );

    await expect(adapter.generateText(prompt)).rejects.toThrow(
      "private upstream failure",
    );

    expect(create).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledOnce();
    expect(record.mock.calls[0]?.[1]).toMatchObject({
      dims: {
        provider: "openai",
        feature: "clinical-summary",
        model: "test-model",
        status: "failed",
      },
      values: {
        requestTokens: 0,
        responseTokens: 0,
        totalTokens: 0,
        callCount: 1,
      },
    });
    expect(JSON.stringify(record.mock.calls)).not.toContain("private patient");
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      "private upstream failure",
    );
  });
});
