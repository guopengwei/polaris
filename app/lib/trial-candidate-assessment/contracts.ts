export const TRIAL_CANDIDATE_ASSESSMENT_CONTRACT =
  "trial-candidate-assessment/1" as const;
export const TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT =
  "trial-candidate-assessment/2" as const;
export const TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT =
  "trial-candidate-assessment/3" as const;
export const TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT =
  "trial-candidate-assessment/4" as const;
export const TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT =
  "trial-candidate-assessment/5" as const;

export type EvidenceVerification =
  | "verified"
  | "patient-reported"
  | "unverified";
export type EvidencePrecision = "exact" | "approximate" | "unknown";
export type ContradictionState = "none" | "contradicted" | "superseded";
export type RemoteParticipation = "yes" | "no" | "unknown";
export type RegistryFreshness =
  | "current"
  | "aging"
  | "stale"
  | "unavailable"
  | "superseded";
export type CoverageState =
  | "complete"
  | "partial"
  | "failed"
  | "excluded"
  | "unavailable";
export type FindingState = "met" | "not_met" | "unknown";
export type CriterionFindingReviewState =
  | "automatic-unconfirmed"
  | "clinician-confirmed"
  | "clinician-rejected"
  | "patient-confirmed"
  | "caregiver-confirmed"
  | "administrator-confirmed"
  | "patient-rejected"
  | "caregiver-rejected"
  | "administrator-rejected";
export type EvidenceAuthority =
  | "clinician-verified"
  | "patient-confirmed"
  | "caregiver-confirmed"
  | "administrator-confirmed"
  | "resolved-primary-disease"
  | "resolved-molecular-finding";
export type ReviewTier =
  | "review-first"
  | "possible-with-questions"
  | "lower-priority-or-conflicts";
export type AssessmentLifecycle =
  | "current"
  | "stale"
  | "reassessing"
  | "superseded"
  | "failed"
  | "legacy";

export interface PatientEvidence {
  id: string;
  kind: string;
  value: string;
  verification: EvidenceVerification;
  observedAt: string;
  precision: EvidencePrecision;
  provenance: string;
  contradiction: ContradictionState;
  permittedUse:
    | "trial-screening"
    | "eligibility-drafting"
    | "display-only"
    | "prohibited";
  /** Stable governed row identity. Present in patient-evidence-manifest/2. */
  sourceId?: string;
  /** Digest of the complete governed source row at manifest construction. */
  sourceDigest?: string;
  review?: {
    eventId: string;
    decision: "verify" | "reject" | "correct";
    reason: string;
    reviewedAt: string;
    reviewedBy: string;
    reviewerAuthority?: string;
    replacementKind?: string;
    replacementValue?: string;
  };
  /** Governs which decisions an otherwise unverified fact may influence. */
  evidenceAuthority?: EvidenceAuthority;
}

export interface PatientPreferences {
  travelOrigin?: {
    latitude: number;
    longitude: number;
    precision: "exact" | "postal" | "city" | "region" | "unknown";
  };
  maxTravelKm?: number;
  remote?: "preferred" | "acceptable" | "not-preferred" | "unknown";
  phases?: string[];
  modalities?: string[];
  maximumVisitBurden?: "low" | "medium" | "high" | "unknown";
  acceptsRandomization?: boolean | "unknown";
  acceptsPlacebo?: boolean | "unknown";
  treatmentGoals?: string[];
  recordedAt: string;
  source: "patient" | "caregiver" | "clinician";
}

export interface PatientSnapshot {
  id: string;
  patientId: string;
  createdAt: string;
  evidence: PatientEvidence[];
  preferences?: PatientPreferences;
  metadata?: {
    schemaVersion: 3 | 4;
    manifestPolicyVersion:
      | "patient-evidence-manifest/2"
      | "patient-evidence-manifest/3";
    manifestDigest: string;
    sources: Array<{ id: string; digest: string }>;
  };
}

