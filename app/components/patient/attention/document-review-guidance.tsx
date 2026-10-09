import type { AttentionCopy } from "~/lib/i18n/attention-copy";
import type { PatientAction } from "~/lib/patient-actions";

export function documentReviewExplanation(
  issue: PatientAction,
  copy: AttentionCopy,
) {
  switch (issue.reasonCode) {
    case "missing_clinical_dates":
      return copy.dateReviewExplanation;
    case "empty_structured_results":
    case "empty_structured_results_with_prior_data":
      return copy.emptyReviewExplanation;
    case "extraction_error":
      return copy.extractionReviewExplanation;
    case "missing_extraction_api_key":
      return copy.operations;
    case "phi_ai_processing_not_approved":
      return copy.recordReviewExplanation;
    default:
      return copy.recordReviewExplanation;
  }
}

export function DocumentReviewGuidance({
  issue,
  copy,
}: {
  issue: PatientAction;
  copy: AttentionCopy;
}) {
  if (!issue.id.startsWith("document:")) return null;
  return (
    <section className="space-y-2 rounded-lg border bg-muted/40 p-4 text-sm">
      {issue.sourceDocumentTitle && (
        <h2 className="break-words font-semibold">
          {issue.sourceDocumentTitle}
        </h2>
      )}
      <p>{documentReviewExplanation(issue, copy)}</p>
    </section>
  );
}
