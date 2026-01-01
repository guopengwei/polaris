import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { describe, expect, it } from "vitest";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";

describe("normalizeSecondOpinionReport", () => {
  it("coerces enums and defaults missing structures", () => {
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

    expect(normalized.overallConfidence).toBe("high");
    expect(normalized.diagnosticCertainty.assessment).toBe(
      "needs_verification",
    );
    expect(normalized.diagnosticCertainty.confidence).toBe("moderate");
    expect(normalized.diagnosticCertainty.recommendedTests[0]?.urgency).toBe(
      "immediate",
    );
    expect(normalized.gapsIdentified[0]?.urgency).toBe("immediate");
    expect(normalized.redFlags[0]?.severity).toBe("high");
    expect(normalized.questionsForOncologist[0]?.priority).toBe("important");
    expect(normalized.patientActions[0]?.urgency).toBe("routine");
    expect(normalized.treatmentReview.alternativeOptions[0]?.confidence).toBe(
      "low",
    );
    expect(normalized.treatmentReview.alternativeOptions[0]?.nccnCategory).toBe(
      "2A",
    );
    expect(normalized.keyTakeaways).toEqual(["one", "two"]);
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
    expect(normalized.keyTakeaways).toEqual([]);
  });
});
