import type { GoogleGenAI } from "@google/genai";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import type OpenAI from "openai";
import { describe, expect, it, vi } from "vitest";
import { extractStructuredInsights } from "~/lib/documents/structured-extraction";
import { generateGeminiMarkdown } from "../workers/doc/gemini";
import { recoverMultipageReportMarkdown } from "../workers/doc/recovery-gemini";

const PRIVATE_ERROR = "patient Jane Doe MRN 998877 provider failure";
const PRIVATE_DOCUMENT = "patient Jane Doe has a private clinical finding";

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

function metricSignature(calls: ReturnType<typeof vi.fn>["mock"]["calls"]) {
  return calls.map(([name, options]) => ({
    name,
    provider: options.dims.provider,
    feature: options.dims.feature,
    model: options.dims.model,
    status: options.dims.status,
    requestTokens: options.values.requestTokens,
    responseTokens: options.values.responseTokens,
    totalTokens: options.values.totalTokens,
    callCount: options.values.callCount,
    requestId: options.requestId,
    traceId: options.traceId,
    hasError: Object.hasOwn(options, "error"),
  }));
}

describe("document provider telemetry", () => {
  it("records every Google retry and OpenAI fallback attempt without PHI", async () => {
    vi.useFakeTimers();
    try {
      const { metrics, record } = createMetricSpy();
      const providerError = Object.assign(new Error(PRIVATE_ERROR), {
        status: 503,
      });
      const googleGenerate = vi.fn().mockRejectedValue(providerError);
      const openAiGenerate = vi
        .fn()
        .mockRejectedValueOnce(providerError)
        .mockResolvedValueOnce({
          model: "openai-document-test",
          choices: [
            {
              message: {
                content: "# Report\n\nRecovered clinical content.",
              },
            },
          ],
          usage: {
            prompt_tokens: 21,
            completion_tokens: 9,
            total_tokens: 30,
          },
        });
      const googleClient = {
        models: { generateContent: googleGenerate },
      } as unknown as GoogleGenAI;
      const openAiClient = {
        chat: { completions: { create: openAiGenerate } },
      } as unknown as OpenAI;

      const pending = generateGeminiMarkdown({
        buffer: new Uint8Array([1, 2, 3]).buffer,
        documentTitle: "private title",
        mimeType: "image/png",
        ingestStrategy: "gemini_image",
        logger: {
          info: vi.fn(),
          warn: vi.fn(),
          error: vi.fn(),
        },
        metrics,
        google: { apiKey: "unused", client: googleClient },
        openAi: {
          apiKey: "unused",
          baseUrl: "https://provider.invalid",
          client: openAiClient,
          model: "openai-document-test",
        },
      });
      await vi.runAllTimersAsync();
      await expect(pending).resolves.toMatchObject({
        markdown: "# Report\n\nRecovered clinical content.",
      });

      expect(googleGenerate).toHaveBeenCalledTimes(3);
      expect(openAiGenerate).toHaveBeenCalledTimes(2);
      expect(metricSignature(record.mock.calls)).toEqual([
        {
          name: "llm.usage",
          provider: "google",
          feature: "document.primary-extraction",
          model: "gemini-3.6-flash",
          status: "failed",
          requestTokens: 0,
          responseTokens: 0,
          totalTokens: 0,
          callCount: 1,
          requestId: undefined,
          traceId: undefined,
          hasError: false,
        },
        {
          name: "llm.usage",
          provider: "google",
          feature: "document.primary-extraction",
          model: "gemini-3.6-flash",
          status: "failed",
          requestTokens: 0,
          responseTokens: 0,
          totalTokens: 0,
          callCount: 1,
          requestId: undefined,
          traceId: undefined,
          hasError: false,
        },
        {
          name: "llm.usage",
          provider: "google",
          feature: "document.primary-extraction",
          model: "gemini-3.6-flash",
          status: "failed",
          requestTokens: 0,
          responseTokens: 0,
          totalTokens: 0,
          callCount: 1,
          requestId: undefined,
          traceId: undefined,
          hasError: false,
        },
        {
          name: "llm.usage",
          provider: "openai",
          feature: "document.primary-extraction",
          model: "openai-document-test",
          status: "failed",
          requestTokens: 0,
          responseTokens: 0,
          totalTokens: 0,
          callCount: 1,
          requestId: undefined,
          traceId: undefined,
          hasError: false,
        },
        {
          name: "llm.usage",
          provider: "openai",
          feature: "document.primary-extraction",
          model: "openai-document-test",
          status: "succeeded",
          requestTokens: 21,
          responseTokens: 9,
          totalTokens: 30,
          callCount: 1,
          requestId: undefined,
          traceId: undefined,
          hasError: false,
        },
      ]);
      expect(JSON.stringify(record.mock.calls)).not.toContain(PRIVATE_ERROR);
      expect(JSON.stringify(record.mock.calls)).not.toContain("private title");
    } finally {
      vi.useRealTimers();
    }
  });

  it("records the structured extraction provider call without document text", async () => {
    const { metrics, record } = createMetricSpy();
    const client = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: "{}",
          usageMetadata: {
            promptTokenCount: 12,
            candidatesTokenCount: 3,
            totalTokenCount: 15,
          },
        }),
      },
    } as unknown as GoogleGenAI;

    await extractStructuredInsights({
      apiKey: "unused",
      documentTitle: "private title",
      documentText: PRIVATE_DOCUMENT,
      client,
      metrics,
    });

    expect(metricSignature(record.mock.calls)).toEqual([
      {
        name: "llm.usage",
        provider: "google",
        feature: "document.structured-extraction",
        model: "gemini-3.6-flash",
        status: "succeeded",
        requestTokens: 12,
        responseTokens: 3,
        totalTokens: 15,
        callCount: 1,
        requestId: undefined,
        traceId: undefined,
        hasError: false,
      },
    ]);
    expect(JSON.stringify(record.mock.calls)).not.toContain(PRIVATE_DOCUMENT);
    expect(JSON.stringify(record.mock.calls)).not.toContain("private title");
  });

  it("records the multipage recovery provider call without page content", async () => {
    const { metrics, record } = createMetricSpy();
    const privateRecoveredText = "private recovered patient details";
    const client = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            summary: "Recovered report",
            markdown: privateRecoveredText,
            documentType: "Lab report",
            warnings: [],
          }),
          modelVersion: "gemini-recovery-test",
          usageMetadata: {
            promptTokenCount: 18,
            candidatesTokenCount: 7,
            totalTokenCount: 25,
          },
        }),
      },
    } as unknown as GoogleGenAI;

    const result = await recoverMultipageReportMarkdown({
      apiKey: "unused",
      pages: [
        {
          pageNumber: 1,
          mimeType: "image/png",
          buffer: new Uint8Array([4, 5, 6]).buffer,
        },
      ],
      title: "private recovery title",
      client,
      metrics,
    });

    expect(result.markdown).toBe(privateRecoveredText);
    expect(metricSignature(record.mock.calls)).toEqual([
      {
        name: "llm.usage",
        provider: "google",
        feature: "document.multipage-recovery",
        model: "gemini-3.6-flash",
        status: "succeeded",
        requestTokens: 18,
        responseTokens: 7,
        totalTokens: 25,
        callCount: 1,
        requestId: undefined,
        traceId: undefined,
        hasError: false,
      },
    ]);
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      privateRecoveredText,
    );
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      "private recovery title",
    );
  });
});
