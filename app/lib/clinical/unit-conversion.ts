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
  // Urea is the whole molecule (MW 60.0553), unlike BUN's nitrogen mass.
  "UREA:mg/dL": { standardUnit: "mmol/L", conversionFactor: 0.1665 },
  "UREA:mg/dl": { standardUnit: "mmol/L", conversionFactor: 0.1665 },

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

  // The reporting laboratory's interval is part of the source result. Convert
  // its bounds with the same factor as the value; never replace it with a
  // generic name-based range (which can vary by lab, age, sex, and method).
  const convertedMin =
    referenceMin == null ? null : referenceMin * conversion.conversionFactor;
  const convertedMax =
    referenceMax == null ? null : referenceMax * conversion.conversionFactor;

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
