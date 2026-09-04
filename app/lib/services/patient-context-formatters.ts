import type { biomarkerResults } from "~/lib/database/schema";

export function describeBiomarkerValue(
  row: typeof biomarkerResults.$inferSelect,
  notReported: string,
): string {
  if (row.resultType === "qualitative") {
    const value = row.stringValue?.trim() || notReported;
    if (value === notReported) return value;
    const unit = row.unit?.trim();
    return unit ? `${value} ${unit}` : value;
  }
  if (typeof row.value === "number" && Number.isFinite(row.value)) {
    const unit = row.unit?.trim() ? ` ${row.unit.trim()}` : "";
    return `${row.value}${unit}`;
  }
  return row.stringValue?.trim() || notReported;
}

export function formatObservedDate(
  value: string | null,
  unknownDate: string,
): string {
  if (!value) return unknownDate;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed)
    ? value
    : new Date(parsed).toISOString().slice(0, 10);
}
