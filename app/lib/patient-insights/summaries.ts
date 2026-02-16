import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";
import { en } from "~/lib/i18n/locales/en";

import type {
  PatientBiomarkerReading,
  PatientSelfReport,
} from "~/lib/services/patient-dashboard.server";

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

export type SummaryTone = "info" | "warning" | "critical";

export type BiomarkerSummary = {
  summary: string;
  tone: SummaryTone;
  updatedAt: string | null;
  flaggedCount: number;
  trackedCount: number;
};

export type SelfReportSummary = {
  summary: string;
  tone: SummaryTone;
  updatedAt: string | null;
  entriesCount: number;
  categoriesCount: number;
  highSeverityCount: number;
};

export type BiomarkerSummaryCopy = {
  emptyNoNumeric: string;
  emptyNoReadings: string;
  dateLabelTemplate: string;
  flaggedOneTemplate: string;
  flaggedManyTemplate: string;
  inRangeOneTemplate: string;
  inRangeManyTemplate: string;
};

export type SelfReportSummaryCopy = {
  empty: string;
  severityLabelTemplate: string;
  symptomLabelTemplate: string;
  dateLabelTemplate: string;
  summaryOneTemplate: string;
  summaryManyTemplate: string;
};

const defaultBiomarkerSummaryCopy: BiomarkerSummaryCopy =
  en.dashboard.biomarkers.assistantSummary;

const defaultSelfReportSummaryCopy: SelfReportSummaryCopy =
  en.dashboard.selfReports.assistantSummary;

export function composeBiomarkerSummary(
  readings: PatientBiomarkerReading[],
  options?: {
    copy?: BiomarkerSummaryCopy;
    language?: string;
  },
): BiomarkerSummary {
  const copy = options?.copy ?? defaultBiomarkerSummaryCopy;
  const language = options?.language;
  const normalisedReadings = readings.map((reading) => ({
    ...reading,
    normalizedBiomarker: normalizeBiomarkerName(reading.biomarker),
  }));

  const numericReadings = normalisedReadings.filter(
    (r) => r.resultType === "numeric" && r.value !== null,
  ) as (PatientBiomarkerReading & {
    value: number;
    normalizedBiomarker: string;
  })[];

  const sortedDesc = numericReadings
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? 1 : -1));
  const latest = sortedDesc[0];
  const trackedCount = new Set(
    normalisedReadings.map((reading) => reading.normalizedBiomarker),
  ).size;

  if (!latest) {
    const summary =
      trackedCount > 0 ? copy.emptyNoNumeric : copy.emptyNoReadings;
    return {
      summary,
      tone: "warning",
      updatedAt: null,
      flaggedCount: 0,
      trackedCount,
    };
  }
  const flagged = numericReadings.filter((reading) => reading.isFlagged);
  const latestFlagged = flagged
    .slice()
    .sort((a, b) => (a.observedAt < b.observedAt ? 1 : -1))[0];

  const latestDate = latest
    ? formatBiomarkerDate(latest.observedAt, { language })
    : null;

  if (flagged.length > 0 && latestFlagged) {
    const flaggedDate = formatBiomarkerDate(latestFlagged.observedAt, {
      language,
    });
    const unit = latestFlagged.unit ? ` ${latestFlagged.unit}` : "";
    const dateLabel = flaggedDate
      ? copy.dateLabelTemplate.replace("{date}", flaggedDate)
      : "";
    const template =
      flagged.length === 1 ? copy.flaggedOneTemplate : copy.flaggedManyTemplate;
    const summary = template
      .replace("{count}", String(flagged.length))
      .replace("{biomarker}", latestFlagged.normalizedBiomarker)
      .replace("{value}", String(latestFlagged.value))
      .replace("{unit}", unit)
      .replace("{dateLabel}", dateLabel);
    return {
      summary,
      tone: "critical",
      updatedAt: `${latest.observedAt}T00:00:00Z`,
      flaggedCount: flagged.length,
      trackedCount,
    };
  }

  const unit = latest.unit ? ` ${latest.unit}` : "";
  const dateLabel = latestDate
    ? copy.dateLabelTemplate.replace("{date}", latestDate)
    : "";
  const template =
    numericReadings.length === 1
      ? copy.inRangeOneTemplate
      : copy.inRangeManyTemplate;
  const summary = template
    .replace("{count}", String(numericReadings.length))
    .replace("{biomarker}", latest.normalizedBiomarker)
    .replace("{value}", String(latest.value))
    .replace("{unit}", unit)
    .replace("{dateLabel}", dateLabel);

  return {
    summary,
    tone: "info",
    updatedAt: `${latest.observedAt}T00:00:00Z`,
    flaggedCount: flagged.length,
    trackedCount,
  };
}

export function composeSelfReportSummary(
  reports: PatientSelfReport[],
  options?: {
    copy?: SelfReportSummaryCopy;
    language?: string;
  },
): SelfReportSummary {
  const copy = options?.copy ?? defaultSelfReportSummaryCopy;
  const language = options?.language;
  const sorted = reports
    .slice()
    .sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : -1));
  const latest = sorted[0];
  if (!latest) {
    return {
      summary: copy.empty,
      tone: "warning",
      updatedAt: null,
      entriesCount: 0,
      categoriesCount: 0,
      highSeverityCount: 0,
    };
  }
  const latestDate = formatSelfReportRecordedDate(latest.recordedAt, {
    language,
  });

  const severeLevels = new Set(["severe", "critical"]);
  const moderateLevels = new Set(["moderate"]);
  const highSeverityCount = reports.filter((report) =>
    severeLevels.has((report.severity ?? "").toLowerCase()),
  ).length;
  const moderateCount = reports.filter((report) =>
    moderateLevels.has((report.severity ?? "").toLowerCase()),
  ).length;
  const categoriesCount = new Set(reports.map((report) => report.category))
    .size;

  let tone: SummaryTone = "info";
  if (highSeverityCount > 0) {
    tone = "critical";
  } else if (moderateCount > 0) {
    tone = "warning";
  }

  const severityLabel = latest.severity
    ? copy.severityLabelTemplate.replace(
        "{severity}",
        capitalize(latest.severity),
      )
    : "";
  const symptomLabel = latest.symptom
    ? copy.symptomLabelTemplate.replace("{symptom}", latest.symptom)
    : "";
  const dateLabel = latestDate
    ? copy.dateLabelTemplate.replace("{date}", latestDate)
    : "";
  const template =
    reports.length === 1 ? copy.summaryOneTemplate : copy.summaryManyTemplate;
  const summary = template
    .replace("{category}", latest.category)
    .replace("{severityLabel}", severityLabel)
    .replace("{symptomLabel}", symptomLabel)
    .replace("{dateLabel}", dateLabel)
    .replace("{count}", String(reports.length));

  return {
    summary,
    tone,
    updatedAt: latest.recordedAt,
    entriesCount: reports.length,
    categoriesCount,
    highSeverityCount,
  };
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
