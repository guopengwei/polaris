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

  it("keeps source numbers language-independent and accounts for malformed rows individually", async () => {
    const labResults = [
      { name: "CEA", value: "1.234", unit: "ng/mL" },
      { name: "CEA", value: "1,234", unit: "ng/mL" },
      { name: "CEA", value: "<0,05", unit: "ng/mL" },
      { name: "HER2", value: "Positive (3+)" },
      { name: "KRAS", value: "p.G12D" },
      { name: "ALT", value: 50, unit: ["U/L"] },
      null,
      { name: "ALT", value: 50, unit: "U/L", referenceMax: "1,234" },
      { name: "Hemoglobin", value: "14,2", unit: "g/dL" },
      { name: "ALT", value: 1.234, unit: "U/L" },
    ];
    mockGeminiPayload({ labResults, entities: { diagnoses: ["Example"] } });
    const extract = (language: string) =>
      extractStructuredInsights({
        apiKey: "fixture",
        documentTitle: null,
        documentText: "Report Date: 2025-01-15",
        language,
      });
    const result = await extract("en");
    expect(result).toEqual(await extract("de"));
    expect(result.labResults).toMatchObject([
      { type: "qualitative", value: "<0,05", unit: "ng/mL" },
      { type: "qualitative", value: "Positive (3+)" },
      { type: "qualitative", value: "p.G12D" },
      { type: "numeric", value: 14.2 },
      { type: "numeric", value: 1.234 },
    ]);
    expect(result.labOccurrences?.map((row) => row.raw)).toEqual(labResults);
    expect(result.labOccurrences?.map((row) => row.disposition)).toEqual([
      "unresolved_value",
      "unresolved_value",
      "accepted",
      "accepted",
      "accepted",
      "invalid_row",
      "invalid_row",
      "unresolved_value",
      "accepted",
      "accepted",
    ]);
    expect(result.labOccurrences?.[2]).toMatchObject({
      chunk: 0,
      index: 2,
      observation: { kind: "bound", operator: "<", numericValue: 0.05 },
    });
  });

  it("keeps the renal bound separate from a gene result, with source units and specimen", async () => {
    mockGeminiPayload({
      labResults: [
        {
          name: "eGFR",
          value: ">90",
          unit: "mL/min/1.73m²",
          specimen: "serum",
          sourcePanel: "Renal panel",
        },
        {
          name: "EGFR",
          qualitativeValue: "Positive",
          specimen: "tumor tissue",
          sourcePanel: "Molecular panel",
        },
      ],
    });
    const result = await extractStructuredInsights({
      apiKey: "fixture",
      documentTitle: null,
      documentText: "Report Date: 2025-01-15",
    });
    expect(result.labResults).toMatchObject([
      {
        type: "qualitative",
        name: "eGFR",
        value: ">90",
        unit: "mL/min/1.73m²",
        category: "kidney_electrolytes",
        sourcePanel: "Renal panel · serum",
        relevanceReasons: ["cancer_care_monitoring"],
      },
      {
        type: "qualitative",
        name: "EGFR",
        value: "Positive",
        category: "cancer_biomarker",
        sourcePanel: "Molecular panel · tumor tissue",
      },
    ]);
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
