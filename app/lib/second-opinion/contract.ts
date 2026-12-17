import { z } from "zod";
import { findClinicalDirectiveIssues } from "~/lib/analysis-report/clinical-directives";

const narrative = z.string().trim().min(1);
const confidence = z.enum(["high", "moderate", "low"]);
const urgency = z.enum(["immediate", "high", "moderate", "routine"]);
const evidenceBinding = z.object({
  statement: z.string(),
  sourceRef: z.string(),
  quote: z.string(),
});
export const secondOpinionSchema = z.object({
  assessmentStatus: z.enum([
    "assessed",
    "partial",
    "insufficient_evidence",
    "not_assessed",
  ]),
  executiveSummary: narrative,
  overallConfidence: confidence,
  diagnosticCertainty: z.object({
    assessment: z.enum([
      "high",
      "moderate",
      "needs_verification",
      "not_assessed",
    ]),
    confidence: confidence,
    explanation: narrative,
    differentialDiagnoses: z.array(
      z.object({
        condition: narrative,
        likelihood: narrative,
        rationale: narrative,
      }),
    ),
    recommendedTests: z.array(
      z.object({
        test: narrative,
        urgency: urgency,
        rationale: narrative,
      }),
    ),
    diagnosticQuality: narrative,
  }),
  treatmentReview: z.object({
    currentApproachAssessment: narrative,
    alignmentWithStandards: narrative,
    alternativeOptions: z.array(
      z.object({
        name: narrative,
        rationale: narrative,
        evidenceLevel: narrative,
        nccnCategory: z
          .preprocess(
            (value) => (value === null ? undefined : value),
            z.literal(["1", "2A", "2B", "3"]).optional(),
          )
          .optional(),
        tradeoffs: narrative,
        confidence: confidence,
      }),
    ),
    clinicalTrialMatching: z.array(
      z.object({
        indication: narrative,
        biomarkers: z.array(narrative),
        keywords: z.array(narrative),
      }),
    ),
    emergingTherapies: z.array(
      z.object({
        therapy: narrative,
        status: narrative,
        relevance: narrative,
      }),
    ),
  }),
  gapsIdentified: z.array(
    z.object({
      gap: narrative,
      urgency: urgency,
      impact: narrative,
    }),
  ),
  redFlags: z.array(
    z.object({
      flag: narrative,
      severity: z.enum(["critical", "high", "moderate"]),
      reasoning: narrative,
    }),
  ),
  questionsForOncologist: z.array(
    z.object({
      question: narrative,
      priority: z.enum(["critical", "important", "helpful"]),
      context: narrative,
    }),
  ),
  patientActions: z.array(
    z.object({
      action: narrative,
      urgency: urgency,
      rationale: narrative,
    }),
  ),
  candidAssessment: narrative,
  keyTakeaways: z.array(narrative),
  evidenceBindings: z.array(evidenceBinding).optional(),
});
export type SecondOpinionPayload = z.infer<typeof secondOpinionSchema>;
export type Confidence = z.infer<typeof confidence>;
export type Urgency = z.infer<typeof urgency>;
export type DoctorQuestion =
  SecondOpinionPayload["questionsForOncologist"][number];
export type Priority = DoctorQuestion["priority"];
export type PatientAction = SecondOpinionPayload["patientActions"][number];
export type DifferentialDiagnosis =
  SecondOpinionPayload["diagnosticCertainty"]["differentialDiagnoses"][number];
export type RecommendedTest =
  SecondOpinionPayload["diagnosticCertainty"]["recommendedTests"][number];
export type AlternativeTreatment =
  SecondOpinionPayload["treatmentReview"]["alternativeOptions"][number];
export type ClinicalTrialMatch =
  SecondOpinionPayload["treatmentReview"]["clinicalTrialMatching"][number];

export type SecondOpinionPayloadFailureCode =
  | "incomplete_response"
  | "not_an_object"
  | "missing_top_level_fields"
  | "invalid_diagnostic_certainty"
  | "inconsistent_assessment_status"
  | "invalid_treatment_review"
  | "invalid_action_sections"
  | "invalid_payload";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function consistentAssessment(status: unknown, diagnostic: unknown) {
  return (
    status === "assessed" ||
    status === "partial" ||
    diagnostic === "not_assessed"
  );
}

