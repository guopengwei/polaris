import {
  type NormaliseEnumRule,
  normaliseEnum,
  normaliseEnumInput,
} from "@workers/shared/normalise";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import { resolveAnalysisReportCompatibility } from "~/lib/analysis-report/versioning";
import type { secondOpinionReports } from "~/lib/database/schema";
import type { LanguageCode } from "~/lib/i18n/types";
import { safeParseJson } from "~/lib/json";
import type {
  Confidence,
  NCCNCategory,
  Priority,
  RedFlag,
  SecondOpinionPayload,
  Urgency,
} from "./types";

type SecondOpinionRow = typeof secondOpinionReports.$inferSelect;
type DiagnosticCertaintyAssessment =
  SecondOpinionPayload["diagnosticCertainty"]["assessment"];
type RedFlagSeverity = RedFlag["severity"];

export type SecondOpinionPayloadFailureCode =
  | "incomplete_response"
  | "not_an_object"
  | "missing_top_level_fields"
  | "invalid_diagnostic_certainty"
  | "inconsistent_assessment_status"
  | "invalid_treatment_review"
  | "invalid_action_sections"
  | "invalid_payload";

export function serializeSecondOpinion(row: SecondOpinionRow) {
  const parsedReport = safeParseJson<unknown>(row.report);
  const report = normalizeSecondOpinionPayload(parsedReport);
  const invalidCompletedReport = row.status === "completed" && !report;
  return {
    id: row.id,
    analysisRunId: row.analysisRunId,
    patientId: row.patientId,
    guidelineId: row.guidelineId,
    contextHash: row.contextHash,
    questionHash: row.questionHash,
    language: normalizeQueueLanguage(row.language),
    questions: safeParseJson<string[]>(row.questions) ?? [],
    report,
    status: invalidCompletedReport ? "failed" : row.status,
    latencyMs: row.latencyMs,
    metadata: safeParseJson<Record<string, unknown>>(row.metadata),
    generatedAt: toIsoString(row.generatedAt),
    updatedAt: toIsoString(row.updatedAt),
    ...resolveAnalysisReportCompatibility("second_opinion", row),
    reportManifest: safeParseJson<Record<string, unknown>>(row.reportManifest),
  };
}

const CONFIDENCE_RULES = [
  { value: "high", includes: ["high"] },
  {
    value: "moderate",
    aliases: ["medium", "mid"],
    includes: ["moderate", "medium"],
  },
  { value: "low", includes: ["low"] },
] as const satisfies readonly NormaliseEnumRule<Confidence>[];

export function normaliseConfidence(
  value: unknown,
  fallback: Confidence = "moderate",
): Confidence {
  return normaliseEnum(value, CONFIDENCE_RULES, fallback);
}

export function normaliseDiagnosticCertaintyAssessment(
  value: unknown,
  fallback: DiagnosticCertaintyAssessment = "needs_verification",
): DiagnosticCertaintyAssessment {
  const normalized = normaliseEnumInput(value);
  if (normalized === "high") return "high";
  if (normalized === "moderate" || normalized === "medium") return "moderate";
  if (normalized === "not_assessed") return "not_assessed";
  if (
    normalized === "needs_verification" ||
    normalized === "needsverify" ||
    normalized.includes("verify") ||
    normalized.includes("uncertain")
  ) {
    return "needs_verification";
  }
  return fallback;
}

/**
 * Validates the complete persisted/generated report boundary. Empty arrays are
 * valid; missing sections, blank narratives, and invented enum values are not.
 */
