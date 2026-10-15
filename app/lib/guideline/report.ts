import type {
  ClinicalTrialMatch,
  ComprehensiveDiagnosisSection,
  DataGap,
  DoctorQuestion,
  GuidelineAnalysisPayload,
  GuidelineEvidenceAssessment,
  HolisticSection,
  MolecularMarker,
  PrehabAction,
  SideEffectProfile,
  SupplementInteraction,
  TimelinePhase,
  TNMStaging,
  ToxicitySection,
  TreatmentPath,
  TreatmentStrategySection,
} from "@workers/guideline/types";

type UnknownRecord = Record<string, unknown>;

function normaliseEvidenceAssessment(
  value: unknown,
): GuidelineEvidenceAssessment | null {
  if (!isRecord(value) || !Array.isArray(value.findings)) return null;
  if (!isRecord(value.scoreRationale)) return null;
  const findings = value.findings.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    if (
      !requiredString(entry.statement) ||
      !exactString(entry.priority, ["urgent", "high", "standard"]) ||
      !exactString(entry.certainty, ["high", "moderate", "low", "unknown"]) ||
      !stringArray(entry.evidenceRefs) ||
      !stringArray(entry.guidelineSections) ||
      !requiredString(entry.scoreRationale)
    ) {
      return [];
    }
    return [
      {
        statement: entry.statement.trim(),
        priority: entry.priority as "urgent" | "high" | "standard",
        certainty: entry.certainty as "high" | "moderate" | "low" | "unknown",
        evidenceRefs: entry.evidenceRefs.map((item) => item.trim()),
        guidelineSections: entry.guidelineSections.map((item) => item.trim()),
        scoreRationale: entry.scoreRationale.trim(),
        reportPaths: normaliseStringArray(entry.reportPaths),
        sourceExcerpts: Array.isArray(entry.sourceExcerpts)
          ? entry.sourceExcerpts.filter(
              (item): item is { sourceRef: string; quote: string } =>
                isRecord(item) &&
                typeof item.sourceRef === "string" &&
                typeof item.quote === "string",
            )
          : [],
      } satisfies GuidelineEvidenceAssessment["findings"][number],
    ];
  });
  if (findings.length !== value.findings.length) return null;
  const scoreRationale = value.scoreRationale;
  if (
    !requiredString(scoreRationale.explanation) ||
    !stringArray(scoreRationale.evidenceRefs) ||
    !stringArray(scoreRationale.guidelineSections)
  ) {
    return null;
  }
  return {
    findings,
    scoreRationale: {
      explanation: scoreRationale.explanation.trim(),
      evidenceRefs: scoreRationale.evidenceRefs.map((item) => item.trim()),
      guidelineSections: scoreRationale.guidelineSections.map((item) =>
        item.trim(),
      ),
    },
  };
}

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normaliseString(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

function normaliseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
    .filter((entry) => entry.length > 0);
}

function normaliseScore(value: unknown): number | null {
  const resolved =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.trim().replace(/%$/u, ""))
        : Number.NaN;
  if (!Number.isFinite(resolved)) return null;
  return Math.min(100, Math.max(0, resolved));
}

