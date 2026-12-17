export const MANUAL_REVIEW_REASONS = [
  "extraction_error",
  "empty_structured_results",
  "empty_structured_results_with_prior_data",
  "missing_clinical_dates",
  "unresolved_lab_results",
  "missing_extraction_api_key",
  "phi_ai_processing_not_approved",
] as const;

export type ManualReviewReason = (typeof MANUAL_REVIEW_REASONS)[number];

export type ManualReviewMetadata = {
  schemaVersion: 1;
  needsManualReview: boolean;
  manualReviewReason: ManualReviewReason;
  manualReviewDetail?: string;
};

export function createManualReviewMetadata(
  manualReviewReason: ManualReviewReason,
  manualReviewDetail?: string,
): ManualReviewMetadata {
  const detail = manualReviewDetail?.trim().slice(0, 500);

  return {
    schemaVersion: 1,
    needsManualReview: true,
    manualReviewReason,
    ...(detail ? { manualReviewDetail: detail } : {}),
  };
}
