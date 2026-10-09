import {
  BUDDHIST_MARKER,
  parseExplicitCalendarDate,
  UNSUPPORTED_CALENDAR_MARKER,
} from "./date-calendars";
import {
  getMonthNames,
  getMonthSpellings,
  normalizeDateText,
  normalizeMonthName,
} from "./date-text";

export type InternationalDateCandidate = {
  value: string;
  values: readonly string[];
  ambiguousNumeric: boolean;
  compactNumeric: boolean;
  index: number;
  length: number;
};

function formatDate(year: number, month: number, day: number): string | null {
  if (
    year < 1900 ||
    year > 2100 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  )
    return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return null;
  return date.toISOString().slice(0, 10);
}

function numericDateValues(input: string): string[] | null {
  const match = /^(\d{1,4})\s*[/_.-]\s*(\d{1,2})\s*[/_.-]\s*(\d{1,4})$/u.exec(
    input,
  );
  if (!match) return null;
  const first = Number(match[1]);
  const middle = Number(match[2]);
  const last = Number(match[3]);
  if (match[1]?.length === 4) {
    const value = formatDate(first, middle, last);
    return value ? [value] : [];
  }
  if (match[3]?.length !== 4) return [];
  // Keep both valid interpretations; source evidence cannot choose between them.
  return [
    ...new Set(
      [formatDate(last, middle, first), formatDate(last, first, middle)].filter(
        (value): value is string => value !== null,
      ),
    ),
  ];
}

function parseGregorianDate(input: string): string | null {
  const compact = /^(\d{4})(\d{2})(\d{2})$/u.exec(input);
  if (compact)
    return formatDate(
      Number(compact[1]),
      Number(compact[2]),
      Number(compact[3]),
    );
  const cjk =
    /^(\d{4})\s*(?:年|년)\s*(\d{1,2})\s*(?:月|월)\s*(\d{1,2})\s*(?:日|일)?$/u.exec(
      input,
    );
  if (cjk) return formatDate(Number(cjk[1]), Number(cjk[2]), Number(cjk[3]));
  // Clinical dates describe the day printed in the record, independent of UTC.
  const timestamp =
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|([+-])(\d{2}):?(\d{2}))?$/iu.exec(
      input,
    );
  if (timestamp) {
    if (
      Number(timestamp[2]) > 23 ||
      Number(timestamp[3]) > 59 ||
      Number(timestamp[4] ?? 0) > 59 ||
      Number(timestamp[6] ?? 0) > 14 ||
      Number(timestamp[7] ?? 0) > 59 ||
      (Number(timestamp[6]) === 14 && Number(timestamp[7]) !== 0)
    )
      return null;
    return parseGregorianDate(timestamp[1] ?? "");
  }
  const numeric = numericDateValues(input);
  if (numeric) return numeric.length === 1 ? (numeric[0] ?? null) : null;
  const text = input
    .replace(/\s+de\s+/giu, " ")
    .replace(/[,،၊]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  const dayFirst =
    /^(\d{1,2})\.?[\s-]+(.+?)[\s-]+(\d{4})(?:\s*(?:г\.?|р\.?|年))?\.?$/u.exec(
      text,
    );
  const monthFirst = /^(.+?)[\s-]+(\d{1,2})[\s-]+(\d{4})$/u.exec(text);
  const yearFirst = /^(\d{4})\.?\s+(.+?)\s+(\d{1,2})\.?$/u.exec(text);
  if (yearFirst) {
    const month = getMonthNames().get(normalizeMonthName(yearFirst[2] ?? ""));
    return month
      ? formatDate(Number(yearFirst[1]), month, Number(yearFirst[3]))
      : null;
  }
  const match = dayFirst ?? monthFirst;
  if (!match) return null;
  const month = getMonthNames().get(
    normalizeMonthName((dayFirst ? match[2] : match[1]) ?? ""),
  );
  if (!month) return null;
  return formatDate(
    Number(match[3]),
    month,
    Number(dayFirst ? match[1] : match[2]),
  );
}