function normaliseEnumInput(value: unknown): string {
  return normaliseString(value)
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

type OverallAssessment = GuidelineAnalysisPayload["overallAssessment"];

function normaliseOverallAssessment(value: unknown): OverallAssessment | null {
  const normalized = normaliseEnumInput(value);
  if (normalized === "compliant") return "compliant";
  if (
    normalized === "partially_compliant" ||
    normalized === "partial_compliance" ||
    normalized.includes("partially")
  ) {
    return "partially_compliant";
  }
  if (normalized === "needs_optimization" || normalized.includes("optimiz")) {
    return "needs_optimization";
  }
  if (
    normalized === "critical_gaps" ||
    normalized === "non_compliant" ||
    normalized === "needs_attention" ||
    normalized.includes("critical") ||
    normalized.includes("gap")
  ) {
    return "critical_gaps";
  }

  if (
    normalized === "insufficient_evidence" ||
    normalized === "insufficient_data" ||
    normalized.includes("insufficient")
  ) {
    return "insufficient_evidence";
  }
  if (
    normalized === "not_assessed" ||
    normalized === "unable_to_assess" ||
    normalized === "cannot_assess"
  ) {
    return "not_assessed";
  }

  return null;
}

type MarkerType = MolecularMarker["markerType"];

function normaliseMarkerType(value: unknown): MarkerType {
  const normalized = normaliseEnumInput(value);
  if (normalized === "prognostic") return "prognostic";
  if (normalized === "predictive") return "predictive";
  if (normalized === "both") return "both";
  if (normalized.includes("prognos")) return "prognostic";
  if (normalized.includes("predict")) return "predictive";
  return "both";
}

type DataGapUrgency = DataGap["urgency"];

function normaliseDataGapUrgency(value: unknown): DataGapUrgency {
  const normalized = normaliseEnumInput(value);
  if (normalized === "immediate") return "immediate";
  if (normalized === "high") return "high";
  if (normalized === "moderate" || normalized === "medium") return "moderate";
  if (normalized === "urgent" || normalized === "asap") return "immediate";
  if (normalized.includes("immed")) return "immediate";
  if (normalized.includes("high")) return "high";
  return "moderate";
}

type FamilialPattern = HolisticSection["psychosocial"]["familialPattern"];

function normaliseFamilialPattern(value: unknown): FamilialPattern {
  const normalized = normaliseEnumInput(value);
  if (normalized === "likely_familial" || normalized === "familial") {
    return "likely_familial";
  }
  if (
    normalized === "possibly_familial" ||
    normalized.includes("possible") ||
    normalized.includes("maybe")
  ) {
    return "possibly_familial";
  }
  if (normalized === "likely_sporadic" || normalized.includes("sporadic")) {
    return "likely_sporadic";
  }
  return "not_assessed";
}

type QuestionPriority = DoctorQuestion["priority"];

function normaliseQuestionPriority(value: unknown): QuestionPriority {
  const normalized = normaliseEnumInput(value);
  if (normalized === "critical") return "critical";
  if (normalized === "important") return "important";
  if (normalized === "helpful") return "helpful";
  if (normalized === "urgent" || normalized === "asap") return "critical";
  if (normalized.includes("crit")) return "critical";
  if (normalized.includes("import")) return "important";
  if (normalized.includes("help")) return "helpful";
  return "helpful";
}

function normaliseTnmStaging(value: unknown): TNMStaging | null {
  if (!isRecord(value)) return null;

  const tumorRecord = isRecord(value.tumor) ? value.tumor : {};
  const nodesRecord = isRecord(value.nodes) ? value.nodes : {};
  const metastasisRecord = isRecord(value.metastasis) ? value.metastasis : {};

  const staging: TNMStaging = {
    tumor: {
      description: normaliseString(tumorRecord.description),
      visualImplication: normaliseString(tumorRecord.visualImplication),
    },
    nodes: {
      description: normaliseString(nodesRecord.description),
      prognosticImplication: normaliseString(nodesRecord.prognosticImplication),
    },
    metastasis: {
      description: normaliseString(metastasisRecord.description),
    },
    clinicalStage: normaliseString(value.clinicalStage),
    stageExplanation: normaliseString(value.stageExplanation),
  };

  const hasContent =
    staging.clinicalStage.length > 0 ||
    staging.stageExplanation.length > 0 ||
    staging.tumor.description.length > 0 ||
    staging.nodes.description.length > 0 ||
    staging.metastasis.description.length > 0;

  return hasContent ? staging : null;
}

function normaliseDiagnosisSection(
  value: unknown,
): ComprehensiveDiagnosisSection {
  const record = isRecord(value) ? value : {};

  const markers: MolecularMarker[] = Array.isArray(record.molecularProfile)
    ? record.molecularProfile
        .map((entry): MolecularMarker | null => {
          if (!isRecord(entry)) return null;
          const biomarker = normaliseString(entry.biomarker);
          if (!biomarker) return null;
          return {
            biomarker,
            result: normaliseString(entry.result),
            significance: normaliseString(entry.significance),
            markerType: normaliseMarkerType(entry.markerType),
          };
        })
        .filter((entry): entry is MolecularMarker => Boolean(entry))
    : [];

  const gaps: DataGap[] = Array.isArray(record.criticalDataGaps)
    ? record.criticalDataGaps
        .map((entry): DataGap | null => {
          if (!isRecord(entry)) return null;
          const missingTest = normaliseString(entry.missingTest);
          if (!missingTest) return null;
          return {
            missingTest,
            rationale: normaliseString(entry.rationale),
            urgency: normaliseDataGapUrgency(entry.urgency),
          };
        })
        .filter((entry): entry is DataGap => Boolean(entry))
    : [];

  return {
    oneLineSummary: normaliseString(record.oneLineSummary),
    tnmStaging: normaliseTnmStaging(record.tnmStaging),
    molecularProfile: markers,
    criticalDataGaps: gaps,
  };
}

function normaliseTreatmentStrategySection(
  value: unknown,
): TreatmentStrategySection {
  const record = isRecord(value) ? value : {};

  const decisionTree: TreatmentPath[] = Array.isArray(record.decisionTree)
    ? record.decisionTree
        .map((entry): TreatmentPath | null => {
          if (!isRecord(entry)) return null;
          const pathName = normaliseString(entry.pathName);
          if (!pathName) return null;
          return {
            pathName,
            protocol: normaliseStringArray(entry.protocol),
            mechanism: normaliseString(entry.mechanism),
            evidenceLevel: normaliseString(entry.evidenceLevel),
            nccnCategory: normaliseString(entry.nccnCategory),
            contraindicationWarnings: normaliseStringArray(
              entry.contraindicationWarnings,
            ),
          };
        })
        .filter((entry): entry is TreatmentPath => Boolean(entry))
    : [];

  const visualTimeline: TimelinePhase[] = Array.isArray(record.visualTimeline)
    ? record.visualTimeline
        .map((entry, index): TimelinePhase | null => {
          if (!isRecord(entry)) return null;
          const phase = normaliseString(entry.phase);
          if (!phase) return null;
          const sequence =
            typeof entry.sequence === "number" &&
            Number.isFinite(entry.sequence)
              ? entry.sequence
              : typeof entry.sequence === "string"
                ? Number.parseInt(entry.sequence, 10)
                : Number.NaN;

          return {
            phase,
            description: normaliseString(entry.description),
            estimatedDuration: normaliseString(entry.estimatedDuration),
            sequence: Number.isFinite(sequence) ? sequence : index + 1,
          };
        })
        .filter((entry): entry is TimelinePhase => Boolean(entry))
    : [];

  const clinicalTrialKeywords: ClinicalTrialMatch[] = Array.isArray(
    record.clinicalTrialKeywords,
  )
    ? record.clinicalTrialKeywords
        .map((entry): ClinicalTrialMatch | null => {
          if (!isRecord(entry)) return null;
          const mutation = normaliseString(entry.mutation);
          if (!mutation) return null;
          return {
            mutation,
            phase: normaliseString(entry.phase),
            keywords: normaliseStringArray(entry.keywords),
          };
        })
        .filter((entry): entry is ClinicalTrialMatch => Boolean(entry))
    : [];

  return {
    decisionTree,
    visualTimeline,
    clinicalTrialKeywords,
  };
}

function normaliseToxicitySection(value: unknown): ToxicitySection {
  const record = isRecord(value) ? value : {};

  const sideEffectMatrix: SideEffectProfile[] = Array.isArray(
    record.sideEffectMatrix,
  )
    ? record.sideEffectMatrix
        .map((entry): SideEffectProfile | null => {
          if (!isRecord(entry)) return null;
          const drug = normaliseString(entry.drug);
          if (!drug) return null;
          return {
            drug,
            acute: normaliseStringArray(entry.acute),
            cumulative: normaliseStringArray(entry.cumulative),
            longTerm: normaliseStringArray(entry.longTerm),
          };
        })
        .filter((entry): entry is SideEffectProfile => Boolean(entry))
    : [];

  const prehabilitationPlan: PrehabAction[] = Array.isArray(
    record.prehabilitationPlan,
  )
    ? record.prehabilitationPlan
        .map((entry): PrehabAction | null => {
          if (!isRecord(entry)) return null;
          const action = normaliseString(entry.action);
          if (!action) return null;
          return {
            action,
            rationale: normaliseString(entry.rationale),
            timing: normaliseString(entry.timing),
          };
        })
        .filter((entry): entry is PrehabAction => Boolean(entry))
    : [];

  return { sideEffectMatrix, prehabilitationPlan };
}

function normaliseSupplementInteractions(
  value: unknown,
): SupplementInteraction[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry): SupplementInteraction | null => {
      if (!isRecord(entry)) return null;
      const supplement = normaliseString(entry.supplement);
      if (!supplement) return null;
      return {
        supplement,
        interaction: normaliseString(entry.interaction),
        recommendation: normaliseString(entry.recommendation),
      };
    })
    .filter((entry): entry is SupplementInteraction => Boolean(entry));
}

