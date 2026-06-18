import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";
import { formatTranslation } from "~/lib/i18n/format";
import {
  formatPatientDateDisplayText,
  isLowConfidenceUploadDate,
} from "~/lib/services/patient-dashboard/types";
import type { PatientBiomarkerReading } from "~/lib/services/patient-dashboard.server";

import { formatBiomarkerDate } from "./date-format";

export type SummaryTone = "info" | "warning" | "critical";

export type BiomarkerSummary = {
  summary: string;
  tone: SummaryTone;
  updatedAt: string | null;
  flaggedCount: number;
  trackedCount: number;
};

export type BiomarkerSummaryCopy = {
  emptyNoNumeric: string;
  emptyNoReadings: string;
  dateLabelTemplate: string;
  flaggedOneTemplate: string;
  flaggedManyTemplate: string;
  inRangeOneTemplate: string;
  inRangeManyTemplate: string;
  dateUnknown?: string;
  uploadedDateDetailTemplate?: string;
};

const defaultBiomarkerSummaryCopy: BiomarkerSummaryCopy = {
  emptyNoNumeric:
    "No numeric biomarker trends to display. Add a lab value with a number to see trends.",
  emptyNoReadings:
    "No biomarker readings captured yet. Add your first lab value so the assistant can surface trends and alerts.",
  dateLabelTemplate: " on {date}",
  flaggedOneTemplate:
    "Polaris flagged 1 biomarker. {biomarker} measured {value}{unit}{dateLabel}.",
  flaggedManyTemplate:
    "Polaris flagged {count} biomarkers. {biomarker} measured {value}{unit}{dateLabel}.",
  inRangeOneTemplate:
    "This biomarker is trending within range. Latest {biomarker} recorded {value}{unit}{dateLabel}.",
  inRangeManyTemplate:
    "All {count} numeric biomarkers are trending within range. Latest {biomarker} recorded {value}{unit}{dateLabel}.",
  dateUnknown: "Date unknown",
  uploadedDateDetailTemplate: "Uploaded {date}",
};

function formatSummaryReadingDate(
  reading: PatientBiomarkerReading,
  options: {
    copy: BiomarkerSummaryCopy;
    language?: string;
  },
) {
  const unknownDetail = options.copy.uploadedDateDetailTemplate
    ? formatTranslation(options.copy.uploadedDateDetailTemplate, {
        date: reading.observedAt,
      })
    : undefined;

  return formatPatientDateDisplayText(reading, {
    storedDate: reading.observedAt,
    formattedDate: formatBiomarkerDate(reading.observedAt, {
      language: options.language,
    }),
    unknownLabel: options.copy.dateUnknown,
    unknownDetail,
  });
}

function resolveSummaryUpdatedAt(reading: PatientBiomarkerReading) {
  if (isLowConfidenceUploadDate(reading)) {
    return null;
  }

  return `${reading.observedAt}T00:00:00Z`;
}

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

  const latestDate = formatSummaryReadingDate(latest, { copy, language });

  if (flagged.length > 0 && latestFlagged) {
    const flaggedDate = formatSummaryReadingDate(latestFlagged, {
      copy,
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
      updatedAt: resolveSummaryUpdatedAt(latest),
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
    updatedAt: resolveSummaryUpdatedAt(latest),
    flaggedCount: flagged.length,
    trackedCount,
  };
}

export function composeLabResultSummary(
  readings: PatientBiomarkerReading[],
  options: {
    copy?: BiomarkerSummaryCopy;
    language?: string;
  } = {},
): BiomarkerSummary {
  return composeBiomarkerSummary(readings, options);
}
