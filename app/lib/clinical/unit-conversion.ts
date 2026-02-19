/**
 * Unit conversion and standardization for biomarkers.
 * Converts various lab units to international standard units (SI units where applicable).
 */

type ConversionRule = {
  standardUnit: string;
  conversionFactor: number; // multiply by this to get standard unit
};

/**
 * Unit conversion registry.
 * Key format: "BIOMARKER_NAME:SOURCE_UNIT"
 * Value: { standardUnit, conversionFactor }
 */
const UNIT_CONVERSIONS: Record<string, ConversionRule> = {
  // Glucose conversions
  "GLUCOSE:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.0555 },
  "GLUCOSE:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.0555 },

  // Cholesterol conversions (Total, LDL, HDL)
  "CHOLESTEROL:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.0259 },
  "CHOLESTEROL:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.0259 },
  "LDL:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.0259 },
  "LDL:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.0259 },
  "HDL:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.0259 },
  "HDL:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.0259 },

  // Triglycerides
  "TRIGLYCERIDES:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.0113 },
  "TRIGLYCERIDES:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.0113 },

  // Creatinine
  "CREATININE:mg/dL": { standardUnit: "µmol/L", conversionFactor: 88.4 },
  "CREATININE:mg/dl": { standardUnit: "µmol/L", conversionFactor: 88.4 },

  // Urea/BUN
  "BUN:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.357 },
  "BUN:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.357 },
  "UREA:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.357 },
  "UREA:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.357 },

  // Bilirubin
  "BILIRUBIN:mg/dL": { standardUnit: "µmol/L", conversionFactor: 17.1 },
  "BILIRUBIN:mg/dl": { standardUnit: "µmol/L", conversionFactor: 17.1 },
  "TOTAL BILIRUBIN:mg/dL": { standardUnit: "µmol/L", conversionFactor: 17.1 },
  "TOTAL BILIRUBIN:mg/dl": { standardUnit: "µmol/L", conversionFactor: 17.1 },

  // Calcium
  "CALCIUM:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.25 },
  "CALCIUM:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.25 },

  // Hemoglobin
  "HEMOGLOBIN:g/dL": { standardUnit: "g/L", conversionFactor: 10 },
  "HEMOGLOBIN:g/dl": { standardUnit: "g/L", conversionFactor: 10 },
  "HGB:g/dL": { standardUnit: "g/L", conversionFactor: 10 },
  "HGB:g/dl": { standardUnit: "g/L", conversionFactor: 10 },

  // Albumin
  "ALBUMIN:g/dL": { standardUnit: "g/L", conversionFactor: 10 },
  "ALBUMIN:g/dl": { standardUnit: "g/L", conversionFactor: 10 },

  // Protein
  "PROTEIN:g/dL": { standardUnit: "g/L", conversionFactor: 10 },
  "PROTEIN:g/dl": { standardUnit: "g/L", conversionFactor: 10 },
  "TOTAL PROTEIN:g/dL": { standardUnit: "g/L", conversionFactor: 10 },
  "TOTAL PROTEIN:g/dl": { standardUnit: "g/L", conversionFactor: 10 },

  // Tumor markers - most are already in standard units (ng/mL, U/mL)
  // but some labs use different units
  "PSA:µg/L": { standardUnit: "ng/mL", conversionFactor: 1 }, // µg/L = ng/mL
  "PSA:ug/L": { standardUnit: "ng/mL", conversionFactor: 1 },
  "CEA:µg/L": { standardUnit: "ng/mL", conversionFactor: 1 },
  "CEA:ug/L": { standardUnit: "ng/mL", conversionFactor: 1 },
  "AFP:µg/L": { standardUnit: "ng/mL", conversionFactor: 1 },
  "AFP:ug/L": { standardUnit: "ng/mL", conversionFactor: 1 },

  // CA 19-9 - some labs use kU/L instead of U/mL
  "CA 19-9:kU/L": { standardUnit: "U/mL", conversionFactor: 1 }, // kU/L = U/mL
  "CA 19-9:KU/L": { standardUnit: "U/mL", conversionFactor: 1 },

  // CA 125
  "CA 125:kU/L": { standardUnit: "U/mL", conversionFactor: 1 },
  "CA 125:KU/L": { standardUnit: "U/mL", conversionFactor: 1 },

  // Additional metabolic markers
  "MAGNESIUM:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.411 },
  "MAGNESIUM:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.411 },
  "PHOSPHATE:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.323 },
  "PHOSPHATE:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.323 },
  "PHOSPHORUS:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.323 },
  "PHOSPHORUS:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.323 },
  "URIC ACID:mg/dL": { standardUnit: "µmol/L", conversionFactor: 59.48 },
  "URIC ACID:mg/dl": { standardUnit: "µmol/L", conversionFactor: 59.48 },

  // Iron studies
  "IRON:µg/dL": { standardUnit: "µmol/L", conversionFactor: 0.179 },
  "IRON:ug/dL": { standardUnit: "µmol/L", conversionFactor: 0.179 },
  "FERRITIN:ng/mL": { standardUnit: "µg/L", conversionFactor: 1 },
  "FERRITIN:ng/ml": { standardUnit: "µg/L", conversionFactor: 1 },

  // Vitamins
  "VITAMIN B12:pg/mL": { standardUnit: "pmol/L", conversionFactor: 0.738 },
  "VITAMIN B12:pg/ml": { standardUnit: "pmol/L", conversionFactor: 0.738 },
  "FOLATE:ng/mL": { standardUnit: "nmol/L", conversionFactor: 2.266 },
  "FOLATE:ng/ml": { standardUnit: "nmol/L", conversionFactor: 2.266 },
  "VITAMIN D:ng/mL": { standardUnit: "nmol/L", conversionFactor: 2.496 },
  "VITAMIN D:ng/ml": { standardUnit: "nmol/L", conversionFactor: 2.496 },
  "25-OH VITAMIN D:ng/mL": { standardUnit: "nmol/L", conversionFactor: 2.496 },
  "25-OH VITAMIN D:ng/ml": { standardUnit: "nmol/L", conversionFactor: 2.496 },

  // Hormones
  "CORTISOL:µg/dL": { standardUnit: "nmol/L", conversionFactor: 27.59 },
  "CORTISOL:ug/dL": { standardUnit: "nmol/L", conversionFactor: 27.59 },
  "TESTOSTERONE:ng/dL": { standardUnit: "nmol/L", conversionFactor: 0.0347 },
  "TESTOSTERONE:ng/dl": { standardUnit: "nmol/L", conversionFactor: 0.0347 },
  "ESTRADIOL:pg/mL": { standardUnit: "pmol/L", conversionFactor: 3.671 },
  "ESTRADIOL:pg/ml": { standardUnit: "pmol/L", conversionFactor: 3.671 },
  "PROGESTERONE:ng/mL": { standardUnit: "nmol/L", conversionFactor: 3.18 },
  "PROGESTERONE:ng/ml": { standardUnit: "nmol/L", conversionFactor: 3.18 },

  // Coagulation
  "FIBRINOGEN:mg/dL": { standardUnit: "g/L", conversionFactor: 0.01 },
  "FIBRINOGEN:mg/dl": { standardUnit: "g/L", conversionFactor: 0.01 },
  "D-DIMER:ng/mL": { standardUnit: "µg/L", conversionFactor: 1 },
  "D-DIMER:ng/ml": { standardUnit: "µg/L", conversionFactor: 1 },
};

