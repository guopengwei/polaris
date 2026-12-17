import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";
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
      isolate ? reading.id : null,
    ]);
    series[key] ??= [];
    series[key].push(reading);
  }
  return series;
}

export function numericTrend(series: PatientLabResultReading[]) {
  return selectClinicalBiomarkerTrendReadings(
    series.filter(isNumericReading),
  ).filter(
    (reading) =>
      sourceUnit(reading) &&
      !isLowConfidenceUploadDate(reading) &&
      Number.isFinite(Date.parse(reading.observedAt)),
  );
}

export function seriesLabel(reading: PatientLabResultReading) {
  return [reading.biomarker, sourceUnit(reading)].filter(Boolean).join(" · ");
}
