import { Buffer } from "node:buffer";
import { type GeminiLogger, generateGeminiMarkdown } from "@workers/doc/gemini";
import { afterEach, describe, expect, it, vi } from "vitest";

const uploadMock = vi.fn();
const getMock = vi.fn();
const deleteMock = vi.fn();
const generateContentMock = vi.fn();

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      files: {
        upload: uploadMock,
        get: getMock,
        delete: deleteMock,
      },
      models: {
        generateContent: generateContentMock,
      },
    })),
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
      modelVersion: "gemini-3-pro-preview",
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
      apiKey: "test-key",
      buffer,
      documentTitle: "Therapy Report",
      mimeType: "application/pdf",
      ingestStrategy: "gemini_pdf",
      logger,
    });

    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(deleteMock).toHaveBeenCalledWith({ name: "files/doc.pdf" });

    const generateArgs = generateContentMock.mock.calls[0]?.[0];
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
    expect(result.model).toBe("gemini-3-pro-preview");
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
      apiKey: "test-key",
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

    expect(result.summary).toContain("Clear margins observed.");
    expect(result.markdown).toContain("Image shows no recurrence.");
  });
});
