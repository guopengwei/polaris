import { parseLocaleAwareFiniteNumber } from "~/lib/clinical/number-parser";
import type { GeminiStructuredLabResultEntry } from "./structured-extraction-schema";

export type LabOccurrence = {
  chunk: number;
  section: "labResults" | "biomarkers";
  index: number;
  raw: unknown;
  candidateIndex?: number;
  disposition:
    | "accepted"
    | "filtered"
    | "missing_date"
    | "invalid_row"
    | "unresolved_value";
  observation?: LabObservation;
};

type LabObservation =
  | {
      kind: "numeric";
      numericValue: number;
      unit: string;
      referenceMin?: number;
      referenceMax?: number;
    }
  | {
      kind: "bound";
      operator: string;
      numericValue: number;
      text: string;
      unit?: string;
    }
  | { kind: "qualitative"; text: string };

// The provider may supply a canonical JSON number or the printed source
// token. No report locale is attested, so accept a textual number only
// when decimal conventions agree. Never use the UI language as evidence.
function sourceNumber(input: unknown): number | null {
  if (typeof input === "number") return Number.isFinite(input) ? input : null;
  if (typeof input !== "string" || !input.trim()) return null;
  const token = input.trim();
  if (!/\p{Number}/u.test(token)) return null;
  // Fast path for the common case. A single separator followed by
  // exactly three digits can be a grouping mark instead of a decimal.
  if (/^[+-]?\d{1,3}[.,]\d{3}(?:[eE][+-]?\d+)?$/u.test(token)) return null;
  if (/^[+-]?\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?$/u.test(token)) {
    const number = Number(token.replace(",", "."));
    return Number.isFinite(number) ? number : null;
  }
  if (/^\p{L}/u.test(token)) return null;
  const candidates = new Set<number>();
  for (const locale of ["en-US", "de-DE", "fr-FR", "ar-EG"]) {
    const value = parseLocaleAwareFiniteNumber(input, locale);
    if (value !== null) candidates.add(value);
  }
  return candidates.size === 1 ? (Array.from(candidates)[0] ?? null) : null;
}

export function parseLabObservation(
  row: GeminiStructuredLabResultEntry,
): LabObservation | null {
  const explicit = row.qualitativeValue?.trim();
  const token = typeof row.value === "string" ? row.value.trim() : row.value;
  const unit = row.unit?.trim();
  if (explicit && token != null && token !== "" && explicit !== token)
    return null;
  const value = explicit || token;
  if (value == null || value === "") return null;
  const match =
    typeof value === "string" ? /^(<=|>=|[<>≤≥=])\s*(.*)$/u.exec(value) : null;
  if (row.operator && row.comparator && row.operator !== row.comparator)
    return null;
  const qualifier = row.comparator ?? row.operator;
  if (match && qualifier && match[1] !== qualifier) return null;
  const operator = match?.[1] ?? qualifier;
  const number = sourceNumber(match?.[2] ?? value);
  if (operator && operator !== "=") {
    if (number === null) return null;
    // Store as non-quantitative for consumers that only understand point
    // estimates. The comparison and exact boundary remain in the provenance.
    const text = match ? String(value) : operator + value;
    return {
      kind: "bound",
      operator,
      numericValue: number,
      text,
      unit,
    };
  }
  if (number !== null && !explicit) {
    if (!unit) return null;
    const low = sourceNumber(row.referenceMin);
    const high = sourceNumber(row.referenceMax);
    if (
      (row.referenceMin != null && low === null) ||
      (row.referenceMax != null && high === null) ||
      (low !== null && high !== null && low > high)
    )
      return null;
    return {
      kind: "numeric",
      numericValue: number,
      unit,
      referenceMin: low ?? undefined,
      referenceMax: high ?? undefined,
    };
  }
  if (operator || typeof value !== "string") return null;
  // Keep digit-bearing findings (e.g. "Positive (3+)", "p.V600E")
  // but quarantine malformed numbers and partial unit parses such as 45mg.
  if (
    (!explicit || /^[+.,0-9eE-]+$/u.test(value)) &&
    /\p{Number}/u.test(value) &&
    !/^[+-]?\p{Number}+(?:[.,]\p{Number}+)?(?:%|\+)$/u.test(value) &&
    !/^\p{Letter}/u.test(value)
  )
    return null;
  return { kind: "qualitative", text: value };
}

export function needsLabReview(result: {
  labOccurrences?: LabOccurrence[];
}): boolean {
  return (
    result.labOccurrences?.some(
      ({ disposition }) =>
        disposition === "invalid_row" || disposition === "unresolved_value",
    ) ?? false
  );
}
