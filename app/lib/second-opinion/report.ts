import type { SecondOpinionPayload } from "@workers/second-opinion/shared";

export function normalizeSecondOpinionReport(
  report: SecondOpinionPayload | null | undefined,
): SecondOpinionPayload {
  const fallback = createFallbackSecondOpinionReport();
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

export function createFallbackSecondOpinionReport(): SecondOpinionPayload {
  return {
    executiveSummary:
      "This second opinion could not load complete details. Please re-run the analysis if you need refreshed insights.",
    overallConfidence: "moderate",
    diagnosticCertainty: {
      assessment: "needs_verification",
      confidence: "moderate",
      explanation:
        "Diagnostic certainty details were unavailable in this report.",
      differentialDiagnoses: [],
      recommendedTests: [],
      diagnosticQuality: "No diagnostic quality notes were provided.",
    },
    treatmentReview: {
      currentApproachAssessment:
        "Treatment assessment details were missing from this report.",
      alignmentWithStandards: "Alignment with standards was not provided.",
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    gapsIdentified: [],
    redFlags: [],
    questionsForOncologist: [],
    patientActions: [],
    candidAssessment: "Candid assessment not available.",
    keyTakeaways: [],
  };
}
