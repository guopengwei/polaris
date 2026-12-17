export const CASE_REFRESH_WORK_TYPES = [
  "guideline_recommendation",
  "guideline_analysis",
  "second_opinion",
  "trial_candidate_assessment",
  "molecular_tumor_board",
] as const;

export type CaseRefreshWorkType = (typeof CASE_REFRESH_WORK_TYPES)[number];

export const CASE_REFRESH_REVIEW_REASONS = [
  "guideline_selection_required",
  "guideline_analysis_missing",
  "missing_condition_evidence",
  "molecular_tumor_board_sources_missing",
  "molecular_tumor_board_sources_unreadable",
] as const;
export type CaseRefreshReviewReason =
  (typeof CASE_REFRESH_REVIEW_REASONS)[number];

export type CaseRefreshTrigger =
  | "user_request"
  | "document_change"
  | "release_change"
  | "operator"
  | "clinical_rework";

export type CaseRefreshStatus =
  | "planned"
  | "waiting_for_review"
  | "queued"
  | "running"
  | "completed"
  | "partial"
  | "failed"
  | "excluded"
  | "canceled";

export type RefreshItemStatus =
  | "planned"
  | "blocked"
  | "admitted"
  | "queued"
  | "running"
  | "retrying"
  | "completed"
  | "not_applicable"
  | "review_required"
  | "failed"
  | "excluded"
  | "canceled";

export type AnalysisCurrentness =
  | "current"
  | "refreshing"
  | "stale"
  | "review_required"
  | "failed"
  | "not_applicable"
  | "excluded"
  | "not_started";

export type ClinicalReviewKind =
  | "condition_ambiguity"
  | "missing_condition_evidence"
  | "document_review"
  | "exhausted_trial_assessment"
  | "migration_ambiguity";

export type FailureCategory =
  | "input"
  | "authorization"
  | "capacity"
  | "provider"
  | "validation"
  | "storage"
  | "dispatch"
  | "orchestration";

export type PhiSafeFailure = {
  category: FailureCategory;
  code: string;
  phase: string;
  retryable: boolean;
  attempt: number;
  diagnosticFingerprint: string;
};

export type RequestCaseRefreshCommand = {
  patientId: string;
  trigger: CaseRefreshTrigger;
  actorId: string | null;
  billingOwnerId: string;
  idempotencyKey: string;
  snapshotId?: string;
  releaseSetId?: string;
  activationRevision?: number;
  requestedFamilies?: readonly CaseRefreshWorkType[];
  reasonCode?: string;
};

export type CaseRefreshReceipt = {
  refreshId: string;
  patientId: string;
  snapshotId: string;
  releaseSetId: string;
  status: CaseRefreshStatus;
  revision: number;
  itemCount: number;
};

export type CaseRefreshItemView = {
  id: string;
  sequence: number;
  workType: CaseRefreshWorkType;
  status: RefreshItemStatus;
  canonicalJobId: string | null;
  resultArtifactId: string | null;
  terminalReason: string | null;
  failure: PhiSafeFailure | null;
  revision: number;
};

export type CaseRefreshView = CaseRefreshReceipt & {
  trigger: CaseRefreshTrigger;
  actorId: string | null;
  billingOwnerId: string;
  policyVersion: string;
  reasonCode: string | null;
  items: CaseRefreshItemView[];
  dependencies: Array<{
    itemId: string;
    prerequisiteItemId: string;
  }>;
  createdAt: string;
  updatedAt: string;
};

export type PatientAnalysisFamilyState = {
  reportFamily: string;
  currentness: AnalysisCurrentness;
  artifactId: string | null;
  refreshId: string | null;
  refreshItemId: string | null;
  snapshotId: string | null;
  releaseSetId: string | null;
  reasonCode: string | null;
  generatedAt: string | null;
  updatedAt: string;
};

export type PatientAnalysisState = {
  patientId: string;
  currentSnapshotId: string | null;
  activeReleaseSetId: string | null;
  families: PatientAnalysisFamilyState[];
};

export type ResolveClinicalReviewCommand = {
  taskId: string;
  actorId: string;
  expectedRevision: number;
  reason: string;
  action: "resolve" | "exclude" | "reopen";
  resolutionCode?: string;
  resolution?: string;
  freshSession: boolean;
};

export type ClinicalReviewReceipt = {
  taskId: string;
  status: "open" | "resolved" | "excluded";
  revision: number;
  refreshId: string | null;
  refreshItemId: string | null;
};

export type SnapshotChangedV1 = {
  version: 1;
  type: "snapshot_changed";
  eventId: string;
  patientId: string;
  previousSnapshotId: string | null;
  currentSnapshotId: string;
  changedInsightIds: string[];
  occurredAt: number;
};

export type CanonicalJobTransitionV2 = {
  version: 2;
  type: "canonical_job_transition";
  eventId: string;
  refreshItemId: string;
  canonicalJobId: string;
  state:
    | "queued"
    | "running"
    | "retrying"
    | "completed"
    | "failed"
    | "canceled";
  resultArtifactId?: string;
  failureCode?: string;
  occurredAt: number;
};

export type CaseRefreshQueueMessage =
  | SnapshotChangedV1
  | CanonicalJobTransitionV2
  | {
      version: 1;
      type: "refresh_requested";
      eventId: string;
      refreshId: string;
      occurredAt: number;
    }
  | {
      version: 1;
      type: "history_backfill";
      eventId: string;
      cohortId: string;
      occurredAt: number;
    }
  | {
      version: 1;
      type: "release_activated";
      eventId: string;
      releaseSetId: string;
      previousReleaseSetId: string | null;
      occurredAt: number;
    };
