import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";
import {
  assessLabResult,
  isOutsideRangeAssessment,
} from "~/lib/clinical/lab-results";
import { formatTranslation } from "~/lib/i18n/format";
import { selectLatestClinicalBiomarkerReading } from "~/lib/services/patient-dashboard/chronology";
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
  notAssessedOneTemplate?: string;
  notAssessedManyTemplate?: string;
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
  notAssessedOneTemplate:
    "A source reference range was not provided, so Polaris did not assess whether {biomarker} is in range. Latest value: {value}{unit}{dateLabel}.",
  notAssessedManyTemplate:
    "Source reference ranges were not provided for {count} results, so Polaris did not assess whether they are in range. Latest {biomarker}: {value}{unit}{dateLabel}.",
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

  const latest = selectLatestClinicalBiomarkerReading(numericReadings);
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

  const assessedReadings = numericReadings.map((reading) => ({
    reading,
    assessment: assessLabResult({
      resultType: reading.resultType,
      value: reading.value,
      referenceMin: reading.referenceMin,
      referenceMax: reading.referenceMax,
      isFlagged: reading.isFlagged,
    }),
  }));
  const flagged = assessedReadings
    .filter(({ assessment }) => isOutsideRangeAssessment(assessment))
    .map(({ reading }) => reading);
  const notAssessed = assessedReadings
    .filter(({ assessment }) => assessment === "not_assessed")
    .map(({ reading }) => reading);
  const latestFlagged = selectLatestClinicalBiomarkerReading(flagged);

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

  const latestNotAssessed = selectLatestClinicalBiomarkerReading(notAssessed);
  if (notAssessed.length > 0 && latestNotAssessed) {
    const notAssessedDate = formatSummaryReadingDate(latestNotAssessed, {
      copy,
      language,
    });
    const unit = latestNotAssessed.unit ? ` ${latestNotAssessed.unit}` : "";
    const dateLabel = notAssessedDate
      ? copy.dateLabelTemplate.replace("{date}", notAssessedDate)
      : "";
    const template =
      notAssessed.length === 1
        ? (copy.notAssessedOneTemplate ??
          defaultBiomarkerSummaryCopy.notAssessedOneTemplate ??
          "")
        : (copy.notAssessedManyTemplate ??
          defaultBiomarkerSummaryCopy.notAssessedManyTemplate ??
          "");
    const summary = template
      .replace("{count}", String(notAssessed.length))
      .replace("{biomarker}", latestNotAssessed.normalizedBiomarker)
      .replace("{value}", String(latestNotAssessed.value))
      .replace("{unit}", unit)
      .replace("{dateLabel}", dateLabel);
    return {
      summary,
      tone: "warning",
      updatedAt: resolveSummaryUpdatedAt(latest),
      flaggedCount: 0,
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
