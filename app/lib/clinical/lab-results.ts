import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";

export const LAB_RESULT_CATEGORIES = [
  "cancer_biomarker",
  "blood_counts",
  "kidney_electrolytes",
  "liver_nutrition",
  "metabolic_endocrine",
  "inflammation_coagulation",
  "other_relevant",
] as const;

export type LabResultCategory = (typeof LAB_RESULT_CATEGORIES)[number];

export const LAB_RESULT_RELEVANCE_REASONS = [
  "outside_range",
  "source_flagged",
  "oncology_relevant",
  "cancer_care_monitoring",
] as const;

export type LabResultRelevanceReason =
  (typeof LAB_RESULT_RELEVANCE_REASONS)[number];

export type LabResultInput = {
  name: string;
  resultType: "numeric" | "qualitative";
  value?: number | null;
  stringValue?: string | null;
  unit?: string | null;
  referenceMin?: number | null;
  referenceMax?: number | null;
  abnormalFlag?: boolean | null;
  relevanceReasons?: LabResultRelevanceReason[] | null;
};

export type LabResultClassification = {
  name: string;
  category: LabResultCategory;
  relevanceReasons: LabResultRelevanceReason[];
  eligible: boolean;
};

export type LabResultAssessment =
  | "above_range"
  | "below_range"
  | "flagged"
  | "not_assessed"
  | "qualitative"
  | "within_range";

type LabResultAssessmentInput = {
  resultType: "numeric" | "qualitative" | string;
  value?: number | null;
  referenceMin?: number | null;
  referenceMax?: number | null;
  isFlagged?: boolean | null;
};

const LEADING_SPECIMEN_PATTERN =
  /^(?:serum|plasma|whole blood|blood|urine|csf|tissue|biopsy)\s+/i;

const CANCER_BIOMARKER_NAMES = new Set([
  "PSA",
  "FREE PSA",
  "CEA",
  "CA 19-9",
  "CA 125",
  "CA 15-3",
  "CA 27-29",
  "AFP",
  "HCG",
  "BETA-HCG",
  "LDH",
  "HE4",
  "THYROGLOBULIN",
  "CALCITONIN",
  "CHROMOGRANIN A",
  "B2M",
  "BETA-2 MICROGLOBULIN",
  "PD-L1",
  "PD L1",
  "ER",
  "PR",
  "HER2",
  "KI-67",
  "MSI",
  "MMR",
  "TMB",
  "EGFR",
  "KRAS",
  "NRAS",
  "BRAF",
  "ALK",
  "ROS1",
  "RET",
  "NTRK",
  "MET",
  "BRCA1",
  "BRCA2",
  "PIK3CA",
  "PTEN",
  "TP53",
  "ATM",
  "IDH1",
  "IDH2",
  "FGFR2",
  "FGFR3",
  "KIT",
]);

const BLOOD_COUNT_NAMES = new Set([
  "WBC",
  "WHITE BLOOD CELL COUNT",
  "RBC",
  "RED BLOOD CELL COUNT",
  "HEMOGLOBIN",
  "HGB",
  "HB",
  "HEMATOCRIT",
  "HCT",
  "MCV",
  "MCH",
  "MCHC",
  "RDW",
  "PLATELET",
  "PLATELET COUNT",
  "PLT",
  "MPV",
  "NEUTROPHILS",
  "NEUTROPHIL COUNT",
  "LYMPHOCYTES",
  "LYMPHOCYTE COUNT",
  "MONOCYTES",
  "EOSINOPHILS",
  "BASOPHILS",
  "ANC",
  "ABSOLUTE NEUTROPHIL COUNT",
]);

const KIDNEY_ELECTROLYTE_NAMES = new Set([
  "SODIUM",
  "NA",
  "POTASSIUM",
  "K",
  "CHLORIDE",
  "CL",
  "BICARBONATE",
  "CO2",
  "CALCIUM",
  "CA",
  "MAGNESIUM",
  "MG",
  "PHOSPHATE",
  "PHOSPHORUS",
  "CREATININE",
  "BUN",
  "UREA",
  "UREA NITROGEN",
  "BUN/CREATININE RATIO",
  "eGFR",
  "ESTIMATED GFR",
]);

