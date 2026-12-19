import {
  assessLabResult,
  classifyLabResult,
  isOutsideRangeAssessment,
} from "../clinical/lab-results";
import type { parseRecordLabs } from "./record-lab-parser";

export type Lab = Omit<
  ReturnType<typeof parseRecordLabs>[number],
  "quote" | "start" | "end" | "uncertain"
> & {
  id: string;
  origin: "manual" | "automatic" | "gemini";
  panel: string | null;
  decision?: string;
  report?: string;
  automatic?: boolean;
  dateKind?: "report" | "exam" | "source" | "received";
  quote?: string;
  start?: number;
  end?: number;
  uncertain?: boolean;
};
export function assessment(row: Lab) {
  return row.uncertain || row.kind !== "numeric"
    ? "not_assessed"
    : assessLabResult({
        resultType: row.kind,
        value: row.value,
        referenceMin: row.low,
        referenceMax: row.high,
      });
}
export function flagged(row: Lab) {
  return !!row.flag || isOutsideRangeAssessment(assessment(row));
}
export function labSeries(labs: Lab[]) {
  const groups = new Map<string, Lab[]>();
  for (const row of labs) {
    const key = JSON.stringify([row.normalized, row.kind, row.unit, row.panel]);
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  return Array.from(groups, ([key, rows]) => {
    rows.sort(
      (a, b) =>
        (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id),
    );
    const first = rows[0]!;
    const classification = classifyLabResult({
      name: first.name,
      resultType: first.kind === "numeric" ? "numeric" : "qualitative",
      unit: first.unit,
    });
    const days = new Map<string, Lab>();
    let conflict = false;
    for (const row of rows) {
      if (!row.date || row.uncertain || row.kind !== "numeric") continue;
      const other = days.get(row.date);
      if (other && other.value !== row.value) conflict = true;
      days.set(row.date, row);
    }
    const points =
      conflict || days.size < 2 ? [] : [...days.values()].reverse();
    const low = points[0]?.low;
    const high = points[0]?.high;
    const band =
      low != null &&
      high != null &&
      rows.every(
        (r) => !days.has(r.date ?? "") || (r.low === low && r.high === high),
      )
        ? { low, high }
        : null;
    const attention = rows.some(flagged);
    const section =
      attention || conflict
        ? 0
        : classification.category === "cancer_biomarker" ||
            classification.relevanceReasons.includes("oncology_relevant")
          ? 1
          : classification.category !== "other_relevant"
            ? 2
            : 3;
    return { key, first, rows, attention, section, points, band, conflict };
  }).sort((a, b) => a.section - b.section || a.key.localeCompare(b.key));
}
export type Series = ReturnType<typeof labSeries>[number];