/** Strict, calendar-aware parsing. Ambiguous order or missing precision returns null. */
export function parseInternationalDate(input: string): string | null {
  if (typeof input !== "string" || !input.trim()) return null;
  const normalized = normalizeDateText(input);
  const calendar = parseExplicitCalendarDate(normalized, parseGregorianDate);
  return calendar === undefined ? parseGregorianDate(normalized) : calendar;
}

export function parseFirstValidDate(inputs: string[]): string | null {
  for (const input of inputs) {
    const parsed = parseInternationalDate(input);
    if (parsed) return parsed;
  }
  return null;
}

const DIGITS = String.raw`\p{Decimal_Number}`;
const SPACE = String.raw`[\t \u00a0\u202f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]*`;
const SEPARATOR = String.raw`[/／⁄_.．\-‐‑‒–—−－]`;
const NUMBER_DATE = `${DIGITS}{1,4}${SPACE}${SEPARATOR}${SPACE}${DIGITS}{1,2}${SPACE}${SEPARATOR}${SPACE}${DIGITS}{1,4}`;
const WORD = String.raw`[\p{Letter}\p{Mark}][\p{Letter}\p{Mark}.]*`;
const MONTH_WORDS = `${WORD}(?:[\\t \\u00a0\\u202f]+(?:${WORD}|${DIGITS}{1,2})){0,3}`;
const DAY_MONTH = `${DIGITS}{1,2}[.]?[\\t \\u00a0\\u202f-]+${MONTH_WORDS}[\\t \\u00a0\\u202f-]+${DIGITS}{4}(?:[\\t ]*(?:г[.]?|р[.]?))?`;
const MONTH_DAY = `${MONTH_WORDS}[\\t \\u00a0\\u202f-]+${DIGITS}{1,2}[,،]?[\\t \\u00a0\\u202f-]+${DIGITS}{4}`;
const CJK_DATE = `${DIGITS}{4}${SPACE}(?:年|년)${SPACE}${DIGITS}{1,2}${SPACE}(?:月|월)${SPACE}${DIGITS}{1,2}${SPACE}(?:日|일)?`;
const CALENDAR_PATTERNS = [
  new RegExp(
    `(?:令和|平成|昭和|大正|明治)${SPACE}(?:元|${DIGITS}{1,3})${SPACE}年${SPACE}${DIGITS}{1,2}${SPACE}月${SPACE}${DIGITS}{1,2}${SPACE}日?`,
    "gu",
  ),
  new RegExp(
    `(?:民國|民国|ROC|Minguo)${SPACE}${DIGITS}{1,3}${SPACE}(?:年|${SEPARATOR})${SPACE}${DIGITS}{1,2}${SPACE}(?:月|${SEPARATOR})${SPACE}${DIGITS}{1,2}${SPACE}日?`,
    "giu",
  ),
  new RegExp(
    `${BUDDHIST_MARKER}\\s*(?:${NUMBER_DATE}|${DAY_MONTH}|${MONTH_DAY})|(?:${NUMBER_DATE}|${DAY_MONTH}|${MONTH_DAY})\\s*${BUDDHIST_MARKER}`,
    "giu",
  ),
].map(
  (pattern) =>
    new RegExp(
      `(?<![\\p{Letter}\\p{Number}])(?:${pattern.source})(?![\\p{Letter}\\p{Number}])`,
      pattern.flags,
    ),
);
const DATE_PATTERNS = [
  // Include an entire timestamp so invalid times cannot expose a valid date substring.
  /(?<![\p{Letter}\p{Number}])\p{Decimal_Number}{4}[-－]\p{Decimal_Number}{2}[-－]\p{Decimal_Number}{2}[T ]\p{Decimal_Number}{2}:\p{Decimal_Number}{2}(?::\p{Decimal_Number}{2}(?:\.\p{Decimal_Number}+)?)?(?:Z|[+-]\p{Decimal_Number}{2}:?\p{Decimal_Number}{2})?(?![\p{Letter}\p{Number}])/giu,
  new RegExp(CJK_DATE, "gu"),
  new RegExp(
    `(?<![\\p{Letter}\\p{Number}])(?:${NUMBER_DATE})(?![\\p{Letter}\\p{Number}])`,
    "gu",
  ),
  /(?<![\p{Letter}\p{Number}])\p{Decimal_Number}{8}(?![\p{Letter}\p{Number}])/gu,
];