const LIVER_NUTRITION_NAMES = new Set([
  "ALT",
  "ALANINE AMINOTRANSFERASE",
  "SGPT",
  "AST",
  "ASPARTATE AMINOTRANSFERASE",
  "SGOT",
  "ALP",
  "ALKALINE PHOSPHATASE",
  "GGT",
  "GAMMA-GLUTAMYL TRANSFERASE",
  "BILIRUBIN",
  "TOTAL BILIRUBIN",
  "DIRECT BILIRUBIN",
  "INDIRECT BILIRUBIN",
  "ALBUMIN",
  "TOTAL PROTEIN",
  "PROTEIN",
  "GLOBULIN",
  "A/G RATIO",
]);

const METABOLIC_ENDOCRINE_NAMES = new Set([
  "GLUCOSE",
  "FASTING GLUCOSE",
  "RANDOM GLUCOSE",
  "HBA1C",
  "HEMOGLOBIN A1C",
  "GLYCATED HEMOGLOBIN",
  "CHOLESTEROL",
  "TOTAL CHOLESTEROL",
  "LDL",
  "HDL",
  "TRIGLYCERIDES",
  "TSH",
  "THYROID STIMULATING HORMONE",
  "FREE T4",
  "FT4",
  "FREE T3",
  "FT3",
  "TOTAL T4",
  "TOTAL T3",
  "CORTISOL",
  "TESTOSTERONE",
  "ESTRADIOL",
  "PROLACTIN",
  "FSH",
  "LH",
  "VITAMIN D",
  "25-OH VITAMIN D",
  "VITAMIN D3",
]);

const INFLAMMATION_COAGULATION_NAMES = new Set([
  "CRP",
  "C-REACTIVE PROTEIN",
  "HS-CRP",
  "ESR",
  "ERYTHROCYTE SEDIMENTATION RATE",
  "FERRITIN",
  "PT",
  "PROTHROMBIN TIME",
  "INR",
  "PTT",
  "APTT",
  "ACTIVATED PARTIAL THROMBOPLASTIN TIME",
  "FIBRINOGEN",
  "D-DIMER",
]);

const COMMON_CANCER_CARE_MONITORING_NAMES = new Set([
  ...BLOOD_COUNT_NAMES,
  ...KIDNEY_ELECTROLYTE_NAMES,
  ...LIVER_NUTRITION_NAMES,
  "LDH",
  "TSH",
  "THYROID STIMULATING HORMONE",
  "FREE T4",
  "FT4",
  "PT",
  "INR",
  "PTT",
  "APTT",
  "FIBRINOGEN",
  "D-DIMER",
  "CRP",
  "C-REACTIVE PROTEIN",
  "ESR",
  "FERRITIN",
]);

const MICROBIOLOGY_PATTERN =
  /\b(?:culture|microbiology|organism|gram stain|susceptibility|aerobic|anaerobic|fungal|yeast|bacteria|bacterial|mycology|ova and parasite|acid fast|afb)\b/i;

// A test name (e.g. "mutation" or "fusion") is not a positive result.
// Do not turn an equivocal or negated signal into an abnormal finding.
const QUALITATIVE_UNCERTAIN_PATTERN =
  /\b(?:uncertain|equivocal|indeterminate|inconclusive|pending|unknown|possible|possibly|suspected|cannot\s+(?:be\s+)?(?:determined?|excluded?|ruled?\s+out)|not\s+(?:assessed|tested|performed|evaluable|established|available|interpretable)|VUS)\b|不确定|待定|可疑|不能排除|未检测$|未评估/iu;
