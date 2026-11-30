import {
  normalizeSecondOpinionPayload,
  type SecondOpinionPayload,
} from "~/lib/second-opinion/contract";

export type SecondOpinionFallbackCopy = {
  executiveSummary: string;
  diagnosticCertaintyExplanation: string;
  diagnosticQuality: string;
  treatmentAssessment: string;
  alignmentWithStandards: string;
  candidAssessment: string;
};

export function normalizeSecondOpinionReport(
  report: unknown,
  fallbackCopy: SecondOpinionFallbackCopy,
): SecondOpinionPayload {
  const candidAssessmentRedacted =
    typeof report === "object" &&
    report !== null &&
    "candidAssessment" in report &&
    report.candidAssessment === "";
  const validated = normalizeSecondOpinionPayload(
    candidAssessmentRedacted
      ? { ...report, candidAssessment: "Candid assessment redacted." }
      : report,
  );
  if (!validated) return createFallbackSecondOpinionReport(fallbackCopy);
  const { evidenceBindings: _bindings, ...display } = validated;
  return {
    ...display,
    candidAssessment: candidAssessmentRedacted
      ? ""
      : validated.candidAssessment,
  };
}

export function createFallbackSecondOpinionReport(
  copy: SecondOpinionFallbackCopy,
): SecondOpinionPayload {
  return {
    assessmentStatus: "not_assessed",
    executiveSummary: copy.executiveSummary,
    overallConfidence: "moderate",
    diagnosticCertainty: {
      assessment: "not_assessed",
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