export interface CoverageManifest {
  source: string;
  status: CoverageState;
  queries: string[];
  pagesFetched: number;
  recordsSeen: number;
  retainedRecords: number;
  retries: number;
  limits: string[];
  failures: string[];
  startedAt: string;
  completedAt?: string;
}

export interface DiseaseAnnotation {
  code?: string;
  label?: string;
  terminologyVersion: string;
  method: "curated" | "exact" | "model-assisted";
  state: "exact" | "broader" | "narrower" | "ambiguous" | "unmapped";
  evidence: string;
}

export interface Intervention {
  sourceName: string;
  type: string;
  modalities: string[];
  mechanisms: string[];
  targets: string[];
  combination: boolean;
  provenance: string;
}

export interface SiteContact {
  id?: string;
  role?: string;
  name?: string;
  email?: string;
  phone?: string;
  source: string;
  retrievedAt: string;
  checkedAt?: string;
}

export interface TrialSite {
  id: string;
  name: string;
  status: string;
  country?: string;
  region?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  precision: "exact" | "postal" | "city" | "region" | "country" | "unknown";
  remoteParticipation: RemoteParticipation;
  remoteEvidence?: string;
  contacts: SiteContact[];
  distanceKm?: number;
}

export interface DeterministicCriterionRule {
  factKind: string;
  operator: "contains" | "equals";
  value: string;
  comparisonVersion: string;
  approvedForVerifiedConflict: boolean;
  valueType: "coded-string";
  requiredPrecision: "exact";
  maximumEvidenceAgeDays: number;
  allowedProvenancePrefixes: string[];
}

export interface RegistryCriterion {
  id: string;
  kind: "inclusion" | "exclusion";
  text: string;
  logic: "all" | "any" | "compound";
  /** Exact registry-authored line before bullet normalization. */
  sourceText?: string;
  /** Stable section identity preserving protocol grouping. */
  groupId?: string;
  groupSourceText?: string;
  /** UTF-16 offsets in the owning version's rawEligibilityText, end exclusive. */
  sourceSpan?: { start: number; end: number };
  /** Registry-authored expression retained without clinical reinterpretation. */
  logicSourceText?: string;
  sequence?: number;
  assessmentScope?: "assessed" | "audit-only";
  deterministicRule?: DeterministicCriterionRule;
}

export interface RegistryVersion {
  id: string;
  source: string;
  sourceRecordId: string;
  title?: string;
  briefSummary?: string;
  detailedDescription?: string;
  sponsor?: string;
  clusterId?: string;
  linkedIdentifiers?: Array<{
    source: string;
    identifier: string;
    rationale: string;
  }>;
  payloadDigest: string;
  retrievedAt: string;
  sourceUpdatedAt?: string;
  freshness: RegistryFreshness;
  recruitmentStatus?: string;
  studyType?: string;
  primaryPurpose?: string;
  rawDiseaseTerms: string[];
  diseaseAnnotations: DiseaseAnnotation[];
  phases: string[];
  interventions: Intervention[];
  sites: TrialSite[];
  criteria: RegistryCriterion[];
  /** Exact registry-authored eligibility block, without trimming or rewriting. */
  rawEligibilityText?: string;
  sourceConflicts?: Array<{
    field: string;
    source: string;
    value: string;
  }>;
}

export interface CriterionFinding {
  criterionId: string;
  /** Exact registry-authored criterion, including source punctuation. */
  registryCriterionText?: string;
  /** Review wording kept distinct from the registry-authored criterion. */
  plainLanguageExplanation?: string;
  criterionText: string;
  criterionKind: "inclusion" | "exclusion" | "unspecified";
  state: FindingState;
  patientEvidenceRefs: string[];
  registryEvidenceRef: string;
  missingEvidence: string[];
  method: "deterministic" | "model-assisted" | "manual-review";
  methodVersion: string;
  /** Automatic model output remains informational until a clinician reviews it. */
  reviewState?: CriterionFindingReviewState;
  rationale?: string;
  promptVersion?: string;
}

