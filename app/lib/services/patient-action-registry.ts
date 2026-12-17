import type {
  CaseRefreshReviewReason,
  CaseRefreshWorkType,
  ClinicalReviewKind,
} from "~/lib/case-refresh/types";
import type { ManualReviewReason } from "~/lib/documents/manual-review";
import type { PatientActionKind } from "~/lib/patient-actions";

export const REVIEW_HANDLERS = {
  condition_ambiguity: "condition",
  missing_condition_evidence: "condition",
  document_review: "document",
  exhausted_trial_assessment: "failure",
  migration_ambiguity: "historical",
} satisfies Record<ClinicalReviewKind, PatientActionKind>;
export const DOCUMENT_HANDLERS = {
  extraction_error: "document",
  empty_structured_results: "document",
  empty_structured_results_with_prior_data: "document",
  missing_clinical_dates: "document",
  unresolved_lab_results: "document",
  missing_extraction_api_key: "configuration",
  phi_ai_processing_not_approved: "configuration",
} satisfies Record<ManualReviewReason, PatientActionKind>;
export const BLOCKER_HANDLERS = {
  guideline_selection_required: "guideline",
  guideline_analysis_missing: "dependency",
  molecular_tumor_board_sources_missing: "document",
  molecular_tumor_board_sources_unreadable: "dependency",
  prerequisite_failed: "dependency",
  missing_condition_evidence: "condition",
  condition_ambiguity: "condition",
  payment_required: "credits",
  unauthorized: "access",
  consent_required: "consent",
  case_refresh_workload_queue_missing: "configuration",
  case_refresh_release_contract_missing: "configuration",
} satisfies Record<
  | CaseRefreshReviewReason
  | "prerequisite_failed"
  | "missing_condition_evidence"
  | "condition_ambiguity"
  | "payment_required"
  | "unauthorized"
  | "consent_required"
  | "case_refresh_workload_queue_missing"
  | "case_refresh_release_contract_missing",
  PatientActionKind
>;
export function reviewHandler(
  kind: ClinicalReviewKind,
  reason: string | null,
): PatientActionKind {
  return reason && reason in BLOCKER_HANDLERS
    ? BLOCKER_HANDLERS[reason as keyof typeof BLOCKER_HANDLERS]
    : REVIEW_HANDLERS[kind];
}

export const RECOVERY_HANDLERS = {
  guideline_recommendation: "canonical_replacement",
  guideline_analysis: "canonical_replacement",
  second_opinion: "canonical_replacement",
  trial_candidate_assessment: "canonical_replacement",
  molecular_tumor_board: "canonical_replacement",
} satisfies Record<CaseRefreshWorkType, "canonical_replacement">;