function normaliseHolisticSection(value: unknown): HolisticSection {
  const record = isRecord(value) ? value : {};
  const nutritionRecord = isRecord(record.nutritionalStrategy)
    ? record.nutritionalStrategy
    : {};
  const psychosocialRecord = isRecord(record.psychosocial)
    ? record.psychosocial
    : {};

  return {
    nutritionalStrategy: {
      dietaryApproach: normaliseString(nutritionRecord.dietaryApproach),
      specificRecommendations: normaliseStringArray(
        nutritionRecord.specificRecommendations,
      ),
      supplementInteractions: normaliseSupplementInteractions(
        nutritionRecord.supplementInteractions,
      ),
    },
    psychosocial: {
      heritableRiskAnalysis: normaliseString(
        psychosocialRecord.heritableRiskAnalysis,
      ),
      familialPattern: normaliseFamilialPattern(
        psychosocialRecord.familialPattern,
      ),
      caregiverGuidance: normaliseString(psychosocialRecord.caregiverGuidance),
    },
  };
}

function normaliseDoctorQuestions(value: unknown): DoctorQuestion[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry): DoctorQuestion | null => {
      if (!isRecord(entry)) return null;
      const question = normaliseString(entry.question);
      if (!question) return null;
      return {
        question,
        context: normaliseString(entry.context),
        priority: normaliseQuestionPriority(entry.priority),
      };
    })
    .filter((entry): entry is DoctorQuestion => Boolean(entry));
}

