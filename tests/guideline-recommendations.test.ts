import { createGuidelineRecommendations } from "@workers/guideline/prompts";
import { extractGuidelineRecommendations } from "@workers/guideline/recommendations";
import { describe, expect, it, vi } from "vitest";

function createMetricSpy() {
  const record = vi.fn();
  return {
    record,
    metrics: {
      httpRequest: vi.fn(),
      queueJob: vi.fn(),
      record,
    } as never,
  };
}

const GUIDELINES = [
  "Acute Myeloid Leukemia",
  "Breast Cancer",
  "Colon Cancer",
  "Pancreatic Adenocarcinoma",
  "Non-Small Cell Lung Cancer",
] as const;

describe("extractGuidelineRecommendations", () => {
  it("accepts wrapped payloads and canonicalizes guideline identifiers", () => {
    const parsed = {
      recommendations: [
        {
          guidelineId: "pancreatic cancer guideline",
          rationale: "Primary diagnosis is PDAC.",
          confidence: 0.92,
        },
        {
          guidelineId: "NON-SMALL CELL LUNG CANCER - METASTATIC",
          rationale: "Lung primary with distant spread.",
          confidence: 0.71,
        },
      ],
    };

    const result = extractGuidelineRecommendations(parsed, GUIDELINES, 5);
    expect(result).toEqual([
      {
        guidelineId: "Pancreatic Adenocarcinoma",
        rationale: "Primary diagnosis is PDAC.",
        confidence: 0.92,
      },
      {
        guidelineId: "Non-Small Cell Lung Cancer",
        rationale: "Lung primary with distant spread.",
        confidence: 0.71,
      },
    ]);
  });

  it("maps legacy stage-specific guideline names to broad 2026 guideline names", () => {
    const parsed = [
      {
        guidelineId: "Breast Cancer Metastatic Breast Cancer",
        rationale: "Stage IV breast cancer with HER2-low disease.",
        confidence: 0.9,
      },
      {
        guidelineId: "Non-Small Cell Lung Cancer - Early and Locally Advanced",
        rationale: "Stage IIIA NSCLC is being evaluated for chemoradiation.",
        confidence: 0.85,
      },
    ];

    const result = extractGuidelineRecommendations(parsed, GUIDELINES, 5);

    expect(result.map((recommendation) => recommendation.guidelineId)).toEqual([
      "Breast Cancer",
      "Non-Small Cell Lung Cancer",
    ]);
  });

  it("rejects low-confidence, non-numeric, and incomplete recommendations", () => {
    const parsed = [
      {
        guidelineId: "Breast Cancer",
        rationale: "Possible but weak match.",
        confidence: 0.49,
      },
      {
        guidelineId: "Colon Cancer",
        rationale: "Confidence is not a number.",
        confidence: "0.91",
      },
      {
        guidelineId: "Pancreatic Adenocarcinoma",
        rationale: "",
        confidence: 0.95,
      },
    ];

    expect(extractGuidelineRecommendations(parsed, GUIDELINES, 5)).toEqual([]);
  });
});

describe("createGuidelineRecommendations", () => {
  it("returns an empty set without logging raw model output when no match is releasable", async () => {
    const { metrics, record } = createMetricSpy();
    const generateContent = vi.fn().mockResolvedValue({
      candidates: [{ content: { parts: [{ text: "[]" }] } }],
      usageMetadata: {
        promptTokenCount: 9,
        candidatesTokenCount: 1,
        totalTokenCount: 10,
      },
    });
    const logger = {
      warn: vi.fn(),
      error: vi.fn(),
    };

    const result = await createGuidelineRecommendations(
      { models: { generateContent } } as never,
      "The available record does not identify a cancer diagnosis.",
      5,
      logger,
      metrics,
      "en",
    );

    expect(result).toEqual([]);
    expect(record).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledWith(
      "llm.usage",
      expect.objectContaining({
        dims: expect.objectContaining({
          provider: "google",
          feature: "guideline-recommendation",
          status: "succeeded",
        }),
        values: expect.objectContaining({
          requestTokens: 9,
          responseTokens: 1,
          totalTokens: 10,
          callCount: 1,
        }),
      }),
    );
    const usage = record.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(usage).not.toHaveProperty("requestId");
    expect(usage).not.toHaveProperty("traceId");
    expect(usage).not.toHaveProperty("error");
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      "The available record does not identify a cancer diagnosis.",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Guideline recommendation LLM returned no releasable match",
      expect.not.objectContaining({ rawResponse: expect.anything() }),
    );
  });
});
