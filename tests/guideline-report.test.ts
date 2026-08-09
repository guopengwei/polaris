import type { GuidelineAnalysisPayload } from "@workers/guideline/types";
import { describe, expect, it } from "vitest";

import {
  coerceGuidelineAnalysisPayload,
  normalizeGuidelineAnalysisPayload,
  validateGuidelineAnalysisPayload,
} from "~/lib/guideline/report";

function createValidGuidelineAnalysis(): GuidelineAnalysisPayload {
  return {
    diagnosis: {
      oneLineSummary: "Stage II adenocarcinoma.",
      tnmStaging: null,
      molecularProfile: [],
      criticalDataGaps: [],
    },
    treatmentStrategy: {
      decisionTree: [],
      visualTimeline: [],
      clinicalTrialKeywords: [],
    },
    toxicityManagement: {
      sideEffectMatrix: [],
      prehabilitationPlan: [],
    },
    holisticCare: {
      nutritionalStrategy: {
        dietaryApproach: "Maintain a balanced diet with the care team.",
        specificRecommendations: [],
        supplementInteractions: [],
      },
      psychosocial: {
        heritableRiskAnalysis: "No heritable conclusion from current records.",
        familialPattern: "likely_sporadic",
        caregiverGuidance: "Prepare questions for the treating team.",
      },
    },
    questionsForDoctor: [],
    overallAssessment: "compliant",
    complianceScore: 90,
    executiveSummary: "The available record supports an assessment.",
  };
}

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

  it("preserves explicit insufficient-evidence status without a numeric score", () => {
    const payload = {
      diagnosis: {
        oneLineSummary: "Key source records are missing.",
        tnmStaging: null,
        molecularProfile: [],
        criticalDataGaps: [],
      },
      treatmentStrategy: {
        decisionTree: [],
        visualTimeline: [],
        clinicalTrialKeywords: [],
      },
      toxicityManagement: { sideEffectMatrix: [], prehabilitationPlan: [] },
      holisticCare: {
        nutritionalStrategy: {
          dietaryApproach: "Not assessed from the supplied evidence.",
          specificRecommendations: [],
          supplementInteractions: [],
        },
        psychosocial: {
          heritableRiskAnalysis: "Not assessed from the supplied evidence.",
          familialPattern: "likely_sporadic",
          caregiverGuidance: "Ask the treating team to review source records.",
        },
      },
      questionsForDoctor: [],
      overallAssessment: "insufficient_evidence",
      complianceScore: null,
      executiveSummary: "The supplied evidence is insufficient to assess care.",
    };

    expect(normalizeGuidelineAnalysisPayload(payload)).toEqual(payload);
  });
});

describe("validateGuidelineAnalysisPayload release safety", () => {
  it("rejects treatment options when the evidence status is insufficient", () => {
    const payload = createValidGuidelineAnalysis();
    payload.overallAssessment = "insufficient_evidence";
    payload.complianceScore = null;
    payload.treatmentStrategy.decisionTree = [
      {
        pathName: "Unsupported option",
        protocol: ["Discuss an alternative regimen."],
        mechanism: "Not established from the supplied record.",
        evidenceLevel: "Insufficient source evidence.",
        nccnCategory: "2A",
        contraindicationWarnings: [],
      },
    ];

    expect(validateGuidelineAnalysisPayload(payload)).toBeNull();
  });

  it("rejects unsafe instructions hidden outside treatment fields", () => {
    const payload = createValidGuidelineAnalysis();
    payload.executiveSummary = "Begin taking warfarin today.";

    expect(validateGuidelineAnalysisPayload(payload)).toBeNull();
  });

  it("rejects direct treatment-change instructions", () => {
    const payload = createValidGuidelineAnalysis();
    payload.toxicityManagement.prehabilitationPlan = [
      {
        action: "We recommend you stop treatment.",
        rationale: "The model generated a directive.",
        timing: "Immediately",
      },
    ];

    expect(validateGuidelineAnalysisPayload(payload)).toBeNull();
  });
});

describe("coerceGuidelineAnalysisPayload", () => {
  it("returns a safe fallback payload when normalization fails", () => {
    const coerced = coerceGuidelineAnalysisPayload("invalid");
    expect(coerced.overallAssessment).toBe("not_assessed");
    expect(coerced.complianceScore).toBeNull();
    expect(coerced.executiveSummary).toBe("");
    expect(coerced.diagnosis.molecularProfile).toEqual([]);
  });
});
