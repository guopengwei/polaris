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

  it("uses the report date across chunks while preserving each finding's own date evidence", async () => {
    const outOfWindowDate = "2025-08-20";
    const documentText = [
      "Collection Date: 2025-08-15\nHemoglobin: 9.8 g/dL\nPlatelet count: 140 x10^9/L",
      "x".repeat(32_050),
      `Report Date: ${outOfWindowDate}`,
    ].join("\n");

    mockGeminiPayload({ documentDate: outOfWindowDate });
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        documentDate: "2025-08-15",
        labResults: [
          { name: "Hemoglobin", value: 9.8, unit: "g/dL" },
          {
            name: "Platelet count",
            value: 140,
            unit: "x10^9/L",
            date: "2025-08-15",
          },
        ],
      }),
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
      labResults: [
        { observedAt: outOfWindowDate, observedAtSource: "document_date" },
        { observedAt: "2025-08-15", observedAtSource: "entry_date" },
      ],
      dateReview: { omittedLabResultsMissingDate: 0 },
    });
  });
});