/**
 * Standard reference ranges in standard units.
 * These override the registry when a conversion is applied.
 */
const STANDARD_REFERENCE_RANGES: Record<
  string,
  { min: number; max: number; unit: string }
> = {
  // Glucose (SI units)
  GLUCOSE: { min: 3.9, max: 5.6, unit: "mmol/L" },

  // Cholesterol (SI units)
  CHOLESTEROL: { min: 0, max: 5.2, unit: "mmol/L" },
  LDL: { min: 0, max: 3.4, unit: "mmol/L" },
  HDL: { min: 1.0, max: 999, unit: "mmol/L" }, // Higher is better

  // Triglycerides (SI units)
  TRIGLYCERIDES: { min: 0, max: 1.7, unit: "mmol/L" },

  // Creatinine (SI units)
  CREATININE: { min: 62, max: 106, unit: "µmol/L" }, // Male range, female is lower

  // BUN/Urea (SI units)
  BUN: { min: 2.5, max: 7.1, unit: "mmol/L" },
  UREA: { min: 2.5, max: 7.1, unit: "mmol/L" },

  // Bilirubin (SI units)
  BILIRUBIN: { min: 0, max: 21, unit: "µmol/L" },
  "TOTAL BILIRUBIN": { min: 0, max: 21, unit: "µmol/L" },

  // Calcium (SI units)
  CALCIUM: { min: 2.2, max: 2.6, unit: "mmol/L" },

  // Hemoglobin (SI units)
  HEMOGLOBIN: { min: 130, max: 170, unit: "g/L" }, // Male range
  HGB: { min: 130, max: 170, unit: "g/L" },

  // Albumin (SI units)
  ALBUMIN: { min: 35, max: 50, unit: "g/L" },

  // Protein (SI units)
  PROTEIN: { min: 60, max: 80, unit: "g/L" },
  "TOTAL PROTEIN": { min: 60, max: 80, unit: "g/L" },
};

