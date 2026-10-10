import { formatIsoDate } from "~/lib/clinical/date-utils";
import { parseInternationalDate } from "~/lib/clinical/international-date-parser";
import type {
  DateFallback,
  DateFallbackInput,
  DateProvenance,
} from "./structured-extraction";
export function normaliseFallbackDate(
  value: DateFallbackInput | undefined,
): DateProvenance | null {
  if (isDateFallback(value)) {
    const parsed = normaliseDateLike(value.value);
    if (!parsed) return null;
    return {
      value: parsed,
      source: value.source,
      confidence:
        value.source === "manual"
          ? "high"
          : value.source === "title_date"
            ? "medium"
            : "low",
      note:
        value.source === "manual"
          ? "Date explicitly confirmed for undated observations."
          : value.source === "title_date"
            ? "Date came from the document title or filename metadata."
            : "Date is the upload date and may not be the clinical event date.",
    };
  }

  const parsed = normaliseDateLike(value);
  if (!parsed) return null;
  return {
    value: parsed,
    source: "legacy_unknown",
    confidence: "unknown",
    note: "Date came from a legacy fallback without source provenance.",
  };
}

export function normaliseDateLike(value: unknown): string | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return formatIsoDate(value);
  }
  if (typeof value === "number") {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return formatIsoDate(date);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = parseInternationalDate(trimmed);
    if (parsed) return parsed;
  }
  return null;
}

function isDateFallback(value: unknown): value is DateFallback {
  if (value === null || typeof value !== "object" || value instanceof Date) {
    return false;
  }
  const candidate = value as Partial<DateFallback>;
  return (
    typeof candidate.value === "string" &&
    (candidate.source === "title_date" ||
      candidate.source === "upload_date" ||
      candidate.source === "manual")
  );
}
