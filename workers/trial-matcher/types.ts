import type { DECISION_ORDER } from "./constants";

export type ClinicalTrialsApiResponse = {
  studies?: Array<Record<string, unknown>>;
  nextPageToken?: string;
};

export interface TrialSearchTerms {
  condition: string;
  biomarkers: string[];
  location: string;
  conditionKeywords: string[];
  keywords: string[];
  mutationKeywords: string[];
  cancerSubtype?: string;
  negativeKeywords: string[];
  staging?: string;
  treatmentStatus?: string;
  demographics: {
    sex?: "male" | "female" | "other";
    minAge?: number;
    maxAge?: number;
  };
}

export interface TrialAssessment {
  decision: keyof typeof DECISION_ORDER;
  rationale: string;
  matched_criteria: string[];
  missing_information: string[];
  relevanceScore?: number;
  criteria_assessments?: Array<{
    criterion: string;
    criterion_kind?: "inclusion" | "exclusion";
    result: "met" | "not_met" | "unclear";
    patient_evidence_refs: string[];
    missing_information: string[];
  }>;
  score_breakdown?: Array<{
    factor: string;
    score: number;
    evidence_refs: string[];
  }>;
}

export interface ClinicalTrial {
  nct_id: string;
  title: string;
  status: string;
  statusKey: string;
  phase?: string;
  sponsor?: string;
  location: string;
  /** Complete registry evidence. The location string is display-only. */
  sites?: Array<{
    facility?: string;
    city?: string;
    region?: string;
    country?: string;
    status: string;
  }>;
  eligibility_criteria: string;
  conditions?: string[];
  studyType?: string;
  primaryPurpose?: string;
  interventionTypes?: string[];
  sex?: "male" | "female" | "all" | "unknown";
  minAge?: number | null;
  maxAge?: number | null;
  fitScore?: number;
  matchSignals?: string[];
  warningSignals?: string[];
  diseaseMatchFactor?: number;
  originTag?: string;
  registryUpdatedAt?: string;
}

export type MatchTrialsInput = {
  patientId: string;
  contextSummary: string;
  contextHash?: string;
  /** Immutable publication scope. Queue-driven runs use the matching job ID. */
  resultSetId?: string;
  language?: string;
  guidelineSeed?: string | null;
  assessmentLimit?: number;
  promptVersion?: number;
  schemaVersion?: number;
  strictLocation?: boolean;
  searchOverrides?: Partial<
    Pick<
      TrialSearchTerms,
      | "condition"
      | "biomarkers"
      | "conditionKeywords"
      | "keywords"
      | "mutationKeywords"
      | "cancerSubtype"
      | "negativeKeywords"
      | "staging"
      | "treatmentStatus"
      | "location"
    >
  > & {
    therapyFocus?: "targeted" | "immunotherapy" | "cell" | "any";
  };
};

export type PreAssessmentOutcome = {
  allowAssessment: boolean;
  reasons: string[];
};

export type TrialInclusionOutcome = {
  include: boolean;
  reasons: string[];
};

export type QueryPlan = {
  url: string;
  originTag: string;
};

export type LocationMatchTier = "none" | "country" | "region" | "city";

export type ParsedLocation = {
  normalized: string;
  parts: string[];
  countryParts: Set<string>;
  nonCountryParts: Set<string>;
  hasPreference: boolean;
};

export type PendingTrialAssessment = {
  index: number;
  trial: ClinicalTrial;
  trialKey: string;
};

export type TrialAssessmentRequest = {
  trialKey: string;
  trialTitle: string;
  nctId: string;
  eligibilityCriteria: string;
  registryVersion?: string;
};

export type PreparedTrialAssessment = TrialAssessmentRequest & {
  safeCriteria: string;
  criterionCount?: number;
};

export type BatchAssessmentResponseItem = Partial<TrialAssessment> & {
  trialKey?: string;
  key?: string;
  nctId?: string;
  matchedCriteria?: string[];
  missingInformation?: string[];
  relevance_score?: number;
  relevanceScore?: number;
};