export type EligibilityAssessmentCoverageState =
  | "not-requested"
  | "queued"
  | "processing"
  | "complete"
  | "partial"
  | "failed";

export interface CandidateEligibilityAssessment {
  policyVersion: "eligibility-assessment/1";
  status: EligibilityAssessmentCoverageState;
  assessedCriteria: number;
  totalCriteria: number;
  automaticSupportedCount: number;
  automaticPossibleExclusionCount: number;
  automaticUnknownCount: number;
  modelVersion?: string;
  promptVersion?: string;
  failureCodes?: string[];
  completedAt?: string;
}

export interface VerifiedConflict {
  criterionId: string;
  ruleVersion: string;
  patientEvidenceRefs: string[];
  registryEvidenceRef: string;
  explanation: string;
}

export interface OrderingFactor {
  factor: string;
  direction: "higher-first" | "lower-first";
  value: number | null;
  missingValueTreatment: "neutral" | "last" | "unknown";
  explanation: string;
}

export type ClinicalRelevanceStrength =
  | "exact-phenotype"
  | "source-exact-unmapped"
  | "verified-molecular-basket";

export interface ClinicalRelevanceRationale {
  policyVersion: "clinical-relevance/1" | "clinical-relevance/2";
  strength: ClinicalRelevanceStrength;
  summary: string;
  factors: Array<{
    kind:
      | "disease"
      | "subtype"
      | "stage"
      | "biomarker"
      | "mutation"
      | "exact-variant"
      | "treatment-history"
      | "intervention-scope";
    relationship: "exact" | "broader" | "narrower" | "ambiguous" | "unmapped";
    explanation: string;
    patientEvidenceRefs: string[];
    registryEvidenceRefs: string[];
    evidenceAuthority: EvidenceAuthority;
  }>;
  patientEvidenceRefs: string[];
  registryEvidenceRefs: string[];
}

export type ScreeningOutlookState =
  | "strong-apparent-fit"
  | "possible-fit-confirmation-needed"
  | "known-conflict";

export interface ScreeningOutlook {
  policyVersion: "screening-outlook/1" | "screening-outlook/2";
  state: ScreeningOutlookState;
  label:
    | "Strong apparent fit"
    | "Possible fit—confirmation needed"
    | "Known conflict";
  reasons: string[];
  confirmationNeeds: string[];
  patientEvidenceRefs: string[];
  registryEvidenceRefs: string[];
  coverage: {
    materialCriteria: number;
    assessedCriteria: number;
    unknownCriteria: number;
    completeParsing: boolean;
  };
}

export interface RecruitingSiteProximity {
  policyVersion: "site-proximity/1";
  status: "definitive" | "abstained";
  siteId?: string;
  siteName?: string;
  city?: string;
  region?: string;
  country?: string;
  distanceKm?: number;
  originPrecision: PatientPreferences["travelOrigin"] extends infer T
    ? T extends { precision: infer P }
      ? P
      : "unknown"
    : "unknown";
  sitePrecision?: TrialSite["precision"];
  freshness: RegistryFreshness;
  sourceUpdatedAt?: string;
  sourceEvidenceRefs: string[];
  remoteParticipation: RemoteParticipation;
  withinTravelPreference: boolean | null;
  limitation?: string;
  warning: string;
}

export type CandidatePortfolioStatus =
  | "featured"
  | "deferred-similar"
  | "excluded-known-conflict";