// Walk only schema-parsed, bounded-depth clinical sections. The provider
// schema, display, persisted reports and historical PDF reader all use this
// gate, including nested action rationales and fields absent from a manifest.
function hasDirective(value: unknown, language: string): boolean {
  if (typeof value === "string")
    return (
      findClinicalDirectiveIssues(value.normalize("NFKC"), language).length > 0
    );
  return (
    !!value &&
    typeof value === "object" &&
    Object.values(value).some((item) => hasDirective(item, language))
  );
}

// The checklist is itself imperative context. Bare medication instructions
// do not need a modal verb ("should") or an explicit dose to be directives.
const directAction =
  /(?:^|[.!?:;\n]\s*|[-•]\s+)(?:please\s+)?(?:start|stop|discontinue|resume|switch|increase|decrease|reduce|double|halve|take|inject|administer)\b(?!\s+(?:notes?|a (?:list|copy|photo)|your (?:records|reports))\b)|(?:开始|停止|停用|改用|加用|服用|注射|减量|加量)(?:服用|使用|注射|药物|化疗|放疗|治疗|\s*\d)/iu;

export function patientSecondOpinionProjection(
  report: SecondOpinionPayload | null,
): SecondOpinionPayload | null {
  if (!report) return null;
  // Do not forward raw binding metadata to the shared audience.
  const { evidenceBindings: _bindings, ...display } = report;
  return { ...display, candidAssessment: "" };
}

export function normalizeSecondOpinionPayload(
  value: unknown,
  language = "en",
): SecondOpinionPayload | null {
  if (!isRecord(value)) return null;
  // Bindings have a separate historical reader. Parse the clinical sections first.
  const parsed = secondOpinionSchema.safeParse({
    ...value,
    evidenceBindings: undefined,
  });
  if (
    !parsed.success ||
    !consistentAssessment(
      parsed.data.assessmentStatus,
      parsed.data.diagnosticCertainty.assessment,
    )
  ) {
    return null;
  }
  if (
    hasDirective(parsed.data, language) ||
    parsed.data.patientActions.some(({ action, rationale }) =>
      [action, rationale].some((text) =>
        directAction.test(text.normalize("NFKC")),
      ),
    )
  )
    return null;

  // Keep unrecognized fields on valid bindings and discard malformed entries.
  const bindings = Array.isArray(value.evidenceBindings)
    ? value.evidenceBindings.filter(
        (binding): binding is z.infer<typeof evidenceBinding> =>
          evidenceBinding.safeParse(binding).success,
      )
    : [];
  const { evidenceBindings: _bindings, ...sections } = parsed.data;
  return { evidenceBindings: bindings, ...sections };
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
    !secondOpinionSchema.shape.assessmentStatus.safeParse(
      value.assessmentStatus,
    ).success ||
    !narrative.safeParse(value.executiveSummary).success ||
    !confidence.safeParse(value.overallConfidence).success ||
    !narrative.safeParse(value.candidAssessment).success ||
    !secondOpinionSchema.shape.keyTakeaways.safeParse(value.keyTakeaways)
      .success ||
    !isRecord(value.diagnosticCertainty) ||
    !isRecord(value.treatmentReview)
  ) {
    return "missing_top_level_fields";
  }

  const diagnostic = value.diagnosticCertainty;
  const diagnosticAssessment =
    secondOpinionSchema.shape.diagnosticCertainty.shape.assessment.safeParse(
      diagnostic.assessment,
    );
  if (
    !diagnosticAssessment.success ||
    !confidence.safeParse(diagnostic.confidence).success ||
    !narrative.safeParse(diagnostic.explanation).success ||
    !narrative.safeParse(diagnostic.diagnosticQuality).success ||
    !Array.isArray(diagnostic.differentialDiagnoses) ||
    !Array.isArray(diagnostic.recommendedTests)
  ) {
    return "invalid_diagnostic_certainty";
  }

  if (
    !consistentAssessment(value.assessmentStatus, diagnosticAssessment.data)
  ) {
    return "inconsistent_assessment_status";
  }

  const treatment = value.treatmentReview;
  if (
    !narrative.safeParse(treatment.currentApproachAssessment).success ||
    !narrative.safeParse(treatment.alignmentWithStandards).success ||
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
