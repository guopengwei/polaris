import type { StructuredExtractionResult } from "./structured-extraction";

// Guided edits are patches. Render the entire accepted edition, including
// unchanged rows, never the independent source transcript or model notes.
export function reviewNarrative(
  entities: StructuredExtractionResult["entities"],
  rows: Pick<StructuredExtractionResult, "labResults" | "timelineEvents">,
) {
  const lines = [
    ...entities.diagnoses.map((value) => `Diagnosis: ${value}`),
    ...entities.treatments.map((value) => `Treatment: ${value}`),
    ...entities.medications.map((value) => `Medication: ${value}`),
    ...rows.labResults.map((row) => {
      const value = row.unit ? `${row.value} ${row.unit}` : row.value;
      const date = row.observedAtSource === "upload_date" ? "" : row.observedAt;
      const label = [row.name, row.sourcePanel].filter(Boolean).join(" · ");
      const evidence = row.abnormalFlag ? " [source flagged]" : "";
      return `${label}: ${value}${date ? ` (${date})` : ""}${evidence}`;
    }),
    ...rows.timelineEvents.map((row) => {
      const date = row.eventDateSource === "upload_date" ? "" : row.eventDate;
      return [date, row.eventType, row.title, row.description]
        .filter(Boolean)
        .join(" · ");
    }),
  ];
  return lines.length ? lines.join("\n\n") : "No accepted clinical facts.";
}
