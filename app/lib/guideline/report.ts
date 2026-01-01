import type {
  ClinicalTrialMatch,
  ComprehensiveDiagnosisSection,
  DataGap,
  DoctorQuestion,
  GuidelineAnalysisPayload,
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

function normaliseScore(value: unknown): number {
  const resolved =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseFloat(value.replace("%", ""))
        : Number.NaN;
  if (!Number.isFinite(resolved)) return 0;
  return Math.min(100, Math.max(0, Math.round(resolved)));
}

function normaliseEnumInput(value: unknown): string {
  return normaliseString(value)
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

type OverallAssessment = GuidelineAnalysisPayload["overallAssessment"];

function normaliseOverallAssessment(value: unknown): OverallAssessment {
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
    normalized === "unable_to_assess" ||
    normalized.includes("critical") ||
    normalized.includes("gap")
  ) {
    return "critical_gaps";
  }

  return "needs_optimization";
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
  return "likely_sporadic";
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
  if (typeof value.executiveSummary !== "string") return null;

  return {
    diagnosis: normaliseDiagnosisSection(value.diagnosis),
    treatmentStrategy: normaliseTreatmentStrategySection(
      value.treatmentStrategy,
    ),
    toxicityManagement: normaliseToxicitySection(value.toxicityManagement),
    holisticCare: normaliseHolisticSection(value.holisticCare),
    questionsForDoctor: normaliseDoctorQuestions(value.questionsForDoctor),
    overallAssessment: normaliseOverallAssessment(value.overallAssessment),
    complianceScore: normaliseScore(value.complianceScore),
    executiveSummary: normaliseString(value.executiveSummary),
  };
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
        familialPattern: "likely_sporadic",
        caregiverGuidance: "",
      },
    },
    questionsForDoctor: [],
    overallAssessment: "critical_gaps",
    complianceScore: 0,
    executiveSummary: "",
  };
}