export interface TrialCandidate {
  id: string;
  clusterId: string;
  registryVersionId: string;
  source: string;
  sourceRecordId: string;
  title: string;
  /** Persisted heuristic score from the source artifact, when supplied. */
  relevanceScore?: number;
  reviewTier: ReviewTier;
  tierReasons: string[];
  orderingFactors: OrderingFactor[];
  criterionFindings: CriterionFinding[];
  verifiedConflicts: VerifiedConflict[];
  interventions: Intervention[];
  phases: string[];
  sites: TrialSite[];
  freshness: RegistryFreshness;
  featured: boolean;
  accountingState:
    | "featured"
    | "retained"
    | "deferred"
    | "unresolved"
    | "excluded";
  accountingReason: string;
  eligibilityAssessment?: CandidateEligibilityAssessment;
  /** Present only in the three-answer assessment contract. */
  clinicalRelevance?: ClinicalRelevanceRationale;
  /** Present only in the three-answer assessment contract. */
  screeningOutlook?: ScreeningOutlook;
  /** Present only in the three-answer assessment contract. */
  recruitingSiteProximity?: RecruitingSiteProximity;
  canonicalRank?: number;
  rankingReasons?: string[];
  portfolioStatus?: CandidatePortfolioStatus;
}

export interface AssessmentPolicyVersions {
  conflict: string;
  ranking: string;
  portfolio: string;
  terminology: string;
  discovery?: "discovery-fit/1" | "discovery-fit/2" | "discovery-fit/3";
  patientEvidence?:
    | "patient-evidence-manifest/2"
    | "patient-evidence-manifest/3";
  studyScope?: "oncology-study-scope/1";
  eligibilityParser?: "eligibility-parser/2";
  eligibilityAssessment?: "eligibility-assessment/1";
  clinicalRelevance?: "clinical-relevance/1" | "clinical-relevance/2";
  screeningOutlook?: "screening-outlook/1" | "screening-outlook/2";
  siteProximity?: "site-proximity/1";
  model?: string;
}

export type DiscoveryFitFactorName =
  | "disease"
  | "subtype"
  | "biomarker"
  | "mutation"
  | "exact-variant"
  | "stage"
  | "therapy-theme"
  | "status";

export interface DiscoveryFitFactor {
  factor: DiscoveryFitFactorName;
  score: number;
  evidenceRefs: string[];
}

export type DiscoveryFitOutcome =
  | "retained"
  | "deferred"
  | "override-retained"
  | "scope-excluded";

export interface DiscoveryDecision {
  registryVersionId: string;
  sourceRecordId: string;
  policyVersion: "discovery-fit/1" | "discovery-fit/2" | "discovery-fit/3";
  score: number;
  factors: DiscoveryFitFactor[];
  outcome: DiscoveryFitOutcome;
  reasons: string[];
  laneProvenance: string[];
  payloadDigest: string;
  basketOverride: boolean;
  studyScope?:
    | "cancer-directed-treatment"
    | "supportive-or-procedural"
    | "diagnostic-or-screening"
    | "unclear";
  scopeReasons?: string[];
  scopePolicyVersion?: "oncology-study-scope/1";
  registryEvidenceRefs?: string[];
}

export interface DiscoveryCoverageCounts {
  discovered: number;
  scopeExcluded: number;
  assessed: number;
  deferred: number;
  overrideRetained: number;
}

export interface TrialCandidateAssessment {
  id: string;
  supersedesAssessmentId?: string;
  patientId: string;
  snapshotId: string;
  createdAt: string;
  contractVersion: string;
  lifecycle: AssessmentLifecycle;
  policyVersions: AssessmentPolicyVersions;
  patientSnapshot: PatientSnapshot;
  registryVersions: RegistryVersion[];
  registryVersionIds: string[];
  coverage: CoverageManifest[];
  candidates: TrialCandidate[];
  portfolio: TrialCandidate[];
  sourceWarnings: string[];
  generatedBy: "deterministic" | "model-assisted" | "mixed";
  discoveryCoverage?: DiscoveryCoverageCounts;
  discoveryDecisions?: DiscoveryDecision[];
  discoveredRegistryVersions?: RegistryVersion[];
}

