import type { biomarkerResults } from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";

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

export function buildMarkdownTable(
  headers: string[],
  rows: string[][],
  options?: { emptyCellFallback?: string },
): string[] {
  if (rows.length === 0) {
    return [];
  }
  const emptyCellFallback =
    options?.emptyCellFallback ??
    en.common.patientContextSnapshot.defaults.dash;
  const normalizedHeaders = headers.map((header) =>
    sanitizeMarkdownText(header),
  );
  const tableLines = [
    `| ${normalizedHeaders.join(" | ")} |`,
    `| ${normalizedHeaders.map(() => "---").join(" | ")} |`,
  ];
  rows.forEach((row) => {
    const normalizedRow = row.map(
      (cell) => sanitizeMarkdownText(cell ?? "") || emptyCellFallback,
    );
    tableLines.push(`| ${normalizedRow.join(" | ")} |`);
  });
  return tableLines;
}

export function sanitizeMarkdownText(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  return value
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatSnapshotDate(
  value: Date | string | number | null,
): string | null {
  if (value == null) {
    return null;
  }
  const date =
    value instanceof Date
      ? value
      : typeof value === "number"
        ? new Date(value)
        : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
    return null;
  }
  return date.toISOString().slice(0, 10);
}

export function truncateForSnapshot(
  value: string | null | undefined,
  max = 300,
): string {
  const text = sanitizeMarkdownText(value ?? "");
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 3)}...`;
}

export function smartTruncateSummary(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const notice =
    "\n\nINCOMPLETE CONTEXT: rows or narrative summaries omitted by the context budget. Consult the source manifest; abstain from conclusions requiring omitted evidence.";
  const sections = text.split(/(?=^## )/mu);
  const kept: string[] = [];
  let remaining = maxChars - notice.length;
  for (const section of sections) {
    const lines = section.trim().split("\n");
    const heading = lines[0] ?? "";
    const body: string[] = [];
    let size = heading.length + 2;
    for (const line of lines.slice(1)) {
      if (size + line.length + 1 > remaining) break;
      body.push(line);
      size += line.length + 1;
    }
    // Never leave an empty heading or a table header without a data row.
    const substantive = body.filter((line) => line.trim());
    if (
      lines.length > 1 &&
      (!substantive.length ||
        (substantive[0]?.startsWith("|") && substantive.length < 3))
    )
      continue;
    if (size > remaining) continue;
    kept.push([heading, ...body].join("\n"));
    remaining -= size;
  }
  return kept.join("\n\n") + notice;
}