let localizedTextPatterns: readonly RegExp[] | undefined;
function getLocalizedTextPatterns(): readonly RegExp[] {
  if (localizedTextPatterns) return localizedTextPatterns;
  const month = `(?:${getMonthSpellings()
    .map((name) =>
      name
        .replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")
        .replace(/\s+/gu, "[\\t \\u00a0\\u202f]+"),
    )
    .join("|")})[.]?`;
  const space = "[\\t \\u00a0\\u202f-]+";
  const start = "(?<![\\p{Letter}\\p{Number}])";
  const end = "(?![\\p{Letter}\\p{Number}])";
  localizedTextPatterns = [
    new RegExp(
      `${start}${DIGITS}{4}[.,،၊]?${space}${month}${space}${DIGITS}{1,2}[.]?${end}`,
      "giu",
    ),
    new RegExp(
      `${start}${DIGITS}{1,2}[.]?${space}(?:de${space})?${month}[,،]?${space}(?:de${space})?${DIGITS}{4}(?:[\\t ]*(?:г[.]?|р[.]?))?${end}`,
      "giu",
    ),
    new RegExp(
      `${start}${month}${space}${DIGITS}{1,2}[,،]?${space}${DIGITS}{4}${end}`,
      "giu",
    ),
  ];
  return localizedTextPatterns;
}

/** Scan original text; offsets always refer to the unchanged source, including bidi. */
export function findInternationalDateCandidates(
  text: string,
): InternationalDateCandidate[] {
  const results: InternationalDateCandidate[] = [];
  const covered: Array<{ start: number; end: number }> = [];
  for (const pattern of [
    ...CALENDAR_PATTERNS,
    ...DATE_PATTERNS,
    ...getLocalizedTextPatterns(),
  ]) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[0];
      const index = match.index;
      const end = index + raw.length;
      if (covered.some((range) => index >= range.start && end <= range.end))
        continue;
      const normalized = normalizeDateText(raw);
      const surrounding =
        text.slice(Math.max(0, index - 20), index) +
        " " +
        text.slice(end, end + 20);
      // Explicit calendar and timestamp tokens are atomic, even when invalid.
      covered.push({ start: index, end });
      if (UNSUPPORTED_CALENDAR_MARKER.test(surrounding)) continue;
      const prefix = text.slice(Math.max(0, index - 20), index);
      if (
        /(?:令和|平成|昭和|大正|明治|民國|民国|ROC|Minguo)\s*$/iu.test(prefix)
      )
        continue;
      const value = parseInternationalDate(raw);
      const numeric = numericDateValues(normalized);
      const values = value ? [value] : (numeric ?? []);
      if (!values.length) continue;
      results.push({
        value: values[0] ?? "",
        values,
        ambiguousNumeric: values.length > 1,
        compactNumeric: /^\d{8}$/u.test(normalized),
        index,
        length: raw.length,
      });
    }
  }
  return results.sort((a, b) => a.index - b.index || b.length - a.length);
}

export function extractDatesFromText(text: string): string[] {
  return [
    ...new Set(
      findInternationalDateCandidates(text)
        .filter((item) => !item.ambiguousNumeric)
        .map((item) => item.value),
    ),
  ];
}