export interface TrialAssessmentJobInput {
  assessmentId: string;
  createdAt: string;
  contractVersion: string;
  policyVersions: AssessmentPolicyVersions;
  snapshot: PatientSnapshot;
  sources: CoverageManifest[];
  registryVersions: RegistryVersion[];
  /** Private ranking/2 input. Never copied into patient-facing factors. */
  discoveryFitScoresByRegistryVersion?: Record<string, number>;
  modelAssessment?: {
    modelVersion: string;
    promptVersion?: string;
    outputsByRegistryVersion: Record<
      string,
      Array<{
        criterionId: string;
        state: FindingState;
        patientEvidenceRefs: string[];
        registryEvidenceRef: string;
        rationale?: string;
        reviewState?: CriterionFindingReviewState;
      }> | null
    >;
  };
}

export type AssessmentAudience =
  | "patient"
  | "managed-patient"
  | "caregiver"
  | "clinician"
  | "support"
  | "print"
  | "export";

export interface PresentationAccess {
  audience: AssessmentAudience;
  patientId: string;
  canViewSensitiveEvidence: boolean;
  canAppendDisposition: boolean;
  canViewDiscoveryAudit?: boolean;
}

export interface CandidatePresentation {
  id: string;
  clusterId: string;
  registryVersionId: string;
  title: string;
  nctId: string;
  sourceUrl: string | null;
  relevanceScore: number | null;
  /** True when clinical findings exist but are intentionally withheld. */
  clinicalReviewWithheld?: boolean;
  /** V4 non-clinical surface containing only the governed safe summary. */
  summaryOnly?: boolean;
  registryUpdatedAt: string | null;
  sourceLabel: string;
  briefSummary?: string | null;
  detailedDescription?: string | null;
  sponsor?: string | null;
  travelInformation?: string[];
  reviewTier: ReviewTier | null;
  tierReasons: string[];
  unknowns: string[];
  conflicts: string[];
  criterionFindings: CriterionFinding[];
  orderingFactors: OrderingFactor[];
  interventions: Intervention[];
  phases: string[];
  sites: TrialSite[];
  freshness: RegistryFreshness;
  featured: boolean;
  accountingState: TrialCandidate["accountingState"];
  accountingReason: string;
  safeNextAction: string;
  patientSummary?: {
    intervention: string;
    sponsor: string | null;
    studyIntent: string;
    assessmentCoverage: EligibilityAssessmentCoverageState;
    supportedCount: number;
    possibleExclusionCount: number;
    questionsCount: number;
    reviewQuestions: string[];
  };
  clinicalRelevance?: ClinicalRelevanceRationale;
  screeningOutlook?: ScreeningOutlook;
  recruitingSiteProximity?: RecruitingSiteProximity;
  canonicalRank?: number;
  rankingReasons?: string[];
  portfolioStatus?: CandidatePortfolioStatus;
}

export interface AssessmentPresentation {
  assessmentId: string;
  patientId: string;
  contractVersion: string;
  lifecycle: AssessmentLifecycle;
  snapshotId: string;
  snapshotCreatedAt: string;
  audience: AssessmentAudience;
  safetyNotice: string;
  coverageSummary: string;
  sourceWarnings: string[];
  discoveryCoverage?: DiscoveryCoverageCounts | null;
  discoveryAudit?: DiscoveryDecision[];
  portfolio: CandidatePresentation[];
  candidatePage: CandidatePresentationPage;
  actions: AssessmentPresentationAction[];
  reviewHistory: Array<{
    id: string;
    candidateId: string | null;
    eventType: "disposition" | "evidence-correction";
    disposition: string;
    reason: string;
    correctionSummary: string | null;
    createdAt: string;
  }>;
  sensitiveEvidence?: {
    patientEvidence: PatientEvidence[];
    registryVersions: RegistryVersion[];
    patientManifestDigest?: string;
  };
}

export type AssessmentPresentationAction =
  | "view-candidate"
  | "request-reassessment"
  | "create-discussion-packet"
  | "create-client-discussion-packet"
  | "shortlist-candidate"
  | "append-review-disposition"
  | "view-patient-evidence";

export interface CandidatePresentationPage {
  items: CandidatePresentation[];
  total: number;
  nextCursor: string | null;
}
