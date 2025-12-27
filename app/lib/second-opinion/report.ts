import type { SecondOpinionPayload } from "@workers/second-opinion/types";

export type SecondOpinionFallbackCopy = {
  executiveSummary: string;
  diagnosticCertaintyExplanation: string;
  diagnosticQuality: string;
  treatmentAssessment: string;
  alignmentWithStandards: string;
  candidAssessment: string;
};

export function normalizeSecondOpinionReport(
  report: SecondOpinionPayload | null | undefined,
  fallbackCopy: SecondOpinionFallbackCopy,
): SecondOpinionPayload {
  const fallback = createFallbackSecondOpinionReport(fallbackCopy);
  if (!report) {
    return fallback;
  }

  return {
    executiveSummary: report.executiveSummary ?? fallback.executiveSummary,
    overallConfidence: report.overallConfidence ?? fallback.overallConfidence,
    diagnosticCertainty: {
      assessment:
        report.diagnosticCertainty?.assessment ??
        fallback.diagnosticCertainty.assessment,
      confidence:
        report.diagnosticCertainty?.confidence ??
        fallback.diagnosticCertainty.confidence,
      explanation:
        report.diagnosticCertainty?.explanation ??
        fallback.diagnosticCertainty.explanation,
      differentialDiagnoses:
        report.diagnosticCertainty?.differentialDiagnoses ?? [],
      recommendedTests: report.diagnosticCertainty?.recommendedTests ?? [],
      diagnosticQuality:
        report.diagnosticCertainty?.diagnosticQuality ??
        fallback.diagnosticCertainty.diagnosticQuality,
    },
    treatmentReview: {
      currentApproachAssessment:
        report.treatmentReview?.currentApproachAssessment ??
        fallback.treatmentReview.currentApproachAssessment,
      alignmentWithStandards:
        report.treatmentReview?.alignmentWithStandards ??
        fallback.treatmentReview.alignmentWithStandards,
      alternativeOptions: report.treatmentReview?.alternativeOptions ?? [],
      clinicalTrialMatching:
        report.treatmentReview?.clinicalTrialMatching ?? [],
      emergingTherapies: report.treatmentReview?.emergingTherapies ?? [],
    },
    gapsIdentified: report.gapsIdentified ?? [],
    redFlags: report.redFlags ?? [],
    questionsForOncologist: report.questionsForOncologist ?? [],
    patientActions: report.patientActions ?? [],
    candidAssessment: report.candidAssessment ?? fallback.candidAssessment,
    keyTakeaways: report.keyTakeaways ?? [],
  };
}

export function createFallbackSecondOpinionReport(
  copy: SecondOpinionFallbackCopy,
): SecondOpinionPayload {
  return {
    executiveSummary: copy.executiveSummary,
    overallConfidence: "moderate",
    diagnosticCertainty: {
      assessment: "needs_verification",
      confidence: "moderate",
      explanation: copy.diagnosticCertaintyExplanation,
      differentialDiagnoses: [],
      recommendedTests: [],
      diagnosticQuality: copy.diagnosticQuality,
    },
    treatmentReview: {
      currentApproachAssessment: copy.treatmentAssessment,
      alignmentWithStandards: copy.alignmentWithStandards,
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    gapsIdentified: [],
    redFlags: [],
    questionsForOncologist: [],
    patientActions: [],
    candidAssessment: copy.candidAssessment,
    keyTakeaways: [],
  };
}