const QUALITATIVE_NEGATIVE_PATTERN =
  /\b(?:not|no|without|negative|undetected|non[-\s]?detected|wild[-\s]?type|absent|retained|intact)\b|未检出|阴性|未发现|野生型|未见/iu;
const QUALITATIVE_POSITIVE_PATTERN =
  /\b(?:abnormal|critical|high|low|positive|detected|mutated|amplified|overexpressed|present)\b|阳性|检出/iu;

export function interpretQualitativeResult(
  value: string | null | undefined,
): "positive" | "negative" | "uncertain" | "unclassified" {
  if (!value) return "unclassified";
  if (QUALITATIVE_UNCERTAIN_PATTERN.test(value)) return "uncertain";
  if (QUALITATIVE_NEGATIVE_PATTERN.test(value)) return "negative";
  return QUALITATIVE_POSITIVE_PATTERN.test(value) ? "positive" : "unclassified";
}

export function qualitativeFlag(
  value: string | null | undefined,
  sourceFlag?: boolean | null,
) {
  const interpretation = interpretQualitativeResult(value);
  return (
    interpretation === "positive" ||
    (interpretation === "unclassified" && sourceFlag === true)
  );
}

// Normalize legacy records only in the active projection. Never rewrite
// original observations or let numeric renal bounds masquerade as gene results.
export function projectLabFlag<
  T extends {
    resultType: string;
    stringValue: string | null;
    isFlagged: boolean | null;
    relevanceReasons: string | null;
    biomarker?: string;
    unit?: string | null;
    category?: string;
  },
>(row: T): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.relevanceReasons ?? "[]");
  } catch {
    parsed = [];
  }
  const reasons = new Set(Array.isArray(parsed) ? parsed : []);
  if (
    row.biomarker &&
    renalIdentity(row.biomarker, row.unit, row.stringValue)
  ) {
    reasons.delete("oncology_relevant");
    reasons.add("cancer_care_monitoring");
    const legacyBound = !row.unit
      ? /^([<>≤≥]=?\s*\S+)\s*(mL\s*\/\s*min.*)$/iu.exec(row.stringValue ?? "")
      : null;
    row = {
      ...row,
      biomarker: "eGFR",
      category: "kidney_electrolytes",
      ...(legacyBound?.[1] && legacyBound[2]
        ? { stringValue: legacyBound[1], unit: legacyBound[2] }
        : {}),
      relevanceReasons: JSON.stringify([...reasons]),
    };
  }
  if (row.resultType !== "qualitative")
    return reasons.has("source_flagged") ? { ...row, isFlagged: true } : row;

  const isFlagged = qualitativeFlag(row.stringValue, row.isFlagged);
  if (isFlagged) reasons.add("outside_range");
  else reasons.delete("outside_range");
  return { ...row, isFlagged, relevanceReasons: JSON.stringify([...reasons]) };
}

export function normalizeLabResultName(name: string): string {
  return normalizeBiomarkerName(name.replace(LEADING_SPECIMEN_PATTERN, ""));
}

function renalIdentity(
  name: string,
  unit?: string | null,
  text?: string | null,
) {
  const normalized = normalizeLabResultName(name);
  return (
    normalized === "eGFR" ||
    (/\bEGFR\b/u.test(normalized) &&
      (/\b(?:CKD[- ]?EPI|MDRD)\b/iu.test(name) ||
        /mL\s*\/\s*min/iu.test(`${unit ?? ""} ${text ?? ""}`)))
  );
}

