import { format, type Locale, parseISO } from "date-fns";

import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";
import { en } from "~/lib/i18n/locales/en";

import type {
  PatientBiomarkerReading,
  PatientSelfReport,
} from "~/lib/services/patient-dashboard.server";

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
    locale?: Locale;
  },
): BiomarkerSummary {
  const copy = options?.copy ?? defaultBiomarkerSummaryCopy;
  const locale = options?.locale;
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
    ? formatBiomarkerDate(latest.observedAt, { locale })
    : null;

  if (flagged.length > 0 && latestFlagged) {
    const flaggedDate = formatBiomarkerDate(latestFlagged.observedAt, {
      locale,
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
    locale?: Locale;
  },
): SelfReportSummary {
  const copy = options?.copy ?? defaultSelfReportSummaryCopy;
  const locale = options?.locale;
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
    locale,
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
  options?: { locale?: Locale },
) {
  const parsed = parseISO(recordedAt);
  if (Number.isNaN(parsed.getTime())) {
    return recordedAt;
  }
  return format(parsed, "PPP", { locale: options?.locale });
}

export function formatBiomarkerDate(
  observedAt: string,
  options?: { locale?: Locale },
) {
  const parsed = parseISO(`${observedAt}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return observedAt;
  }
  return format(parsed, "PPP", { locale: options?.locale });
}

export function capitalize(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}
