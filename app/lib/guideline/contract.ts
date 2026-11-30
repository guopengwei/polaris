import { z } from "zod";

export type GuidelineAnalysisAudience = "patient" | "caregiver";
const text = z.string().trim().min(1);
const categories = ["1", "2A", "2B", "3"] as const;
const nccnCategory = z.enum(categories);

const tnmStaging = z.object({
  tumor: z.object({
    description: text,
    visualImplication: text,
  }),
  nodes: z.object({
    description: text,
    prognosticImplication: text,
  }),
  metastasis: z.object({
    description: text,
  }),
  clinicalStage: text,
  stageExplanation: text,
});

const molecularMarker = z.object({
  biomarker: text,
  result: text,
  significance: text,
  markerType: z.enum(["prognostic", "predictive", "both"]),
});

const dataGap = z.object({
  missingTest: text,
  rationale: text,
  urgency: z.enum(["immediate", "high", "moderate"]),
});

const diagnosis = z.object({
  oneLineSummary: text,
  tnmStaging: tnmStaging.nullable(),
  molecularProfile: z.array(molecularMarker),
  criticalDataGaps: z.array(dataGap),
});

const treatmentPath = z.object({
  pathName: text,
  protocol: z.array(text),
  mechanism: text,
  evidenceLevel: text,
  nccnCategory,
  contraindicationWarnings: z.array(text),
});

const timelinePhase = z.object({
  phase: text,
  description: text,
  estimatedDuration: text,
  sequence: z.number(),
});

const clinicalTrialMatch = z.object({
  mutation: text,
  phase: text,
  keywords: z.array(text),
});

const treatmentStrategy = z.object({
  decisionTree: z.array(treatmentPath),
  visualTimeline: z.array(timelinePhase),
  clinicalTrialKeywords: z.array(clinicalTrialMatch),
});

const sideEffectProfile = z.object({
  drug: text,
  acute: z.array(text),
  cumulative: z.array(text),
  longTerm: z.array(text),
});

const prehabAction = z.object({
  action: text,
  rationale: text,
  timing: text,
});

const toxicity = z.object({
  sideEffectMatrix: z.array(sideEffectProfile),
  prehabilitationPlan: z.array(prehabAction),
});

const supplementInteraction = z.object({
  supplement: text,
  interaction: text,
  recommendation: z.enum(["avoid", "use_with_caution", "acceptable"]),
});

const holistic = z.object({
  nutritionalStrategy: z.object({
    dietaryApproach: text,
    specificRecommendations: z.array(text),
    supplementInteractions: z.array(supplementInteraction),
  }),
  psychosocial: z.object({
    heritableRiskAnalysis: text,
    familialPattern: z.enum([
      "likely_familial",
      "possibly_familial",
      "likely_sporadic",
      "not_assessed",
    ]),
    caregiverGuidance: text,
  }),
});

const doctorQuestion = z.object({
  question: text,
  context: text,
  priority: z.enum(["critical", "important", "helpful"]),
});

const evidenceFinding = z.object({
  statement: text,
  priority: z.enum(["urgent", "high", "standard"]),
  certainty: z.enum(["high", "moderate", "low", "unknown"]),
  evidenceRefs: z.array(text),
  guidelineSections: z.array(text),
  scoreRationale: text,
  reportPaths: z.array(text).optional(),
  sourceExcerpts: z
    .array(
      z.object({
        sourceRef: text,
        quote: text,
      }),
    )
    .optional(),
});

const evidenceAssessment = z.object({
  findings: z.array(evidenceFinding),
  scoreRationale: z.object({
    explanation: text,
    evidenceRefs: z.array(text),
    guidelineSections: z.array(text),
  }),
});

