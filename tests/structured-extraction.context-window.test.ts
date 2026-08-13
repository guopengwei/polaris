import { afterEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

vi.mock("@google/genai", () => {
  class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
  }

  return {
    GoogleGenAI: MockGoogleGenAI,
    ThinkingLevel: {
      HIGH: "HIGH",
    },
  };
});

import { extractStructuredInsights } from "~/lib/documents/structured-extraction";

function mockGeminiPayload(payload: Record<string, unknown>) {
  generateContentMock.mockResolvedValue({
    text: JSON.stringify(payload),
  });
}

describe("structured extraction - context window evidence", () => {
  afterEach(() => {
    generateContentMock.mockReset();
  });

  it("extracts evidence that appears after the first prompt window", async () => {
    const outOfWindowDate = "2025-08-20";
    const documentText = [
      "Clinical document without a current date.",
      "x".repeat(32_050),
      `Report Date: ${outOfWindowDate}`,
    ].join("\n");

    mockGeminiPayload({
      documentDate: outOfWindowDate,
      clinicalImplications: null,
      entities: {
        diagnoses: [],
        treatments: [],
        medications: [],
      },
      labResults: [],
      timelineEvents: [],
    });

    const result = await extractStructuredInsights({
      apiKey: "test-key",
      documentTitle: "Long OCR report",
      documentText,
    });

    const prompts = generateContentMock.mock.calls.map(
      (call) => call[0]?.contents?.[0]?.parts?.[0]?.text as string,
    );
    expect(prompts[0]).not.toContain(`Report Date: ${outOfWindowDate}`);
    expect(prompts.some((prompt) => prompt.includes(outOfWindowDate))).toBe(
      true,
    );
    expect(result).toMatchObject({
      documentDate: outOfWindowDate,
      documentDateSource: "document_date",
      documentDateConfidence: "high",
    });
  });
});
