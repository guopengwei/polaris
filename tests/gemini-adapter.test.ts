import type { GoogleGenAI } from "@google/genai";
import { GeminiAdapter } from "@workers/ai/adapters/gemini";
import { CircuitBreaker } from "@workers/shared/circuit-breaker";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import type OpenAI from "openai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KNOWN_LANGUAGES } from "~/lib/i18n/config";
import { hasExpectedSummaryLanguage } from "~/lib/i18n/summary-language";
import { createLogger } from "~/lib/observability/logger";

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

    const generateContent = vi.fn().mockResolvedValue({
      text: "Cached summary",
      candidates: [{ finishReason: "STOP" }],
    });
    const adapter = new GeminiAdapter({
      env: context.env,
      cache,
      breaker,
      logger,
      apiKey: "test-key",
      client: { models: { generateContent } } as unknown as GoogleGenAI,
      maxAttempts: 1,
    });
    await adapter.generateText({
      namespace: "pipeline",
      prompt: "Summarise document",
      metadata: { taskId: "task-1" },
    });
    const result = await adapter.generateText({
      namespace: "pipeline",
      prompt: "Summarise document",
      metadata: { taskId: "task-2" },
    });
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(generateContent).toHaveBeenCalledWith(
      expect.objectContaining({ model: "gemini-helium" }),
    );
    expect(result.cached).toBe(true);
    expect(result.model).toBe("gemini-helium");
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
      model: "gemini-helium",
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
          finish_reason: "stop",
          message: { role: "assistant", content: "fallback response" },
        },
      ],
      model: "gemini-helium",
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
      OPENAI_MODEL: "gemini-helium",
    } as unknown as typeof context.env;

    const createResponse = vi.fn().mockResolvedValue({
      choices: [
        {
          finish_reason: "stop",
          message: { role: "assistant", content: "gemini fallback response" },
        },
      ],
      model: "gemini-helium",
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
      expect.objectContaining({ model: "gemini-helium" }),
    );
  });
  it("uses every product locale and rejects obvious wrong-language output before caching", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const logs = createLogger("test-ai");
    const generateContent = vi.fn().mockResolvedValue({
      text: "The care team reviewed the findings from the medical record.",
      candidates: [{ finishReason: "STOP" }],
    });
    const adapter = new GeminiAdapter({
      env: {
        ...context.env,
        GEMINI_MODEL: "synthetic-configured-model",
      } as unknown as Env,
      cache,
      breaker: new CircuitBreaker({ failureThreshold: 5, successThreshold: 1 }),
      logger: logs,
      apiKey: "test-key",
      client: { models: { generateContent } } as unknown as GoogleGenAI,
      maxAttempts: 1,
    });
    for (const { code, label, nativeName } of KNOWN_LANGUAGES) {
      await adapter.generateText({
        namespace: "capture-languages",
        prompt: "Summarize a synthetic fixture",
        language: code,
      });
      expect(generateContent).toHaveBeenLastCalledWith(
        expect.objectContaining({
          model: "synthetic-configured-model",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: expect.stringContaining(
                    `${label} (${nativeName}), language code ${code}`,
                  ),
                },
              ],
            },
          ],
        }),
      );
    }
    const write = vi.spyOn(cache, "write");
    for (const language of ["lo", "my", "sw"] as const) {
      await expect(
        adapter.generateText({
          namespace: "validate-languages",
          prompt: "Summarize a synthetic fixture",
          language,
          validateText: (text) => hasExpectedSummaryLanguage(text, language),
        }),
      ).rejects.toThrow("expected language policy");
    }
    expect(write).not.toHaveBeenCalled();
  });

  it("isolates provider and output budget and refuses partial OpenAI-compatible output", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const common = {
      cache,
      breaker: new CircuitBreaker({ failureThreshold: 5, successThreshold: 1 }),
      logger: createLogger("test-ai"),
      maxAttempts: 1,
    };
    const generateContent = vi.fn().mockResolvedValue({
      text: "Google complete result.",
      candidates: [{ finishReason: "STOP" }],
    });
    const google = new GeminiAdapter({
      ...common,
      env: context.env,
      model: "same-label",
      apiKey: "test-key",
      client: { models: { generateContent } } as unknown as GoogleGenAI,
    });
    const prompt = {
      namespace: "cache-contract",
      prompt: "Synthetic",
      maxOutputTokens: 1000,
    };
    await google.generateText(prompt);
    await google.generateText({ ...prompt, maxOutputTokens: 500 });
    expect(generateContent).toHaveBeenCalledTimes(2);
    const create = vi.fn().mockResolvedValue({
      choices: [
        {
          finish_reason: "length",
          message: { content: "Nonempty partial text" },
        },
      ],
    });
    const alternate = new GeminiAdapter({
      ...common,
      env: {
        ...context.env,
        GENAI_PROVIDER_MODE: "openai",
        OPENAI_API_KEY: "test-key",
        OPENAI_BASE_URL: "https://example.test/v1",
        OPENAI_MODEL: "same-label",
      } as unknown as Env,
      openAiClient: { chat: { completions: { create } } } as unknown as OpenAI,
    });
    const write = vi.spyOn(cache, "write");
    await expect(alternate.generateText(prompt)).rejects.toThrow(
      "did not complete",
    );
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ model: "same-label" }),
    );
    expect(write).not.toHaveBeenCalled();
  });
});