export type StandardizedBiomarker = {
  value: number;
  unit: string;
  referenceMin: number | null;
  referenceMax: number | null;
  wasConverted: boolean;
  originalValue?: number;
  originalUnit?: string;
};

/**
 * Standardizes a biomarker value and unit to international standard.
 * Also adjusts reference ranges if conversion is applied.
 */
export function standardizeBiomarker(
  biomarkerName: string,
  value: number,
  unit: string,
  referenceMin: number | null,
  referenceMax: number | null,
): StandardizedBiomarker {
  const normalizedName = biomarkerName.toUpperCase().trim();
  const normalizedUnit = unit.trim();

  // Check if conversion is needed
  const conversionKey = `${normalizedName}:${normalizedUnit}`;
  const conversion = UNIT_CONVERSIONS[conversionKey];

  if (!conversion) {
    // No conversion needed - return as-is
    return {
      value,
      unit: normalizedUnit,
      referenceMin,
      referenceMax,
      wasConverted: false,
    };
  }

  // Apply conversion
  const convertedValue = value * conversion.conversionFactor;

  // Use standard reference range if available
  const standardRange = STANDARD_REFERENCE_RANGES[normalizedName];
  const convertedMin = standardRange?.min ?? null;
  const convertedMax = standardRange?.max ?? null;

  return {
    value: convertedValue,
    unit: conversion.standardUnit,
    referenceMin: convertedMin,
    referenceMax: convertedMax,
    wasConverted: true,
    originalValue: value,
    originalUnit: normalizedUnit,
  };
}

/**
 * Checks if a biomarker name and unit combination has a known conversion.
 */
export function hasUnitConversion(
  biomarkerName: string,
  unit: string,
): boolean {
  const normalizedName = biomarkerName.toUpperCase().trim();
  const normalizedUnit = unit.trim();
  const conversionKey = `${normalizedName}:${normalizedUnit}`;
  return Object.hasOwn(UNIT_CONVERSIONS, conversionKey);
}

/**
 * Gets the standard unit for a biomarker if it has conversions defined.
 */
export function getStandardUnit(biomarkerName: string): string | null {
  const normalizedName = biomarkerName.toUpperCase().trim();

  // Find any conversion rule for this biomarker
  for (const key of Object.keys(UNIT_CONVERSIONS)) {
    if (key.startsWith(`${normalizedName}:`)) {
      return UNIT_CONVERSIONS[key]?.standardUnit ?? null;
    }
  }

  return null;
}