export function normalizeSecondOpinionPayload(
  value: unknown,
): SecondOpinionPayload | null {
  if (!isRecord(value)) return null;

  const assessmentStatus = exactEnum(value.assessmentStatus, [
    "assessed",
    "partial",
    "insufficient_evidence",
    "not_assessed",
  ] as const);
  const executiveSummary = requiredString(value.executiveSummary);
  const overallConfidence = exactEnum(value.overallConfidence, [
    "high",
    "moderate",
    "low",
  ] as const);
  const candidAssessment = requiredString(value.candidAssessment);
  const keyTakeaways = stringArray(value.keyTakeaways);
  if (
    !assessmentStatus ||
    !executiveSummary ||
    !overallConfidence ||
    !candidAssessment ||
    !keyTakeaways ||
    !isRecord(value.diagnosticCertainty) ||
    !isRecord(value.treatmentReview)
  ) {
    return null;
  }

  const diagnostic = value.diagnosticCertainty;
  const diagnosticAssessment = exactEnum(diagnostic.assessment, [
    "high",
    "moderate",
    "needs_verification",
    "not_assessed",
  ] as const);
  const diagnosticConfidence = exactEnum(diagnostic.confidence, [
    "high",
    "moderate",
    "low",
  ] as const);
  const explanation = requiredString(diagnostic.explanation);
  const diagnosticQuality = requiredString(diagnostic.diagnosticQuality);
  const differentialDiagnoses = objectArray(
    diagnostic.differentialDiagnoses,
    (item) => {
      const condition = requiredString(item.condition);
      const likelihood = requiredString(item.likelihood);
      const rationale = requiredString(item.rationale);
      return condition && likelihood && rationale
        ? { condition, likelihood, rationale }
        : null;
    },
  );
  const recommendedTests = objectArray(diagnostic.recommendedTests, (item) => {
    const test = requiredString(item.test);
    const urgency = exactEnum(item.urgency, [
      "immediate",
      "high",
      "moderate",
      "routine",
    ] as const);
    const rationale = requiredString(item.rationale);
    return test && urgency && rationale ? { test, urgency, rationale } : null;
  });
  if (
    !diagnosticAssessment ||
    !diagnosticConfidence ||
    !explanation ||
    !diagnosticQuality ||
    !differentialDiagnoses ||
    !recommendedTests
  ) {
    return null;
  }
  if (
    assessmentStatus !== "assessed" &&
    assessmentStatus !== "partial" &&
    diagnosticAssessment !== "not_assessed"
  ) {
    return null;
  }

  const treatment = value.treatmentReview;
  const currentApproachAssessment = requiredString(
    treatment.currentApproachAssessment,
  );
  const alignmentWithStandards = requiredString(
    treatment.alignmentWithStandards,
  );
  const alternativeOptions = objectArray(
    treatment.alternativeOptions,
    (item) => {
      const name = requiredString(item.name);
      const rationale = requiredString(item.rationale);
      const evidenceLevel = requiredString(item.evidenceLevel);
      const tradeoffs = requiredString(item.tradeoffs);
      const confidence = exactEnum(item.confidence, [
        "high",
        "moderate",
        "low",
      ] as const);
      const nccnCategory =
        item.nccnCategory == null
          ? undefined
          : exactEnum(item.nccnCategory, ["1", "2A", "2B", "3"] as const);
      if (
        !name ||
        !rationale ||
        !evidenceLevel ||
        !tradeoffs ||
        !confidence ||
        (item.nccnCategory != null && !nccnCategory)
      ) {
        return null;
      }
      return {
        name,
        rationale,
        evidenceLevel,
        nccnCategory: nccnCategory ?? undefined,
        tradeoffs,
        confidence,
      };
    },
  );
  const clinicalTrialMatching = objectArray(
    treatment.clinicalTrialMatching,
    (item) => {
      const indication = requiredString(item.indication);
      const biomarkers = stringArray(item.biomarkers);
      const keywords = stringArray(item.keywords);
      return indication && biomarkers && keywords
        ? { indication, biomarkers, keywords }
        : null;
    },
  );
  const emergingTherapies = objectArray(treatment.emergingTherapies, (item) => {
    const therapy = requiredString(item.therapy);
    const status = requiredString(item.status);
    const relevance = requiredString(item.relevance);
    return therapy && status && relevance
      ? { therapy, status, relevance }
      : null;
  });
  if (
    !currentApproachAssessment ||
    !alignmentWithStandards ||
    !alternativeOptions ||
    !clinicalTrialMatching ||
    !emergingTherapies
  ) {
    return null;
  }

  const gapsIdentified = objectArray(value.gapsIdentified, (item) => {
    const gap = requiredString(item.gap);
    const urgency = exactEnum(item.urgency, [
      "immediate",
      "high",
      "moderate",
      "routine",
    ] as const);
    const impact = requiredString(item.impact);
    return gap && urgency && impact ? { gap, urgency, impact } : null;
  });
  const redFlags = objectArray(value.redFlags, (item) => {
    const flag = requiredString(item.flag);
    const severity = exactEnum(item.severity, [
      "critical",
      "high",
      "moderate",
    ] as const);
    const reasoning = requiredString(item.reasoning);
    return flag && severity && reasoning ? { flag, severity, reasoning } : null;
  });
  const questionsForOncologist = objectArray(
    value.questionsForOncologist,
    (item) => {
      const question = requiredString(item.question);
      const priority = exactEnum(item.priority, [
        "critical",
        "important",
        "helpful",
      ] as const);
      const context = requiredString(item.context);
      return question && priority && context
        ? { question, priority, context }
        : null;
    },
  );
  const patientActions = objectArray(value.patientActions, (item) => {
    const action = requiredString(item.action);
    const urgency = exactEnum(item.urgency, [
      "immediate",
      "high",
      "moderate",
      "routine",
    ] as const);
    const rationale = requiredString(item.rationale);
    return action && urgency && rationale
      ? { action, urgency, rationale }
      : null;
  });
  if (
    !gapsIdentified ||
    !redFlags ||
    !questionsForOncologist ||
    !patientActions
  ) {
    return null;
  }

  return {
    evidenceBindings: Array.isArray(value.evidenceBindings)
      ? value.evidenceBindings.filter(
          (
            binding,
          ): binding is {
            statement: string;
            sourceRef: string;
            quote: string;
          } =>
            isRecord(binding) &&
            typeof binding.statement === "string" &&
            typeof binding.sourceRef === "string" &&
            typeof binding.quote === "string",
        )
      : [],
    assessmentStatus,
    executiveSummary,
    overallConfidence,
    diagnosticCertainty: {
      assessment: diagnosticAssessment,
      confidence: diagnosticConfidence,
      explanation,
      differentialDiagnoses,
      recommendedTests,
      diagnosticQuality,
    },
    treatmentReview: {
      currentApproachAssessment,
      alignmentWithStandards,
      alternativeOptions,
      clinicalTrialMatching,
      emergingTherapies,
    },
    gapsIdentified,
    redFlags,
    questionsForOncologist,
    patientActions,
    candidAssessment,
    keyTakeaways,
  };
}

