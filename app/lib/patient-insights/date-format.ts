const DEFAULT_DATE_LANGUAGE = "en";
const FRIENDLY_DATE_OPTIONS = {
  day: "numeric",
  month: "long",
  year: "numeric",
} as const;
const DATE_FORMATTER_CACHE = new Map<string, Intl.DateTimeFormat>();

function parseIsoTimestamp(value: string) {
  // Self-reports and biomarker readings are date-like values (not instants).
  // If we parse an ISO timestamp at `00:00:00Z` and then format it in the
  // browser's local timezone, users west of UTC can see the previous day.
  // Treat any ISO-like string as a local date based on its YYYY-MM-DD prefix.
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day).getTime();
  }

  return Date.parse(value);
}

function getDateFormatter(language: string | undefined) {
  const resolved = language || DEFAULT_DATE_LANGUAGE;
  const cached = DATE_FORMATTER_CACHE.get(resolved);
  if (cached) {
    return cached;
  }

  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat(resolved, FRIENDLY_DATE_OPTIONS);
  } catch {
    formatter = new Intl.DateTimeFormat(
      DEFAULT_DATE_LANGUAGE,
      FRIENDLY_DATE_OPTIONS,
    );
  }

  DATE_FORMATTER_CACHE.set(resolved, formatter);
  return formatter;
}

function toEnglishOrdinal(value: string) {
  const numericDay = Number.parseInt(value, 10);
  if (!Number.isFinite(numericDay)) {
    return value;
  }

  const mod100 = numericDay % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${numericDay}th`;
  }

  switch (numericDay % 10) {
    case 1:
      return `${numericDay}st`;
    case 2:
      return `${numericDay}nd`;
    case 3:
      return `${numericDay}rd`;
    default:
      return `${numericDay}th`;
  }
}

function formatFriendlyDate(timestamp: number, language: string | undefined) {
  const formatter = getDateFormatter(language);
  const resolvedLanguage = (language || DEFAULT_DATE_LANGUAGE).toLowerCase();

  if (resolvedLanguage !== "en" && !resolvedLanguage.startsWith("en-")) {
    return formatter.format(new Date(timestamp));
  }

  return formatter
    .formatToParts(new Date(timestamp))
    .map((part) =>
      part.type === "day" ? toEnglishOrdinal(part.value) : part.value,
    )
    .join("");
}

export function formatSelfReportRecordedDate(
  recordedAt: string,
  options?: { language?: string },
) {
  const timestamp = parseIsoTimestamp(recordedAt);
  if (Number.isNaN(timestamp)) {
    return recordedAt;
  }
  return formatFriendlyDate(timestamp, options?.language);
}

export function formatBiomarkerDate(
  observedAt: string,
  options?: { language?: string },
) {
  const timestamp = parseIsoTimestamp(observedAt);
  if (Number.isNaN(timestamp)) {
    return observedAt;
  }
  return formatFriendlyDate(timestamp, options?.language);
}

export function capitalize(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}