export function normalizeGuidelineAnalysisPayload(
  value: unknown,
): GuidelineAnalysisPayload | null {
  if (!isRecord(value)) return null;
  if (!isRecord(value.diagnosis)) return null;
  if (!isRecord(value.treatmentStrategy)) return null;
  if (!isRecord(value.toxicityManagement)) return null;
  if (!isRecord(value.holisticCare)) return null;
  if (!Array.isArray(value.questionsForDoctor)) return null;
  if (typeof value.executiveSummary !== "string") return null;
  if (!value.executiveSummary.trim()) return null;

  const assessment = normaliseOverallAssessment(value.overallAssessment);
  if (!assessment) return null;
  const complianceScore = normaliseScore(value.complianceScore);
  const isNotAssessed =
    assessment === "insufficient_evidence" || assessment === "not_assessed";
  if (!isNotAssessed && complianceScore === null) return null;
  if (!Array.isArray(value.treatmentStrategy.decisionTree)) return null;
  if (!Array.isArray(value.treatmentStrategy.visualTimeline)) return null;
  if (!Array.isArray(value.treatmentStrategy.clinicalTrialKeywords)) {
    return null;
  }
  if (!Array.isArray(value.toxicityManagement.sideEffectMatrix)) return null;
  if (!Array.isArray(value.toxicityManagement.prehabilitationPlan)) {
    return null;
  }

  const evidenceAssessment = normaliseEvidenceAssessment(
    value.evidenceAssessment,
  );

  return {
    diagnosis: normaliseDiagnosisSection(value.diagnosis),
    treatmentStrategy: normaliseTreatmentStrategySection(
      value.treatmentStrategy,
    ),
    toxicityManagement: normaliseToxicitySection(value.toxicityManagement),
    holisticCare: normaliseHolisticSection(value.holisticCare),
    questionsForDoctor: normaliseDoctorQuestions(value.questionsForDoctor),
    overallAssessment: assessment,
    complianceScore: isNotAssessed ? null : complianceScore,
    executiveSummary: normaliseString(value.executiveSummary),
    ...(evidenceAssessment ? { evidenceAssessment } : {}),
  };
}

