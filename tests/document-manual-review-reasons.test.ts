import { describe, expect, it } from "vitest";

import {
  createManualReviewMetadata,
  MANUAL_REVIEW_REASONS,
} from "~/lib/documents/manual-review";

describe("manual review metadata", () => {
  it("keeps reason values stable for worker analytics", () => {
    expect(MANUAL_REVIEW_REASONS).toEqual([
      "extraction_error",
      "empty_structured_results",
      "empty_structured_results_with_prior_data",
      "missing_clinical_dates",
      "unresolved_lab_results",
      "missing_extraction_api_key",
      "phi_ai_processing_not_approved",
    ]);
  });

  it("records a bounded reason detail", () => {
    const metadata = createManualReviewMetadata(
      "extraction_error",
      `${" ".repeat(2)}OCR failed${"x".repeat(600)}`,
    );

    expect(metadata.schemaVersion).toBe(1);
    expect(metadata.needsManualReview).toBe(true);
    expect(metadata.manualReviewReason).toBe("extraction_error");
    expect(metadata.manualReviewDetail?.length).toBe(500);
    expect(metadata.manualReviewDetail?.startsWith("OCR failed")).toBe(true);
  });
});
