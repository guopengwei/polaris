import { normalizeSecondOpinionPayload } from "@workers/second-opinion/serialize";
import type {
  Confidence,
  NCCNCategory,
  Priority,
  SecondOpinionPayload,
  Urgency,
} from "@workers/second-opinion/types";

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
  const candidAssessmentRedacted = report?.candidAssessment === "";
  const validated = normalizeSecondOpinionPayload(
    candidAssessmentRedacted
      ? { ...report, candidAssessment: "Candid assessment redacted." }
      : report,
  );
  if (!validated) {
    return fallback;
  }
  report = validated;

  return {
    assessmentStatus: report.assessmentStatus,
    executiveSummary: report.executiveSummary ?? fallback.executiveSummary,
    overallConfidence: normaliseConfidence(
      report.overallConfidence,
      fallback.overallConfidence,
    ),
    diagnosticCertainty: {
      assessment: normaliseDiagnosticCertaintyAssessment(
        report.diagnosticCertainty?.assessment,
        fallback.diagnosticCertainty.assessment,
      ),
      confidence: normaliseConfidence(
        report.diagnosticCertainty?.confidence,
        fallback.diagnosticCertainty.confidence,
      ),
      explanation:
        report.diagnosticCertainty?.explanation ??
        fallback.diagnosticCertainty.explanation,
      differentialDiagnoses: Array.isArray(
        report.diagnosticCertainty?.differentialDiagnoses,
      )
        ? report.diagnosticCertainty.differentialDiagnoses.map((diff) => ({
            condition: diff?.condition ?? "",
            likelihood: diff?.likelihood ?? "",
            rationale: diff?.rationale ?? "",
          }))
        : [],
      recommendedTests: Array.isArray(
        report.diagnosticCertainty?.recommendedTests,
      )
        ? report.diagnosticCertainty.recommendedTests.map((test) => ({
            test: test?.test ?? "",
            urgency: normaliseUrgency(test?.urgency, "routine"),
            rationale: test?.rationale ?? "",
          }))
        : [],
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
      alternativeOptions: Array.isArray(
        report.treatmentReview?.alternativeOptions,
      )
        ? report.treatmentReview.alternativeOptions.map((option) => ({
            name: option?.name ?? "",
            rationale: option?.rationale ?? "",
            evidenceLevel: option?.evidenceLevel ?? "",
            nccnCategory: normaliseNccnCategory(option?.nccnCategory),
            tradeoffs: option?.tradeoffs ?? "",
            confidence: normaliseConfidence(option?.confidence, "moderate"),
          }))
        : [],
      clinicalTrialMatching: Array.isArray(
        report.treatmentReview?.clinicalTrialMatching,
      )
        ? report.treatmentReview.clinicalTrialMatching.map((trial) => ({
            indication: trial?.indication ?? "",
            biomarkers: normaliseStringArray(trial?.biomarkers),
            keywords: normaliseStringArray(trial?.keywords),
          }))
        : [],
      emergingTherapies: Array.isArray(
        report.treatmentReview?.emergingTherapies,
      )
        ? report.treatmentReview.emergingTherapies.map((therapy) => ({
            therapy: therapy?.therapy ?? "",
            status: therapy?.status ?? "",
            relevance: therapy?.relevance ?? "",
          }))
        : [],
    },
    gapsIdentified: Array.isArray(report.gapsIdentified)
      ? report.gapsIdentified.map((gap) => ({
          gap: gap?.gap ?? "",
          urgency: normaliseUrgency(gap?.urgency, "routine"),
          impact: gap?.impact ?? "",
        }))
      : [],
    redFlags: Array.isArray(report.redFlags)
      ? report.redFlags.map((flag) => ({
          flag: flag?.flag ?? "",
          severity: normaliseRedFlagSeverity(flag?.severity, "moderate"),
          reasoning: flag?.reasoning ?? "",
        }))
      : [],
    questionsForOncologist: Array.isArray(report.questionsForOncologist)
      ? report.questionsForOncologist.map((question) => ({
          question: question?.question ?? "",
          priority: normalisePriority(question?.priority, "helpful"),
          context: question?.context ?? "",
        }))
      : [],
    patientActions: Array.isArray(report.patientActions)
      ? report.patientActions.map((action) => ({
          action: action?.action ?? "",
          urgency: normaliseUrgency(action?.urgency, "routine"),
          rationale: action?.rationale ?? "",
        }))
      : [],
    candidAssessment: candidAssessmentRedacted
      ? ""
      : (report.candidAssessment ?? fallback.candidAssessment),
    keyTakeaways: normaliseStringArray(report.keyTakeaways),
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

function normaliseEnumInput(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function normaliseConfidence(value: unknown, fallback: Confidence): Confidence {
  const normalized = normaliseEnumInput(value);
  if (normalized === "high") return "high";
  if (normalized === "moderate" || normalized === "medium") return "moderate";
  if (normalized === "low") return "low";
  if (normalized.includes("moderate") || normalized.includes("medium")) {
    return "moderate";
  }
  if (normalized.includes("high")) return "high";
  if (normalized.includes("low")) return "low";
  return fallback;
}

type DiagnosticCertaintyAssessment =
  SecondOpinionPayload["diagnosticCertainty"]["assessment"];

function normaliseDiagnosticCertaintyAssessment(
  value: unknown,
  fallback: DiagnosticCertaintyAssessment,
): DiagnosticCertaintyAssessment {
  const normalized = normaliseEnumInput(value);
  if (normalized === "high") return "high";
  if (normalized === "moderate" || normalized === "medium") return "moderate";
  if (normalized === "not_assessed") return "not_assessed";
  if (
    normalized === "needs_verification" ||
    normalized.includes("verify") ||
    normalized.includes("uncertain")
  ) {
    return "needs_verification";
  }
  return fallback;
}

function normaliseUrgency(value: unknown, fallback: Urgency): Urgency {
  const normalized = normaliseEnumInput(value);
  if (normalized === "immediate") return "immediate";
  if (normalized === "high") return "high";
  if (normalized === "moderate" || normalized === "medium") return "moderate";
  if (normalized === "routine" || normalized === "low") return "routine";
  if (normalized === "urgent" || normalized === "asap") return "immediate";
  if (normalized.includes("immed")) return "immediate";
  if (normalized.includes("high")) return "high";
  if (normalized.includes("moderate") || normalized.includes("medium")) {
    return "moderate";
  }
  if (normalized.includes("routine") || normalized.includes("low")) {
    return "routine";
  }
  return fallback;
}

function normalisePriority(value: unknown, fallback: Priority): Priority {
  const normalized = normaliseEnumInput(value);
  if (normalized === "critical") return "critical";
  if (normalized === "important") return "important";
  if (normalized === "helpful") return "helpful";
  if (normalized === "urgent" || normalized === "asap") return "critical";
  if (normalized === "high") return "important";
  if (normalized === "medium") return "important";
  if (normalized === "low") return "helpful";
  if (normalized.includes("crit")) return "critical";
  if (normalized.includes("import")) return "important";
  if (normalized.includes("help")) return "helpful";
  return fallback;
}

type RedFlagSeverity = SecondOpinionPayload["redFlags"][number]["severity"];

function normaliseRedFlagSeverity(
  value: unknown,
  fallback: RedFlagSeverity,
): RedFlagSeverity {
  const normalized = normaliseEnumInput(value);
  if (normalized === "critical") return "critical";
  if (normalized === "high") return "high";
  if (normalized === "moderate" || normalized === "medium") return "moderate";
  if (normalized.includes("crit")) return "critical";
  if (normalized.includes("high") || normalized.includes("severe"))
    return "high";
  return fallback;
}

function normaliseNccnCategory(value: unknown): NCCNCategory | undefined {
  if (value == null) return undefined;
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toUpperCase().replace(/\s+/g, "");
  if (!normalized || normalized === "N/A" || normalized === "NA") {
    return undefined;
  }
  if (normalized === "1") return "1";
  if (normalized === "2A") return "2A";
  if (normalized === "2B") return "2B";
  if (normalized === "3") return "3";
  return undefined;
}

function normaliseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
    .filter((entry) => entry.length > 0);
}