export function classifyLabResult(
  input: LabResultInput,
): LabResultClassification {
  const renalEgfr = renalIdentity(input.name, input.unit, input.stringValue);
  const name = renalEgfr ? "eGFR" : normalizeLabResultName(input.name);
  const category = renalEgfr
    ? "kidney_electrolytes"
    : categorizeLabResultName(name);
  const reasons = new Set<LabResultRelevanceReason>();

  if (input.resultType === "numeric" && input.abnormalFlag === true)
    reasons.add("source_flagged");
  if (isOutsideReferenceRange(input)) {
    reasons.add("outside_range");
  }
  for (const reason of input.relevanceReasons ?? []) {
    if (reason === "source_flagged" || reason === "outside_range") continue;
    if (renalEgfr && reason === "oncology_relevant") continue;
    reasons.add(reason);
  }

  if (!renalEgfr && isOncologyRelevantLabResult(name)) {
    reasons.add("oncology_relevant");
  }

  if (COMMON_CANCER_CARE_MONITORING_NAMES.has(name)) {
    reasons.add("cancer_care_monitoring");
  }

  if (MICROBIOLOGY_PATTERN.test(name)) {
    reasons.add("cancer_care_monitoring");
    return {
      name,
      category: "other_relevant",
      relevanceReasons: [...reasons],
      eligible: true,
    };
  }

  return {
    name,
    category,
    relevanceReasons: [...reasons],
    eligible: reasons.size > 0,
  };
}

export function isEligibleLabResult(
  value: Pick<LabResultClassification, "eligible" | "relevanceReasons">,
): boolean {
  return value.eligible && value.relevanceReasons.length > 0;
}

function finiteNumberOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Resolves a lab status only from the recorded value, recorded reference
 * interval, and an explicit source flag. A biomarker name is never used to
 * manufacture a patient-specific reference interval.
 */
export function assessLabResult(
  input: LabResultAssessmentInput,
): LabResultAssessment {
  if (input.resultType !== "numeric") {
    return input.isFlagged ? "flagged" : "qualitative";
  }

  const value = finiteNumberOrNull(input.value);
  if (value === null) return input.isFlagged ? "flagged" : "not_assessed";

  const min = finiteNumberOrNull(input.referenceMin);
  const max = finiteNumberOrNull(input.referenceMax);
  if (min != null && max != null && min > max)
    return input.isFlagged ? "flagged" : "not_assessed";
  if (max != null && value > max) return "above_range";
  if (min != null && value < min) return "below_range";
  // A partial interval cannot refute an explicit source flag. Preserve
  // even a conflict with complete bounds for review, without guessing direction.
  if (input.isFlagged) return "flagged";
  return min != null || max != null ? "within_range" : "not_assessed";
}

export function isOutsideRangeAssessment(
  assessment: LabResultAssessment,
): boolean {
  return (
    assessment === "above_range" ||
    assessment === "below_range" ||
    assessment === "flagged"
  );
}

function categorizeLabResultName(name: string): LabResultCategory {
  if (isOncologyRelevantLabResult(name)) return "cancer_biomarker";
  if (BLOOD_COUNT_NAMES.has(name)) return "blood_counts";
  if (KIDNEY_ELECTROLYTE_NAMES.has(name)) return "kidney_electrolytes";
  if (LIVER_NUTRITION_NAMES.has(name)) return "liver_nutrition";
  if (METABOLIC_ENDOCRINE_NAMES.has(name)) return "metabolic_endocrine";
  if (INFLAMMATION_COAGULATION_NAMES.has(name)) {
    return "inflammation_coagulation";
  }
  return "other_relevant";
}

function isOncologyRelevantLabResult(name: string): boolean {
  if (CANCER_BIOMARKER_NAMES.has(name)) return true;
  if (
    /\b(?:MUTATION|VARIANT|FUSION|REARRANGEMENT|AMPLIFICATION)\b/.test(name)
  ) {
    return true;
  }
  if (/\b(?:EXON|P\.|C\.)[A-Z0-9_>.-]*\b/.test(name)) {
    return true;
  }
  return false;
}

function isOutsideReferenceRange(input: LabResultInput): boolean {
  if (input.resultType === "qualitative") {
    return qualitativeFlag(input.stringValue, input.abnormalFlag);
  }

  return isOutsideRangeAssessment(
    assessLabResult({
      resultType: input.resultType,
      value: input.value,
      referenceMin: input.referenceMin,
      referenceMax: input.referenceMax,
    }),
  );
}