/**
 * Returns only a PHI-safe structural failure category. It deliberately avoids
 * values, excerpts, and raw model output so the code is safe to persist in job
 * state, metrics, and alerts.
 */
export function classifySecondOpinionPayloadFailure(
  value: unknown,
): SecondOpinionPayloadFailureCode {
  if (!isRecord(value)) return "not_an_object";

  if (
    !exactEnum(value.assessmentStatus, [
      "assessed",
      "partial",
      "insufficient_evidence",
      "not_assessed",
    ] as const) ||
    !requiredString(value.executiveSummary) ||
    !exactEnum(value.overallConfidence, ["high", "moderate", "low"] as const) ||
    !requiredString(value.candidAssessment) ||
    !stringArray(value.keyTakeaways) ||
    !isRecord(value.diagnosticCertainty) ||
    !isRecord(value.treatmentReview)
  ) {
    return "missing_top_level_fields";
  }

  const diagnostic = value.diagnosticCertainty;
  const diagnosticAssessment = exactEnum(diagnostic.assessment, [
    "high",
    "moderate",
    "needs_verification",
    "not_assessed",
  ] as const);
  if (
    !diagnosticAssessment ||
    !exactEnum(diagnostic.confidence, ["high", "moderate", "low"] as const) ||
    !requiredString(diagnostic.explanation) ||
    !requiredString(diagnostic.diagnosticQuality) ||
    !Array.isArray(diagnostic.differentialDiagnoses) ||
    !Array.isArray(diagnostic.recommendedTests)
  ) {
    return "invalid_diagnostic_certainty";
  }

  if (
    value.assessmentStatus !== "assessed" &&
    value.assessmentStatus !== "partial" &&
    diagnosticAssessment !== "not_assessed"
  ) {
    return "inconsistent_assessment_status";
  }

  const treatment = value.treatmentReview;
  if (
    !requiredString(treatment.currentApproachAssessment) ||
    !requiredString(treatment.alignmentWithStandards) ||
    !Array.isArray(treatment.alternativeOptions) ||
    !Array.isArray(treatment.clinicalTrialMatching) ||
    !Array.isArray(treatment.emergingTherapies)
  ) {
    return "invalid_treatment_review";
  }

  if (
    !Array.isArray(value.gapsIdentified) ||
    !Array.isArray(value.redFlags) ||
    !Array.isArray(value.questionsForOncologist) ||
    !Array.isArray(value.patientActions)
  ) {
    return "invalid_action_sections";
  }

  return "invalid_payload";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requiredString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function stringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const result: string[] = [];
  for (const item of value) {
    const parsed = requiredString(item);
    if (!parsed) return null;
    result.push(parsed);
  }
  return result;
}

