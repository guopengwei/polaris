import {
  buildGuidelineRecommendationFallback,
  extractGuidelineRecommendations,
  mergeGuidelineRecommendations,
} from "@workers/guideline/recommendations";
import { describe, expect, it } from "vitest";

const GUIDELINES = [
  "Acute Myeloid Leukemia",
  "Breast Cancer Invasive Breast Cancer",
  "Colon Cancer",
  "Pancreatic Cancer",
  "Non-Small Cell Lung Cancer - Metastatic",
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
          confidence: "0.71",
        },
      ],
    };

    const result = extractGuidelineRecommendations(parsed, GUIDELINES, 5);
    expect(result).toEqual([
      {
        guidelineId: "Pancreatic Cancer",
        rationale: "Primary diagnosis is PDAC.",
        confidence: 0.92,
      },
      {
        guidelineId: "Non-Small Cell Lung Cancer - Metastatic",
        rationale: "Lung primary with distant spread.",
        confidence: 0.71,
      },
    ]);
  });
});

describe("buildGuidelineRecommendationFallback", () => {
  it("prefers guideline keyword overlap over alphabetical ordering", () => {
    const summary =
      "Biopsy confirms pancreatic adenocarcinoma with hepatic metastases.";
    const result = buildGuidelineRecommendationFallback(summary, GUIDELINES, 3);

    expect(result[0]?.guidelineId).toBe("Pancreatic Cancer");
  });
});

describe("mergeGuidelineRecommendations", () => {
  it("fills to the requested limit with keyword-ranked fallback entries", () => {
    const primary = [
      {
        guidelineId: "Pancreatic Cancer",
        rationale: "Top clinical match.",
        confidence: 0.94,
      },
    ];
    const fallback = [
      {
        guidelineId: "Colon Cancer",
        rationale: "Fallback based on overlap.",
        confidence: 0.2,
      },
      {
        guidelineId: "Acute Myeloid Leukemia",
        rationale: "Fallback default.",
        confidence: 0,
      },
    ];

    expect(mergeGuidelineRecommendations(primary, fallback, 3)).toEqual([
      {
        guidelineId: "Pancreatic Cancer",
        rationale: "Top clinical match.",
        confidence: 0.94,
      },
      {
        guidelineId: "Colon Cancer",
        rationale: "Fallback based on overlap.",
        confidence: 0.2,
      },
      {
        guidelineId: "Acute Myeloid Leukemia",
        rationale: "Fallback default.",
        confidence: 0,
      },
    ]);
  });
});
