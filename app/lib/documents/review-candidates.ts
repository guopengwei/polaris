import type { LabOccurrence } from "./lab-observation";
import type { StructuredExtractionResult } from "./structured-extraction";

// Stored only in the extraction history of a held source. There are no
// active lab, timeline or entity writes until a reviewer accepts the record.
export function stageReviewCandidates(result: StructuredExtractionResult) {
  return {
    version: 1 as const,
    entities: result.entities,
    labResults: result.labResults,
    timelineEvents: result.timelineEvents,
    undatedEvents: result.undatedEvents,
  };
}
export type ReviewCandidates = ReturnType<typeof stageReviewCandidates>;

export function occurrenceId(row: LabOccurrence) {
  return [row.chunk, row.section, row.index].join(":");
}

export function unresolvedLabRows(occurrences: LabOccurrence[]) {
  return occurrences
    .filter((row) =>
      ["invalid_row", "unresolved_value", "missing_date"].includes(
        row.disposition,
      ),
    )
    .map((row) => ({
      id: occurrenceId(row),
      disposition: row.disposition,
      // Render plain text only; never forward arbitrary keys into form state.
      text: (JSON.stringify(row.raw) ?? "").slice(0, 1000),
    }));
}
export type UnresolvedLabRow = ReturnType<typeof unresolvedLabRows>[number];
