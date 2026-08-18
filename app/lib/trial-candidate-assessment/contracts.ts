export const TRIAL_CANDIDATE_ASSESSMENT_CONTRACT =
  "trial-candidate-assessment/1" as const;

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
  permittedUse: "trial-screening" | "display-only" | "prohibited";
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
  /** Registry-authored expression retained without clinical reinterpretation. */
  logicSourceText?: string;
  sequence?: number;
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
  rawDiseaseTerms: string[];
  diseaseAnnotations: DiseaseAnnotation[];
  phases: string[];
  interventions: Intervention[];
  sites: TrialSite[];
  criteria: RegistryCriterion[];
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
}

export interface AssessmentPolicyVersions {
  conflict: string;
  ranking: string;
  portfolio: string;
  terminology: string;
  model?: string;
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
}

export interface TrialAssessmentJobInput {
  assessmentId: string;
  createdAt: string;
  contractVersion: string;
  policyVersions: AssessmentPolicyVersions;
  snapshot: PatientSnapshot;
  sources: CoverageManifest[];
  registryVersions: RegistryVersion[];
  modelAssessment?: {
    modelVersion: string;
    outputsByRegistryVersion: Record<
      string,
      Array<{
        criterionId: string;
        state: FindingState;
        patientEvidenceRefs: string[];
        registryEvidenceRef: string;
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
}

export interface CandidatePresentation {
  id: string;
  clusterId: string;
  registryVersionId: string;
  title: string;
  nctId: string;
  sourceUrl: string | null;
  relevanceScore: number | null;
  registryUpdatedAt: string | null;
  sourceLabel: string;
  briefSummary?: string | null;
  detailedDescription?: string | null;
  sponsor?: string | null;
  travelInformation?: string[];
  reviewTier: ReviewTier;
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
