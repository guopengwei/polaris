import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";
import {
  assessLabResult,
  isOutsideRangeAssessment,
} from "~/lib/clinical/lab-results";
import { selectClinicalBiomarkerTrendReadings } from "~/lib/services/patient-dashboard/chronology";
import {
  isLowConfidenceUploadDate,
  type PatientLabResultReading,
} from "~/lib/services/patient-dashboard/types";

export type NumericReading = PatientLabResultReading & {
  resultType: "numeric";
  value: number;
};

export function isNumericReading(
  reading: PatientLabResultReading,
): reading is NumericReading {
  return reading.resultType === "numeric" && Number.isFinite(reading.value);
}

function sourceUnit(reading: PatientLabResultReading) {
  const unit = reading.unit?.trim() ?? "";
  return /^(?:n\/?a|none|null|unknown|undefined|[-–—?]+)$/iu.test(unit)
    ? ""
    : unit;
}

// Only exact, case-sensitive source units are comparable. Keep non-numeric
// results visible in the record without connecting them to numeric lines.
export function groupBiomarkerSeries<T extends PatientLabResultReading>(
  readings: T[],
) {
  const series: Record<string, T[]> = {};
  for (const reading of readings) {
    const unit = sourceUnit(reading);
    const isolate =
      reading.resultType === "numeric" && (!isNumericReading(reading) || !unit);
    const key = JSON.stringify([
      normalizeBiomarkerName(reading.biomarker),
      reading.resultType,
      unit,
      reading.sourcePanel?.trim() || null,
      isolate ? reading.id : null,
    ]);
    series[key] ??= [];
    series[key].push(reading);
  }
  return series;
}

export function labReadingAssessment(reading: PatientLabResultReading) {
  return assessLabResult({
    ...reading,
    isFlagged:
      reading.isFlagged || reading.relevanceReasons.includes("source_flagged"),
  });
}

export function isAbnormalReading(reading: PatientLabResultReading) {
  return isOutsideRangeAssessment(labReadingAssessment(reading));
}

// No timed observation is present in this record. The most recent *day*
// may contain several readings, none of which supersedes the others.
export function latestLabReadings<T extends PatientLabResultReading>(
  history: T[],
) {
  const dated = history.filter(
    (reading) =>
      !isLowConfidenceUploadDate(reading) &&
      /^\d{4}-\d{2}-\d{2}$/u.test(reading.observedAt),
  );
  const latestDay = dated.reduce(
    (latest, row) => (row.observedAt > latest ? row.observedAt : latest),
    "",
  );
  return latestDay
    ? dated.filter((row) => row.observedAt === latestDay)
    : history;
}

export function discordantLabDays(history: PatientLabResultReading[]) {
  const first = new Map<string, string>();
  const discordant = new Set<string>();
  for (const reading of history) {
    if (isLowConfidenceUploadDate(reading)) continue;
    const { observedAt, value, stringValue, unit, referenceMin, referenceMax } =
      reading;
    const finding = JSON.stringify([
      value,
      stringValue?.trim().toLowerCase(),
      unit,
      referenceMin,
      referenceMax,
      labReadingAssessment(reading),
    ]);
    if (!first.has(observedAt)) first.set(observedAt, finding);
    else if (first.get(observedAt) !== finding) discordant.add(observedAt);
  }
  return discordant;
}

export function numericTrend(series: PatientLabResultReading[]) {
  const numeric = selectClinicalBiomarkerTrendReadings(
    series.filter(isNumericReading),
  ).filter(
    (reading) =>
      sourceUnit(reading) &&
      !isLowConfidenceUploadDate(reading) &&
      Number.isFinite(Date.parse(reading.observedAt)),
  );
  // Connecting two different values on the same date implies a sequence
  // which the source does not provide. The unabridged list remains available.
  return discordantLabDays(numeric).size ? [] : numeric;
}

export function formatLabReadingValue(
  reading: PatientLabResultReading,
  fallback = "–",
) {
  const value = isNumericReading(reading)
    ? String(reading.value)
    : reading.stringValue?.trim();
  return value
    ? [value, sourceUnit(reading)].filter(Boolean).join(" ")
    : fallback;
}

export function seriesLabel(reading: PatientLabResultReading) {
  return [reading.biomarker, sourceUnit(reading), reading.sourcePanel]
    .filter(Boolean)
    .join(" · ");
}
