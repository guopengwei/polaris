import { Buffer } from "node:buffer";
import {
  GeminiExtractionError,
  type GeminiLogger,
  generateGeminiMarkdown,
} from "@workers/doc/gemini";
import type OpenAI from "openai";
import { afterEach, describe, expect, it, vi } from "vitest";

const uploadMock = vi.fn();
const getMock = vi.fn();
const deleteMock = vi.fn();
const generateContentMock = vi.fn();

vi.mock("@google/genai", () => {
  class MockGoogleGenAI {
    files = {
      upload: uploadMock,
      get: getMock,
      delete: deleteMock,
    };
    models = {
      generateContent: generateContentMock,
    };
  }

  return {
    GoogleGenAI: MockGoogleGenAI,
    ThinkingLevel: {
      LOW: "LOW",
      HIGH: "HIGH",
    },
  };
});

function createLogger(): GeminiLogger {
  return {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
}

function mockGeminiResponse(markdown: string) {
  return {
    text: () => markdown,
    response: {
      modelVersion: "gemini-3.8-flash",
      candidates: [
        {
          content: {
            parts: [{ text: markdown }],
          },
        },
      ],
    },
  };
}

describe("generateGeminiMarkdown helper", () => {
  afterEach(() => {
    uploadMock.mockReset();
    getMock.mockReset();
    deleteMock.mockReset();
    generateContentMock.mockReset();
  });

  it("uploads PDFs, calls Gemini, and returns markdown without the quick take line", async () => {
    const logger = createLogger();
    const buffer = new TextEncoder().encode("pdf payload").buffer;

    uploadMock.mockResolvedValue({
      name: "files/doc.pdf",
      uri: "files/doc.pdf",
      state: "ACTIVE",
    });
    generateContentMock.mockResolvedValue(
      mockGeminiResponse(
        "Assistant Quick Take: Therapy stable.\n\n## Findings\nNo progression detected.",
      ),
    );

    const result = await generateGeminiMarkdown({
      google: { apiKey: "test-key" },
      buffer,
      documentTitle: "Therapy Report",
      mimeType: "application/pdf",
      ingestStrategy: "gemini_pdf",
      logger,
    });

    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(deleteMock).toHaveBeenCalledWith({
      name: "files/doc.pdf",
      config: { httpOptions: { timeout: 5000 } },
    });

    const generateArgs = generateContentMock.mock.calls[0]?.[0];
    expect(generateArgs?.model).toBe("gemini-3.8-flash");
    expect(generateArgs?.contents?.[0]?.parts?.[1]).toMatchObject({
      fileData: {
        mimeType: "application/pdf",
        fileUri: "files/doc.pdf",
      },
    });
    expect(generateArgs?.config?.responseMimeType).toBe("text/plain");

    expect(result.summary).toBe("Therapy stable.");
    expect(result.markdown).toContain("## Findings");
    expect(result.markdown).not.toContain("Assistant Quick Take");
    expect(result.model).toBe("gemini-3.8-flash");
  });

  it("adds language instructions to the prompt when requested", async () => {
    const logger = createLogger();
    const buffer = new TextEncoder().encode("pdf payload").buffer;

    uploadMock.mockResolvedValue({
      name: "files/doc.pdf",
      uri: "files/doc.pdf",
      state: "ACTIVE",
    });
    generateContentMock.mockResolvedValue(
      mockGeminiResponse(
        "Assistant Quick Take: Therapy stable.\n\n## Findings\nNo progression detected.",
      ),
    );

    await generateGeminiMarkdown({
      google: { apiKey: "test-key" },
      buffer,
      documentTitle: "Therapy Report",
      mimeType: "application/pdf",
      ingestStrategy: "gemini_pdf",
      language: "zh",
      logger,
    });

    const generateArgs = generateContentMock.mock.calls[0]?.[0];
    const promptText = String(generateArgs?.contents?.[0]?.parts?.[0]?.text);
    expect(promptText).toContain("Chinese (Simplified)");
    expect(promptText).toContain("POLARIS_SUMMARY:");
    expect(promptText).toContain("including diagnoses, staging, treatments");
    expect(promptText).not.toContain("do not translate that label");
  });

  it("inlines image data without uploading and preserves base64 payloads", async () => {
    const logger = createLogger();
    const buffer = new TextEncoder().encode("image-bytes").buffer;
    const expectedBase64 = Buffer.from(buffer).toString("base64");

    generateContentMock.mockResolvedValue(
      mockGeminiResponse(
        "## Assistant Quick Take\nClear margins observed.\n\n### Details\nImage shows no recurrence.",
      ),
    );

    const result = await generateGeminiMarkdown({
      google: { apiKey: "test-key" },
      buffer,
      documentTitle: "Surgical Photo",
      mimeType: "image/png",
      ingestStrategy: "gemini_image",
      logger,
    });

    expect(uploadMock).not.toHaveBeenCalled();
    expect(deleteMock).not.toHaveBeenCalled();
    expect(generateContentMock).toHaveBeenCalledTimes(1);

    const inlineParts =
      generateContentMock.mock.calls[0]?.[0]?.contents?.[0]?.parts ?? [];
    expect(inlineParts[1]).toMatchObject({
      inlineData: {
        mimeType: "image/png",
        data: expectedBase64,
      },
    });

    expect(result.summary).toBe("Clear margins observed.");
    expect(result.markdown).toContain("Image shows no recurrence.");
    expect(result.markdown).not.toContain("Clear margins observed.");
    expect(result.markdown).not.toContain("Assistant Quick Take");
  });

  it("extracts quick take when the label is bolded", async () => {
    const logger = createLogger();
    const buffer = new TextEncoder().encode("image-bytes").buffer;

    generateContentMock.mockResolvedValue(
      mockGeminiResponse(
        "**Assistant Quick Take:** Clear margins observed.\n\n### Details\nImage shows no recurrence.",
      ),
    );

    const result = await generateGeminiMarkdown({
      google: { apiKey: "test-key" },
      buffer,
      documentTitle: "Surgical Photo",
      mimeType: "image/png",
      ingestStrategy: "gemini_image",
      logger,
    });

    expect(result.summary).toBe("Clear margins observed.");
    expect(result.markdown).toContain("Image shows no recurrence.");
    expect(result.markdown).not.toContain("Clear margins observed.");
    expect(result.markdown).not.toContain("Assistant Quick Take");
  });

  it("falls back to OpenAI-compatible provider when Google extraction fails", async () => {
    const logger = createLogger();
    const buffer = new TextEncoder().encode("image-bytes").buffer;

    uploadMock.mockResolvedValue({
      name: "files/doc.pdf",
      uri: "files/doc.pdf",
      state: "ACTIVE",
    });
    generateContentMock.mockRejectedValue(
      new GeminiExtractionError("google unavailable", { status: 503 }),
    );

    const createResponse = vi.fn().mockResolvedValue({
      choices: [
        {
          message: {
            role: "assistant",
            content:
              "Assistant Quick Take: Fallback.\n\n## Notes\nProcessed via OpenAI.",
          },
        },
      ],
      model: "gemini-4-hydrogen",
    });

    const result = await generateGeminiMarkdown({
      buffer,
      documentTitle: "Fallback",
      mimeType: "image/png",
      ingestStrategy: "gemini_image",
      logger,
      google: { apiKey: "test-key" },
      openAi: {
        apiKey: "openai-key",
        baseUrl: "https://example.com/v1",
        model: "gpt-4o-mini",
        client: {
          chat: {
            completions: {
              create: createResponse,
            },
          },
        } as unknown as OpenAI,
      },
    });

    expect(result.summary).toContain("Fallback.");
    expect(result.markdown).toContain("Processed via OpenAI.");
    expect(createResponse).toHaveBeenCalledTimes(1);
  });

  it("uses Gemini model IDs with the OpenAI-compatible extraction provider", async () => {
    const logger = createLogger();
    const buffer = new TextEncoder().encode("image-bytes").buffer;

    generateContentMock.mockRejectedValue(
      new GeminiExtractionError("google unavailable", { status: 503 }),
    );

    const createResponse = vi.fn().mockResolvedValue({
      choices: [
        {
          message: {
            role: "assistant",
            content:
              "Assistant Quick Take: Gemini fallback.\n\n## Notes\nProcessed via compatible Gemini.",
          },
        },
      ],
      model: "gemini-4-hydrogen",
    });

    const result = await generateGeminiMarkdown({
      buffer,
      documentTitle: "Fallback",
      mimeType: "image/png",
      ingestStrategy: "gemini_image",
      logger,
      google: { apiKey: "test-key" },
      openAi: {
        apiKey: "openai-key",
        baseUrl: "https://example.com/v1",
        model: "gemini-4-hydrogen",
        client: {
          chat: {
            completions: {
              create: createResponse,
            },
          },
        } as unknown as OpenAI,
      },
    });

    expect(result.summary).toContain("Gemini fallback.");
    expect(result.markdown).toContain("Processed via compatible Gemini.");
    expect(createResponse.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ model: "gemini-4-hydrogen" }),
    );
  });

  it("preserves only PHI-safe Google provider diagnostics", async () => {
    const logger = createLogger();
    const buffer = new TextEncoder().encode("image-bytes").buffer;
    const providerMessage = JSON.stringify({
      error: {
        code: 403,
        status: "PERMISSION_DENIED",
        message:
          "API key AIza-secret rejected for patient@example.com and patient Jane Doe",
      },
    });
    const providerError = Object.assign(new Error(providerMessage), {
      name: "ApiError",
      status: 403,
    });

    generateContentMock.mockRejectedValueOnce(providerError);

    const rejection = await generateGeminiMarkdown({
      google: { apiKey: "test-key" },
      providerMode: "google",
      buffer,
      documentTitle: "Sensitive patient report",
      mimeType: "image/png",
      ingestStrategy: "gemini_image",
      logger,
    }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GeminiExtractionError);
    if (!(rejection instanceof GeminiExtractionError)) {
      throw new Error("Expected GeminiExtractionError");
    }
    expect(rejection).toMatchObject({
      message:
        "Gemini content generation failed (status 403; reason PERMISSION_DENIED)",
      status: 403,
      providerDiagnostics: {
        provider: "google",
        operation: "generate_content",
        status: 403,
        reason: "PERMISSION_DENIED",
      },
    });
    expect(rejection.message).not.toContain("AIza-secret");
    expect(rejection.message).not.toContain("patient@example.com");
    expect(rejection.message).not.toContain("Jane Doe");
    expect(logger.warn).toHaveBeenCalledWith(
      "Gemini generateContent failed",
      expect.objectContaining({
        attempt: 1,
        retryable: false,
        provider: "google",
        providerOperation: "generate_content",
        providerStatus: 403,
        providerReason: "PERMISSION_DENIED",
      }),
    );
    expect(logger.warn).not.toHaveBeenCalledWith(
      "Gemini generateContent failed",
      expect.objectContaining({ error: expect.anything() }),
    );
  });

  it("preserves safe response diagnostics when Gemini returns no text", async () => {
    const logger = createLogger();
    const buffer = new TextEncoder().encode("image-bytes").buffer;

    generateContentMock.mockResolvedValueOnce({
      candidates: [],
      promptFeedback: {
        blockReason: "PROHIBITED_CONTENT",
        blockReasonMessage: "Sensitive provider detail must not be persisted",
      },
      usageMetadata: {
        promptTokenCount: 1842,
        candidatesTokenCount: 0,
        thoughtsTokenCount: 0,
        totalTokenCount: 1842,
      },
    });

    const rejection = await generateGeminiMarkdown({
      google: { apiKey: "test-key" },
      providerMode: "google",
      buffer,
      documentTitle: "Sensitive patient report",
      mimeType: "image/png",
      ingestStrategy: "gemini_image",
      logger,
    }).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(GeminiExtractionError);
    if (!(rejection instanceof GeminiExtractionError)) {
      throw new Error("Expected GeminiExtractionError");
    }
    expect(rejection).toMatchObject({
      message:
        "Gemini returned an empty response for document extraction (candidates 0; block reason PROHIBITED_CONTENT)",
      code: "empty_model_response",
      providerDiagnostics: {
        provider: "google",
        operation: "generate_content",
        reason: "PROHIBITED_CONTENT",
        blockReason: "PROHIBITED_CONTENT",
        candidateCount: 0,
        partCount: 0,
        textPartCount: 0,
        promptTokenCount: 1842,
        candidatesTokenCount: 0,
        thoughtsTokenCount: 0,
        totalTokenCount: 1842,
      },
    });
    expect(rejection.message).not.toContain("Sensitive provider detail");
  });
});