/** Strict generation/persistence boundary; unlike the display normalizer this
 * rejects missing fields and malformed entries instead of dropping/defaulting. */
export function validateGuidelineAnalysisPayload(
  value: unknown,
): GuidelineAnalysisPayload | null {
  const normalized = normalizeGuidelineAnalysisPayload(value);
  if (!normalized || !isRecord(value)) return null;
  if (
    value.overallAssessment !== normalized.overallAssessment ||
    (normalized.complianceScore === null
      ? value.complianceScore !== null
      : typeof value.complianceScore !== "number" ||
        value.complianceScore !== normalized.complianceScore)
  ) {
    return null;
  }
  if (
    value.evidenceAssessment !== undefined &&
    !normalized.evidenceAssessment
  ) {
    return null;
  }

  const diagnosis = value.diagnosis;
  const treatment = value.treatmentStrategy;
  const toxicity = value.toxicityManagement;
  const holistic = value.holisticCare;
  if (
    !isRecord(diagnosis) ||
    !requiredString(diagnosis.oneLineSummary) ||
    !Array.isArray(diagnosis.molecularProfile) ||
    !Array.isArray(diagnosis.criticalDataGaps) ||
    !isRecord(treatment) ||
    !Array.isArray(treatment.decisionTree) ||
    !Array.isArray(treatment.visualTimeline) ||
    !Array.isArray(treatment.clinicalTrialKeywords) ||
    !isRecord(toxicity) ||
    !Array.isArray(toxicity.sideEffectMatrix) ||
    !Array.isArray(toxicity.prehabilitationPlan) ||
    !isRecord(holistic) ||
    !isRecord(holistic.nutritionalStrategy) ||
    !isRecord(holistic.psychosocial) ||
    !requiredString(holistic.nutritionalStrategy.dietaryApproach) ||
    !Array.isArray(holistic.nutritionalStrategy.specificRecommendations) ||
    !Array.isArray(holistic.nutritionalStrategy.supplementInteractions) ||
    !requiredString(holistic.psychosocial.heritableRiskAnalysis) ||
    !requiredString(holistic.psychosocial.familialPattern) ||
    !requiredString(holistic.psychosocial.caregiverGuidance) ||
    !Array.isArray(value.questionsForDoctor)
  ) {
    return null;
  }

  if (
    !validTnmStaging(diagnosis.tnmStaging) ||
    !recordArray(diagnosis.molecularProfile, (entry) =>
      Boolean(
        requiredString(entry.biomarker) &&
          requiredString(entry.result) &&
          requiredString(entry.significance) &&
          exactString(entry.markerType, ["prognostic", "predictive", "both"]),
      ),
    ) ||
    !recordArray(diagnosis.criticalDataGaps, (entry) =>
      Boolean(
        requiredString(entry.missingTest) &&
          requiredString(entry.rationale) &&
          exactString(entry.urgency, ["immediate", "high", "moderate"]),
      ),
    ) ||
    !recordArray(treatment.decisionTree, (entry) =>
      Boolean(
        requiredString(entry.pathName) &&
          stringArray(entry.protocol) &&
          requiredString(entry.mechanism) &&
          requiredString(entry.evidenceLevel) &&
          exactString(entry.nccnCategory, ["1", "2A", "2B", "3"]) &&
          stringArray(entry.contraindicationWarnings),
      ),
    ) ||
    !recordArray(treatment.visualTimeline, (entry) =>
      Boolean(
        requiredString(entry.phase) &&
          requiredString(entry.description) &&
          requiredString(entry.estimatedDuration) &&
          typeof entry.sequence === "number" &&
          Number.isFinite(entry.sequence),
      ),
    ) ||
    !recordArray(treatment.clinicalTrialKeywords, (entry) =>
      Boolean(
        requiredString(entry.mutation) &&
          requiredString(entry.phase) &&
          stringArray(entry.keywords),
      ),
    ) ||
    !recordArray(toxicity.sideEffectMatrix, (entry) =>
      Boolean(
        requiredString(entry.drug) &&
          stringArray(entry.acute) &&
          stringArray(entry.cumulative) &&
          stringArray(entry.longTerm),
      ),
    ) ||
    !recordArray(toxicity.prehabilitationPlan, (entry) =>
      Boolean(
        requiredString(entry.action) &&
          requiredString(entry.rationale) &&
          requiredString(entry.timing),
      ),
    ) ||
    !stringArray(holistic.nutritionalStrategy.specificRecommendations) ||
    !recordArray(holistic.nutritionalStrategy.supplementInteractions, (entry) =>
      Boolean(
        requiredString(entry.supplement) &&
          requiredString(entry.interaction) &&
          exactString(entry.recommendation, [
            "avoid",
            "use_with_caution",
            "acceptable",
          ]),
      ),
    ) ||
    !exactString(holistic.psychosocial.familialPattern, [
      "likely_familial",
      "possibly_familial",
      "likely_sporadic",
      "not_assessed",
    ]) ||
    !recordArray(value.questionsForDoctor, (entry) =>
      Boolean(
        requiredString(entry.question) &&
          requiredString(entry.context) &&
          exactString(entry.priority, ["critical", "important", "helpful"]),
      ),
    )
  ) {
    return null;
  }

  const lengthsMatch =
    diagnosis.molecularProfile.length ===
      normalized.diagnosis.molecularProfile.length &&
    diagnosis.criticalDataGaps.length ===
      normalized.diagnosis.criticalDataGaps.length &&
    treatment.decisionTree.length ===
      normalized.treatmentStrategy.decisionTree.length &&
    treatment.visualTimeline.length ===
      normalized.treatmentStrategy.visualTimeline.length &&
    treatment.clinicalTrialKeywords.length ===
      normalized.treatmentStrategy.clinicalTrialKeywords.length &&
    toxicity.sideEffectMatrix.length ===
      normalized.toxicityManagement.sideEffectMatrix.length &&
    toxicity.prehabilitationPlan.length ===
      normalized.toxicityManagement.prehabilitationPlan.length &&
    holistic.nutritionalStrategy.supplementInteractions.length ===
      normalized.holisticCare.nutritionalStrategy.supplementInteractions
        .length &&
    value.questionsForDoctor.length === normalized.questionsForDoctor.length;

  return lengthsMatch ? normalized : null;
}

