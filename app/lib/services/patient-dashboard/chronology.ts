import {
  isLowConfidenceUploadDate,
  type PatientBiomarkerReading,
} from "./types";

type DateProvenanceValue = {
  dateSource?: string | null;
  dateConfidence?: string | null;
};

function compareObservedAtAsc(
  left: { observedAt: string },
  right: { observedAt: string },
) {
  if (left.observedAt < right.observedAt) return -1;
  if (left.observedAt > right.observedAt) return 1;
  return 0;
}

export function getClinicalChronologyPriority(
  value: DateProvenanceValue,
): number {
  return value.dateSource === "upload_date" && value.dateConfidence === "low"
    ? 1
    : 0;
}

export function selectClinicalBiomarkerTrendReadings<
  T extends PatientBiomarkerReading,
>(readings: T[]): T[] {
  const clinicallyDated = readings.filter(
    (reading) => !isLowConfidenceUploadDate(reading),
  );
  const source = clinicallyDated.length > 0 ? clinicallyDated : readings;
  return source.slice().sort(compareObservedAtAsc);
}

export function selectLatestClinicalBiomarkerReading<
  T extends PatientBiomarkerReading,
>(readings: T[]): T | null {
  return selectClinicalBiomarkerTrendReadings(readings).at(-1) ?? null;
}
