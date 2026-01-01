import { describe, expect, it } from "vitest";

import {
  coerceGuidelineAnalysisPayload,
  normalizeGuidelineAnalysisPayload,
} from "~/lib/guideline/report";

describe("normalizeGuidelineAnalysisPayload", () => {
  it("coerces enums and sanitizes nested structures", () => {
    const raw = {
      diagnosis: {
        oneLineSummary: "Summary",
        tnmStaging: null,
        molecularProfile: [
          {
            biomarker: "KRAS",
            result: "Mutated",
            significance: "Significance",
            markerType: "Predict",
          },
        ],
        criticalDataGaps: [
          {
            missingTest: "PD-L1",
            rationale: "Rationale",
            urgency: "ASAP",
          },
        ],
      },
      treatmentStrategy: {
        decisionTree: [
          {
            pathName: "Path A",
            protocol: ["Step 1"],
            mechanism: "Mechanism",
            evidenceLevel: "Evidence",
            nccnCategory: "2A",
            contraindicationWarnings: [],
          },
        ],
        visualTimeline: [
          {
            phase: "Chemo",
            description: "Description",
            estimatedDuration: "2 weeks",
            sequence: "1",
          },
        ],
        clinicalTrialKeywords: [
          { mutation: "KRAS G12C", phase: "Phase II", keywords: ["one", ""] },
        ],
      },
      toxicityManagement: {
        sideEffectMatrix: [
          { drug: "Drug", acute: ["A"], cumulative: [], longTerm: [] },
        ],
        prehabilitationPlan: [
          { action: "Action", rationale: "Rationale", timing: "Before" },
        ],
      },
      holisticCare: {
        nutritionalStrategy: {
          dietaryApproach: "Diet",
          specificRecommendations: ["one", " ", ""],
          supplementInteractions: [
            {
              supplement: "Supplement",
              interaction: "Interaction",
              recommendation: "avoid",
            },
          ],
        },
        psychosocial: {
          heritableRiskAnalysis: "Analysis",
          familialPattern: "familial",
          caregiverGuidance: "Guidance",
        },
      },
      questionsForDoctor: [
        {
          question: "Question",
          context: "Context",
          priority: "Urgent",
        },
      ],
      overallAssessment: "Partial compliance",
      complianceScore: "85%",
      executiveSummary: "Executive summary",
    };

    const normalized = normalizeGuidelineAnalysisPayload(raw);
    expect(normalized).not.toBeNull();

    expect(normalized?.overallAssessment).toBe("partially_compliant");
    expect(normalized?.diagnosis.molecularProfile[0]?.markerType).toBe(
      "predictive",
    );
    expect(normalized?.diagnosis.criticalDataGaps[0]?.urgency).toBe(
      "immediate",
    );
    expect(normalized?.holisticCare.psychosocial.familialPattern).toBe(
      "likely_familial",
    );
    expect(normalized?.questionsForDoctor[0]?.priority).toBe("critical");
    expect(normalized?.complianceScore).toBe(85);
    expect(
      normalized?.holisticCare.nutritionalStrategy.specificRecommendations,
    ).toEqual(["one"]);
    expect(normalized?.treatmentStrategy.visualTimeline[0]?.sequence).toBe(1);
  });

  it("returns null for non-object payloads", () => {
    expect(normalizeGuidelineAnalysisPayload(null)).toBeNull();
    expect(normalizeGuidelineAnalysisPayload("nope")).toBeNull();
    expect(normalizeGuidelineAnalysisPayload([])).toBeNull();
  });
});

describe("coerceGuidelineAnalysisPayload", () => {
  it("returns a safe fallback payload when normalization fails", () => {
    const coerced = coerceGuidelineAnalysisPayload("invalid");
    expect(coerced.overallAssessment).toBe("critical_gaps");
    expect(coerced.complianceScore).toBe(0);
    expect(coerced.executiveSummary).toBe("");
    expect(coerced.diagnosis.molecularProfile).toEqual([]);
  });
});