export type GuidelineValidationIssue = Readonly<{
  path: string;
  code: string;
}>;

type GuidelineResponseSchema = Readonly<{
  type?: string | readonly string[];
  enum?: readonly unknown[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  required?: readonly string[];
  properties?: Readonly<Record<string, GuidelineResponseSchema>>;
  items?: GuidelineResponseSchema;
}>;

function collectGuidelineSchemaIssues(
  value: unknown,
  schema: GuidelineResponseSchema,
  path: string,
  issues: GuidelineValidationIssue[],
): void {
  const acceptedTypes = Array.isArray(schema.type)
    ? schema.type
    : schema.type
      ? [schema.type]
      : [];
  if (value === null) {
    if (!acceptedTypes.includes("null")) {
      issues.push({ path, code: "null_not_allowed" });
    }
    return;
  }

  if (acceptedTypes.includes("object")) {
    if (!isRecord(value)) {
      issues.push({ path, code: "object_required" });
      return;
    }
    for (const key of schema.required ?? []) {
      if (!(key in value)) {
        issues.push({ path: `${path}.${key}`, code: "required" });
      }
    }
    for (const [key, propertySchema] of Object.entries(
      schema.properties ?? {},
    )) {
      if (key in value) {
        collectGuidelineSchemaIssues(
          value[key],
          propertySchema,
          `${path}.${key}`,
          issues,
        );
      }
    }
    return;
  }

  if (acceptedTypes.includes("array")) {
    if (!Array.isArray(value)) {
      issues.push({ path, code: "array_required" });
      return;
    }
    if (schema.items) {
      value.forEach((entry, index) => {
        collectGuidelineSchemaIssues(
          entry,
          schema.items as GuidelineResponseSchema,
          `${path}[${index}]`,
          issues,
        );
      });
    }
    return;
  }

  if (acceptedTypes.includes("string")) {
    if (typeof value !== "string") {
      issues.push({ path, code: "string_required" });
      return;
    }
    if ((schema.minLength ?? 0) > 0 && value.trim().length === 0) {
      issues.push({ path, code: "required_string" });
      return;
    }
  }

  if (acceptedTypes.includes("number")) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      issues.push({ path, code: "finite_number_required" });
      return;
    }
    if (schema.minimum !== undefined && value < schema.minimum) {
      issues.push({ path, code: "number_below_minimum" });
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      issues.push({ path, code: "number_above_maximum" });
    }
  }

  if (schema.enum && !schema.enum.includes(value)) {
    issues.push({ path, code: "enum_value_invalid" });
  }
}