function objectArray<T>(
  value: unknown,
  parse: (item: Record<string, unknown>) => T | null,
): T[] | null {
  if (!Array.isArray(value)) return null;
  const result: T[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    const parsed = parse(item);
    if (!parsed) return null;
    result.push(parsed);
  }
  return result;
}

function exactEnum<const T extends readonly string[]>(
  value: unknown,
  values: T,
): T[number] | null {
  if (typeof value !== "string") return null;
  return values.includes(value as T[number]) ? (value as T[number]) : null;
}

const URGENCY_RULES = [
  { value: "immediate", aliases: ["urgent", "asap"], includes: ["immed"] },
  { value: "high", includes: ["high"] },
  { value: "moderate", aliases: ["medium"], includes: ["moderate", "medium"] },
  { value: "routine", aliases: ["low"], includes: ["routine", "low"] },
] as const satisfies readonly NormaliseEnumRule<Urgency>[];

export function normaliseUrgency(
  value: unknown,
  fallback: Urgency = "routine",
): Urgency {
  return normaliseEnum(value, URGENCY_RULES, fallback);
}

const PRIORITY_RULES = [
  { value: "critical", aliases: ["urgent", "asap"], includes: ["crit"] },
  {
    value: "important",
    aliases: ["high", "medium"],
    includes: ["import"],
  },
  { value: "helpful", aliases: ["low"], includes: ["help"] },
] as const satisfies readonly NormaliseEnumRule<Priority>[];

export function normalisePriority(
  value: unknown,
  fallback: Priority = "helpful",
): Priority {
  return normaliseEnum(value, PRIORITY_RULES, fallback);
}

const RED_FLAG_SEVERITY_RULES = [
  { value: "critical", includes: ["crit"] },
  { value: "high", includes: ["high", "severe"] },
  { value: "moderate", aliases: ["medium"] },
] as const satisfies readonly NormaliseEnumRule<RedFlagSeverity>[];

export function normaliseRedFlagSeverity(
  value: unknown,
  fallback: RedFlagSeverity = "moderate",
): RedFlagSeverity {
  return normaliseEnum(value, RED_FLAG_SEVERITY_RULES, fallback);
}

export function normaliseNccnCategory(
  value: unknown,
): NCCNCategory | undefined {
  if (value == null) return undefined;
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toUpperCase().replace(/\s+/g, "");
  if (
    !normalized ||
    normalized === "N/A" ||
    normalized === "NA" ||
    normalized === "NONE"
  ) {
    return undefined;
  }
  if (normalized === "1") return "1";
  if (normalized === "2A") return "2A";
  if (normalized === "2B") return "2B";
  if (normalized === "3") return "3";
  return undefined;
}

export function normaliseSecondOpinionLanguage(
  language?: string | null,
): LanguageCode {
  const resolved = normalizeQueueLanguage(language);

  if (typeof language === "string") {
    const trimmed = language.trim();
    if (trimmed) {
      const normalizedInput = trimmed.replace(/_/g, "-").toLowerCase();
      const englishish =
        normalizedInput === "en" || normalizedInput.startsWith("en-");

      if (resolved === "en" && !englishish) {
        console.warn(
          "[second-opinion] Unsupported language, defaulting to en",
          {
            language: trimmed,
          },
        );
      }
    }
  }

  return resolved;
}

export function buildSecondOpinionLanguageCandidates(
  language: LanguageCode,
): string[] {
  const candidates = new Set<string>();
  candidates.add(language);
  candidates.add(language.toLowerCase());
  return [...candidates];
}

function toIsoString(value: Date | null): string | null {
  if (!value) return null;
  return value.toISOString();
}
