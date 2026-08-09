import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { describe, expect, it } from "vitest";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";

describe("normalizeSecondOpinionReport", () => {
  it("fails closed when generated enums or required status are malformed", () => {
    const report = {
      executiveSummary: "Summary",
      overallConfidence: "High",
      diagnosticCertainty: {
        assessment: "Needs verification",
        confidence: "medium",
        explanation: "Explanation",
        diagnosticQuality: "Quality",
        differentialDiagnoses: [
          { condition: "Condition", likelihood: "Probable", rationale: "Why" },
        ],
        recommendedTests: [
          { test: "Scan", urgency: "Urgent", rationale: "Because" },
        ],
      },
      treatmentReview: {
        currentApproachAssessment: "Assessment",
        alignmentWithStandards: "Alignment",
        alternativeOptions: [
          {
            name: "Treatment",
            rationale: "Rationale",
            evidenceLevel: "High-quality evidence",
            nccnCategory: "2a",
            tradeoffs: "Tradeoffs",
            confidence: "Low",
          },
        ],
        clinicalTrialMatching: [
          {
            indication: "Trial",
            biomarkers: ["KRAS"],
            keywords: ["keyword"],
          },
        ],
        emergingTherapies: [],
      },
      gapsIdentified: [{ gap: "Gap", urgency: "ASAP", impact: "Impact" }],
      redFlags: [{ flag: "Flag", severity: "Severe", reasoning: "Reason" }],
      questionsForOncologist: [
        { question: "Question", priority: "High", context: "Context" },
      ],
      patientActions: [
        { action: "Action", urgency: "low", rationale: "Rationale" },
      ],
      candidAssessment: "Candid",
      keyTakeaways: ["  one  ", "", "two"],
    } as unknown as SecondOpinionPayload;

    const normalized = normalizeSecondOpinionReport(report, {
      executiveSummary: "Fallback summary",
      diagnosticCertaintyExplanation: "Fallback explanation",
      diagnosticQuality: "Fallback quality",
      treatmentAssessment: "Fallback treatment assessment",
      alignmentWithStandards: "Fallback alignment",
      candidAssessment: "Fallback candid",
    });

    expect(normalized.assessmentStatus).toBe("not_assessed");
    expect(normalized.executiveSummary).toBe("Fallback summary");
    expect(normalized.diagnosticCertainty.assessment).toBe("not_assessed");
    expect(normalized.diagnosticCertainty.recommendedTests).toEqual([]);
    expect(normalized.treatmentReview.alternativeOptions).toEqual([]);
  });

  it("uses fallback copy for missing reports", () => {
    const normalized = normalizeSecondOpinionReport(null, {
      executiveSummary: "Fallback summary",
      diagnosticCertaintyExplanation: "Fallback explanation",
      diagnosticQuality: "Fallback quality",
      treatmentAssessment: "Fallback treatment assessment",
      alignmentWithStandards: "Fallback alignment",
      candidAssessment: "Fallback candid",
    });

    expect(normalized.executiveSummary).toBe("Fallback summary");
    expect(normalized.candidAssessment).toBe("Fallback candid");
    expect(normalized.overallConfidence).toBe("moderate");
    expect(normalized.assessmentStatus).toBe("not_assessed");
    expect(normalized.diagnosticCertainty.assessment).toBe("not_assessed");
    expect(normalized.keyTakeaways).toEqual([]);
  });
});
