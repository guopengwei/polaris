/** Research schema v2 retains only fixed vocabulary, numbers and shifted dates.
 * Unrestricted narratives are omitted, including localized text. Regex redaction
 * is not an authorization to send arbitrary clinical prose to a sponsor.
 */
export function exportCategory(
  value: string | null | undefined,
  allowed: readonly string[],
  fallback: string | null = null,
) {
  if (!value) return fallback;
  return (
    allowed.find(
      (candidate) => candidate.toLowerCase() === value.trim().toLowerCase(),
    ) ?? fallback
  );
}
export const EXPORT_DOCUMENT_TYPES = [
  "pathology",
  "pathology_report",
  "radiology",
  "radiology_report",
  "lab",
  "lab_report",
  "clinical_note",
  "discharge_summary",
  "other",
];
export const EXPORT_EVENT_TYPES = [
  "diagnosis",
  "treatment",
  "test",
  "scan",
  "consultation",
  "surgery",
  "medication",
  "other",
];
export const EXPORT_BIOMARKERS = [
  "ER",
  "PR",
  "HER2",
  "EGFR",
  "KRAS",
  "NRAS",
  "BRAF",
  "ALK",
  "ROS1",
  "RET",
  "MET",
  "NTRK",
  "BRCA1",
  "BRCA2",
  "PD-L1",
  "MSI",
  "TMB",
  "CEA",
  "CA 15-3",
  "CA 19-9",
  "CA 125",
  "PSA",
  "Hemoglobin",
  "WBC",
  "Platelets",
  "Creatinine",
  "ALT",
  "AST",
  "Bilirubin",
];
export const EXPORT_UNITS = [
  "%",
  "ng/mL",
  "U/mL",
  "g/dL",
  "mg/dL",
  "mmol/L",
  "µmol/L",
  "U/L",
  "10^9/L",
  "mut/Mb",
  "",
];
