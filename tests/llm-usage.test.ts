import type { GoogleGenAI } from "@google/genai";
import {
  extractLlmTokenUsage,
  instrumentGoogleGenAi,
  recordLlmUsage,
} from "@workers/shared/llm-usage";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import { describe, expect, it, vi } from "vitest";

function createMetricSpy(): {
  metrics: MetricsDispatcher;
  record: ReturnType<typeof vi.fn>;
} {
  const record = vi.fn();
  return {
    record,
    metrics: {
      httpRequest: vi.fn(),
      queueJob: vi.fn(),
      record,
    },
  };
}

describe("canonical LLM usage instrumentation", () => {
  it("normalizes Google, OpenAI, and AI SDK token metadata", () => {
    expect(
      extractLlmTokenUsage({
        usageMetadata: {
          promptTokenCount: 11,
          candidatesTokenCount: 7,
          totalTokenCount: 20,
        },
      }),
    ).toEqual({ requestTokens: 11, responseTokens: 7, totalTokens: 20 });

    expect(
      extractLlmTokenUsage({
        usage: {
          prompt_tokens: 5,
          completion_tokens: 3,
          total_tokens: 8,
        },
      }),
    ).toEqual({ requestTokens: 5, responseTokens: 3, totalTokens: 8 });

    expect(
      extractLlmTokenUsage({
        totalUsage: { inputTokens: 9, outputTokens: 4, totalTokens: 13 },
      }),
    ).toEqual({ requestTokens: 9, responseTokens: 4, totalTokens: 13 });

    expect(
      extractLlmTokenUsage({
        usage: { promptTokens: 6, completionTokens: 4 },
      }),
    ).toEqual({ requestTokens: 6, responseTokens: 4, totalTokens: 10 });
  });

  it("emits a fixed PHI-free contract with queryable provider and model", () => {
    const writeDataPoint = vi.fn();
    const metrics = createMetricsDispatcher({
      dataset: { writeDataPoint } as unknown as AnalyticsEngineDataset,
      scope: "ai",
    });

    recordLlmUsage(metrics, {
      provider: "openai",
      feature: "clinical-summary",
      model: "gpt-5-mini",
      status: "succeeded",
      response: {
        usage: { prompt_tokens: 17, completion_tokens: 6, total_tokens: 23 },
        choices: [{ message: { content: "private clinical response" } }],
      },
      durationMs: 42,
      requestId: "request-1",
      traceId: "trace-1",
    });

    expect(writeDataPoint).toHaveBeenCalledOnce();
    const point = writeDataPoint.mock.calls[0]?.[0] as {
      indexes: string[];
      blobs: string[];
      doubles: number[];
    };
    expect(point.indexes).toEqual(["ai:llm.usage"]);
    expect(point.blobs[5]).toBe("succeeded");
    expect(point.blobs[6]).toBe("openai");
    expect(point.blobs[7]).toBe("gpt-5-mini");
    expect(point.doubles).toEqual([17, 6, 23, 42, 1]);
    expect(JSON.stringify(point)).not.toContain("private clinical response");
  });

  it("records one success for a billed Google response", async () => {
    const { metrics, record } = createMetricSpy();
    const generateContent = vi.fn().mockResolvedValue({
      text: "private output",
      usageMetadata: {
        promptTokenCount: 13,
        candidatesTokenCount: 2,
        totalTokenCount: 15,
      },
    });
    const client = {
      models: { generateContent },
    } as unknown as GoogleGenAI;
    const instrumented = instrumentGoogleGenAi(client, {
      metrics,
      feature: "second-opinion",
      requestId: "request-2",
      traceId: "trace-2",
    });

    const response = await instrumented.models.generateContent({
      model: "gemini-test",
      contents: "private prompt",
    });

    expect(response).toMatchObject({ text: "private output" });
    expect(record).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledWith("llm.usage", {
      dims: {
        provider: "google",
        feature: "second-opinion",
        model: "gemini-test",
        status: "succeeded",
      },
      values: {
        requestTokens: 13,
        responseTokens: 2,
        totalTokens: 15,
        durationMs: expect.any(Number),
        callCount: 1,
      },
      requestId: "request-2",
      traceId: "trace-2",
    });
    expect(JSON.stringify(record.mock.calls)).not.toContain("private prompt");
    expect(JSON.stringify(record.mock.calls)).not.toContain("private output");
  });

  it("records one failed provider attempt without error text", async () => {
    const { metrics, record } = createMetricSpy();
    const generateContent = vi
      .fn()
      .mockRejectedValue(new Error("patient-sensitive provider failure"));
    const client = {
      models: { generateContent },
    } as unknown as GoogleGenAI;
    const instrumented = instrumentGoogleGenAi(client, {
      metrics,
      feature: "trial-matching",
    });

    await expect(
      instrumented.models.generateContent({
        model: "gemini-test",
        contents: "private prompt",
      }),
    ).rejects.toThrow("patient-sensitive provider failure");

    expect(record).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledWith("llm.usage", {
      dims: {
        provider: "google",
        feature: "trial-matching",
        model: "gemini-test",
        status: "failed",
      },
      values: {
        requestTokens: 0,
        responseTokens: 0,
        totalTokens: 0,
        durationMs: expect.any(Number),
        callCount: 1,
      },
      requestId: undefined,
      traceId: undefined,
    });
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      "patient-sensitive provider failure",
    );
    expect(JSON.stringify(record.mock.calls)).not.toContain("private prompt");
  });
});
