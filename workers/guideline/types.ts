// Shared guideline types used by both workers and UI components.

export type GuidelineAnalysisAudience = "patient" | "caregiver";

export const DEFAULT_GUIDELINE_ANALYSIS_AUDIENCE: GuidelineAnalysisAudience =
  "patient";

export type TNMStaging = {
  tumor: {
    description: string;
    visualImplication: string;
  };
  nodes: {
    description: string;
    prognosticImplication: string;
  };
  metastasis: {
    description: string;
  };
  clinicalStage: string;
  stageExplanation: string;
};

export type MolecularMarker = {
  biomarker: string;
  result: string;
  significance: string;
  markerType: "prognostic" | "predictive" | "both";
};

export type DataGap = {
  missingTest: string;
  rationale: string;
  urgency: "immediate" | "high" | "moderate";
};

export type ComprehensiveDiagnosisSection = {
  oneLineSummary: string;
  tnmStaging: TNMStaging | null;
  molecularProfile: MolecularMarker[];
  criticalDataGaps: DataGap[];
};

export type TreatmentPath = {
  pathName: string;
  protocol: string[];
  mechanism: string;
  evidenceLevel: string;
  nccnCategory: string;
  contraindicationWarnings: string[];
};

export type TimelinePhase = {
  phase: string;
  description: string;
  estimatedDuration: string;
  sequence: number;
};

export type ClinicalTrialMatch = {
  mutation: string;
  phase: string;
  keywords: string[];
};

export type TreatmentStrategySection = {
  decisionTree: TreatmentPath[];
  visualTimeline: TimelinePhase[];
  clinicalTrialKeywords: ClinicalTrialMatch[];
};

export type SideEffectProfile = {
  drug: string;
  acute: string[];
  cumulative: string[];
  longTerm: string[];
};

export type PrehabAction = {
  action: string;
  rationale: string;
  timing: string;
};

export type ToxicitySection = {
  sideEffectMatrix: SideEffectProfile[];
  prehabilitationPlan: PrehabAction[];
};

export type SupplementInteraction = {
  supplement: string;
  interaction: string;
  recommendation: string;
};

export type HolisticSection = {
  nutritionalStrategy: {
    dietaryApproach: string;
    specificRecommendations: string[];
    supplementInteractions: SupplementInteraction[];
  };
  psychosocial: {
    heritableRiskAnalysis: string;
    familialPattern:
      | "likely_familial"
      | "possibly_familial"
      | "likely_sporadic"
      | "not_assessed";
    caregiverGuidance: string;
  };
};

export type DoctorQuestion = {
  question: string;
  context: string;
  priority: "critical" | "important" | "helpful";
};

export type GuidelineAnalysisPayload = {
  // Part 1: Precision Diagnosis (The "Truth" Layer)
  diagnosis: ComprehensiveDiagnosisSection;

  // Part 2: Evidence-Based Treatment Strategy
  treatmentStrategy: TreatmentStrategySection;

  // Part 3: Comprehensive Toxicity & Safety Management
  toxicityManagement: ToxicitySection;

  // Part 4: Holistic & Lifestyle Integration
  holisticCare: HolisticSection;

  // Part 5: The "Doctor Discussion Guide"
  questionsForDoctor: DoctorQuestion[];

  // Overall metadata
  overallAssessment:
    | "compliant"
    | "partially_compliant"
    | "needs_optimization"
    | "critical_gaps"
    | "insufficient_evidence"
    | "not_assessed";
  complianceScore: number | null;
  executiveSummary: string;
  evidenceAssessment?: GuidelineEvidenceAssessment;
};

export type GuidelineEvidenceAssessment = {
  findings: Array<{
    statement: string;
    priority: "urgent" | "high" | "standard";
    certainty: "high" | "moderate" | "low" | "unknown";
    evidenceRefs: string[];
    guidelineSections: string[];
    scoreRationale: string;
    reportPaths?: string[];
    sourceExcerpts?: Array<{ sourceRef: string; quote: string }>;
  }>;
  scoreRationale: {
    explanation: string;
    evidenceRefs: string[];
    guidelineSections: string[];
  };
};
