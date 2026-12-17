import { needsLabReview } from "./lab-observation";
import type { StructuredExtractionResult } from "./structured-extraction";

// The publication boundary is the same for regular, recovered and assisted
// extracts. Staging the candidates must not turn them into active evidence.
export function extractionHold(result: StructuredExtractionResult) {
  if (needsLabReview(result)) {
    return {
      reason: "unresolved_lab_results",
      detail:
        "Review the source: one or more lab rows had invalid or ambiguous values.",
    } as const;
  }
  if (
    result.dateReview?.omittedLabResultsMissingDate > 0 ||
    result.dateReview?.omittedTimelineEventsMissingDate > 0 ||
    result.labOccurrences?.some((row) => row.disposition === "missing_date") ||
    result.undatedEvents?.length
  ) {
    return {
      reason: "missing_clinical_dates",
      detail:
        "One or more clinical observations had no source-supported date; upload time was not substituted.",
    } as const;
  }
  if (
    !result.entities.diagnoses.length &&
    !result.entities.treatments.length &&
    !result.entities.medications.length &&
    !result.labResults.length &&
    !result.biomarkers.length &&
    !result.timelineEvents.length
  ) {
    return {
      reason: "empty_structured_results",
      detail:
        "Structured extraction returned no validated facts; the document was not published as ready.",
    } as const;
  }
  return null;
}