export function getGuidelineValidationIssues(
  value: unknown,
  responseSchema?: unknown,
): GuidelineValidationIssue[] {
  if (validateGuidelineAnalysisPayload(value)) return [];
  if (isRecord(responseSchema)) {
    const issues: GuidelineValidationIssue[] = [];
    collectGuidelineSchemaIssues(
      value,
      responseSchema as GuidelineResponseSchema,
      "$",
      issues,
    );
    if (issues.length > 0) return issues;
  }
  if (!isRecord(value)) return [{ path: "$", code: "object_required" }];
  const assessed =
    value.overallAssessment !== "insufficient_evidence" &&
    value.overallAssessment !== "not_assessed";
  if (assessed && value.complianceScore === null) {
    return [{ path: "$.complianceScore", code: "finite_score_required" }];
  }
  if (!assessed && value.complianceScore !== null) {
    return [{ path: "$.complianceScore", code: "null_score_required" }];
  }
  const required = [
    "diagnosis",
    "treatmentStrategy",
    "toxicityManagement",
    "holisticCare",
    "questionsForDoctor",
    "overallAssessment",
    "complianceScore",
    "executiveSummary",
  ];
  const missing = required
    .filter((key) => !(key in value))
    .map((key) => ({ path: `$.${key}`, code: "required" }));
  return missing.length > 0
    ? missing
    : [{ path: "$", code: "report_contract_invalid" }];
}

function requiredString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function stringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(requiredString);
}

function recordArray(
  value: unknown,
  validate: (entry: UnknownRecord) => boolean,
): boolean {
  return (
    Array.isArray(value) &&
    value.every((entry) => isRecord(entry) && validate(entry))
  );
}

function exactString(value: unknown, values: readonly string[]): boolean {
  return typeof value === "string" && values.includes(value);
}

function validTnmStaging(value: unknown): boolean {
  if (value === null) return true;
  if (!isRecord(value)) return false;
  if (!isRecord(value.tumor) || !isRecord(value.nodes)) return false;
  if (!isRecord(value.metastasis)) return false;
  return Boolean(
    requiredString(value.tumor.description) &&
      requiredString(value.tumor.visualImplication) &&
      requiredString(value.nodes.description) &&
      requiredString(value.nodes.prognosticImplication) &&
      requiredString(value.metastasis.description) &&
      requiredString(value.clinicalStage) &&
      requiredString(value.stageExplanation),
  );
}

export function coerceGuidelineAnalysisPayload(
  value: unknown,
): GuidelineAnalysisPayload {
  const normalized = normalizeGuidelineAnalysisPayload(value);
  if (normalized) return normalized;

  return {
    diagnosis: {
      oneLineSummary: "",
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
        dietaryApproach: "",
        specificRecommendations: [],
        supplementInteractions: [],
      },
      psychosocial: {
        heritableRiskAnalysis: "",
        familialPattern: "not_assessed",
        caregiverGuidance: "",
      },
    },
    questionsForDoctor: [],
    overallAssessment: "not_assessed",
    complianceScore: null,
    executiveSummary: "",
  };
}