export const guidelineAnalysisSchema = z.object({
  diagnosis: diagnosis,
  treatmentStrategy: treatmentStrategy,
  toxicityManagement: toxicity,
  holisticCare: holistic,
  questionsForDoctor: z.array(doctorQuestion),
  overallAssessment: z.enum([
    "compliant",
    "partially_compliant",
    "needs_optimization",
    "critical_gaps",
    "insufficient_evidence",
    "not_assessed",
  ]),
  complianceScore: z.number().min(0).max(100).nullable(),
  executiveSummary: text,
  evidenceAssessment: evidenceAssessment.optional(),
});

// Historical reports may carry free-form category and supplement labels.
export type TreatmentPath = Omit<
  z.infer<typeof treatmentPath>,
  "nccnCategory"
> & { nccnCategory: string };
export type SupplementInteraction = Omit<
  z.infer<typeof supplementInteraction>,
  "recommendation"
> & { recommendation: string };
export type TreatmentStrategySection = Omit<
  z.infer<typeof treatmentStrategy>,
  "decisionTree"
> & { decisionTree: TreatmentPath[] };
type Nutrition = z.infer<typeof holistic>["nutritionalStrategy"];
export type HolisticSection = Omit<
  z.infer<typeof holistic>,
  "nutritionalStrategy"
> & {
  nutritionalStrategy: Omit<Nutrition, "supplementInteractions"> & {
    supplementInteractions: SupplementInteraction[];
  };
};
export type GuidelineAnalysisPayload = Omit<
  z.infer<typeof guidelineAnalysisSchema>,
  "treatmentStrategy" | "holisticCare"
> & {
  treatmentStrategy: TreatmentStrategySection;
  holisticCare: HolisticSection;
};
export type TNMStaging = z.infer<typeof tnmStaging>;
export type MolecularMarker = z.infer<typeof molecularMarker>;
export type DataGap = z.infer<typeof dataGap>;
export type ComprehensiveDiagnosisSection = z.infer<typeof diagnosis>;
export type TimelinePhase = z.infer<typeof timelinePhase>;
export type ClinicalTrialMatch = z.infer<typeof clinicalTrialMatch>;
export type SideEffectProfile = z.infer<typeof sideEffectProfile>;
export type PrehabAction = z.infer<typeof prehabAction>;
export type ToxicitySection = z.infer<typeof toxicity>;
export type DoctorQuestion = z.infer<typeof doctorQuestion>;
export type GuidelineEvidenceAssessment = z.infer<typeof evidenceAssessment>;

// Stored evidence may omit or carry older binding details. The semantic reader
// validates those separately, before provider-specific source checks.
export const guidelineCoreSchema = guidelineAnalysisSchema.omit({
  evidenceAssessment: true,
});
export const storedEvidenceSchema = evidenceAssessment.extend({
  findings: z.array(
    evidenceFinding.extend({
      reportPaths: z.unknown().optional(),
      sourceExcerpts: z.unknown().optional(),
    }),
  ),
});

export function guidelineResponseJsonSchema(enhanced: boolean) {
  const schema = enhanced
    ? guidelineAnalysisSchema.required({ evidenceAssessment: true })
    : guidelineAnalysisSchema;
  const json = z.toJSONSchema(schema, {
    target: "draft-7",
    override({ jsonSchema, zodSchema }) {
      // The published Gemini contract encodes nullable objects and scores as
      // a union of types. Keep its schema and the diagnostic reader aligned.
      if (jsonSchema.anyOf?.length === 2) {
        const [value, nullable] = jsonSchema.anyOf;
        if (
          value &&
          typeof value === "object" &&
          nullable &&
          typeof nullable === "object" &&
          nullable.type === "null"
        ) {
          delete jsonSchema.anyOf;
          Object.assign(jsonSchema, value, { type: [value.type, "null"] });
        }
      }
      // Integer-looking enum keys otherwise change order in Zod’s projection.
      if (zodSchema === nccnCategory) jsonSchema.enum = [...categories];
      if (jsonSchema.type === "string") jsonSchema.minLength = 1;
    },
  });
  delete json.$schema;
  return json;
}
