import {
  buildGuidelineRecommendationFallback,
  extractGuidelineRecommendations,
  mergeGuidelineRecommendations,
} from "@workers/guideline/recommendations";
import { describe, expect, it } from "vitest";

const GUIDELINES = [
  "Acute Myeloid Leukemia",
  "Breast Cancer",
  "Colon Cancer",
  "Pancreatic Adenocarcinoma",
  "Non-Small Cell Lung Cancer",
] as const;

describe("extractGuidelineRecommendations", () => {
  it("rejects low-confidence model selections", () => {
    const result = extractGuidelineRecommendations(
      [
        {
          guidelineId: "Breast Cancer",
          rationale: "Weak possible match.",
          confidence: 0.4,
        },
      ],
      GUIDELINES,
      5,
    );

    expect(result).toEqual([]);
  });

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
});

describe("buildGuidelineRecommendationFallback", () => {
  it("prefers guideline keyword overlap over alphabetical ordering", () => {
    const summary =
      "Biopsy confirms pancreatic adenocarcinoma with hepatic metastases.";
    const result = buildGuidelineRecommendationFallback(summary, GUIDELINES, 3);

    expect(result[0]?.guidelineId).toBe("Pancreatic Adenocarcinoma");
  });

  it("does not invent a fallback without clinical overlap", () => {
    expect(
      buildGuidelineRecommendationFallback(
        "The available summary does not identify a diagnosis.",
        GUIDELINES,
        3,
      ),
    ).toEqual([]);
  });
});

describe("mergeGuidelineRecommendations", () => {
  it("fills to the requested limit with keyword-ranked fallback entries", () => {
    const primary = [
      {
        guidelineId: "Pancreatic Adenocarcinoma",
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
        guidelineId: "Pancreatic Adenocarcinoma",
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
