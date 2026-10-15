// Shared second-opinion types and constants safe for client and worker usage.

export const SECOND_OPINION_BASELINE_GUIDELINE_ID = "current-care-plan";

// Priority levels for questions and actions
export type Priority = "critical" | "important" | "helpful";

// Confidence levels for assessments
export type Confidence = "high" | "moderate" | "low";

// Urgency levels for recommendations
export type Urgency = "immediate" | "high" | "moderate" | "routine";

// NCCN evidence categories
export type NCCNCategory = "1" | "2A" | "2B" | "3";

// Differential diagnosis with likelihood
export type DifferentialDiagnosis = {
  condition: string;
  likelihood: string; // e.g., "high", "moderate", "low" or specific percentage
  rationale: string;
};

// Enhanced recommended test with urgency
export type RecommendedTest = {
  test: string;
  urgency: Urgency;
  rationale: string;
};

// Enhanced alternative treatment option
export type AlternativeTreatment = {
  name: string;
  rationale: string;
  evidenceLevel: string; // e.g., "Phase III RCT", "Meta-analysis", "Case series"
  nccnCategory?: NCCNCategory;
  tradeoffs: string;
  confidence: Confidence;
};

// Clinical trial matching with keywords
export type ClinicalTrialMatch = {
  indication: string;
  biomarkers: string[]; // e.g., ["EGFR+", "PD-L1 high"]
  keywords: string[]; // For ClinicalTrials.gov search
};

// Prioritized question for oncologist
export type DoctorQuestion = {
  question: string;
  priority: Priority;
  context: string; // Why this question matters
};

// Prioritized patient action
export type PatientAction = {
  action: string;
  urgency: Urgency;
  rationale: string;
};

// Gap identified with urgency
export type IdentifiedGap = {
  gap: string;
  urgency: Urgency;
  impact: string;
};

// Red flag with severity
export type RedFlag = {
  flag: string;
  severity: "critical" | "high" | "moderate";
  reasoning: string;
};

export type SecondOpinionPayload = {
  evidenceBindings?: Array<{
    statement: string;
    sourceRef: string;
    quote: string;
  }>;
  assessmentStatus:
    | "assessed"
    | "partial"
    | "insufficient_evidence"
    | "not_assessed";

  // Executive Summary
  executiveSummary: string;
  overallConfidence: Confidence;

  // Part 1: Diagnostic Certainty Assessment
  diagnosticCertainty: {
    assessment: "high" | "moderate" | "needs_verification" | "not_assessed";
    confidence: Confidence;
    explanation: string;
    differentialDiagnoses: DifferentialDiagnosis[];
    recommendedTests: RecommendedTest[];
    diagnosticQuality: string; // Assessment of available diagnostic data quality
  };

  // Part 2: Treatment Review & Alternatives
  treatmentReview: {
    currentApproachAssessment: string;
    alignmentWithStandards: string; // How well does current approach align with NCCN/best practices
    alternativeOptions: AlternativeTreatment[];
    clinicalTrialMatching: ClinicalTrialMatch[];
    emergingTherapies: Array<{
      therapy: string;
      status: string; // e.g., "FDA breakthrough designation", "Phase III ongoing"
      relevance: string;
    }>;
  };

  // Part 3: Gaps & Red Flags
  gapsIdentified: IdentifiedGap[];
  redFlags: RedFlag[];

  // Part 4: Actionable Guidance
  questionsForOncologist: DoctorQuestion[];
  patientActions: PatientAction[];

  // Part 5: Candid Assessment
  candidAssessment: string;
  keyTakeaways: string[]; // 3-5 bullet points summarizing most critical insights
};
