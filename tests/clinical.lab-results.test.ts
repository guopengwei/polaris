import { describe, expect, it } from "vitest";

import {
  assessLabResult,
  classifyLabResult,
  isEligibleLabResult,
  normalizeLabResultName,
  projectLabFlag,
} from "~/lib/clinical/lab-results";

describe("lab result clinical classification", () => {
  it("classifies tumor markers as cancer biomarkers", () => {
    const result = classifyLabResult({
      name: "CA19-9",
      resultType: "numeric",
      value: 45.2,
      unit: "U/mL",
      referenceMin: 0,
      referenceMax: 37,
    });

    expect(result.name).toBe("CA 19-9");
    expect(result.category).toBe("cancer_biomarker");
    expect(result.relevanceReasons).toEqual([
      "outside_range",
      "oncology_relevant",
    ]);
    expect(result.eligible).toBe(true);
  });

  it("keeps common cancer-care monitoring labs even when in range", () => {
    const result = classifyLabResult({
      name: "Hemoglobin",
      resultType: "numeric",
      value: 142,
      unit: "g/L",
      referenceMin: 130,
      referenceMax: 170,
    });

    expect(result.name).toBe("HEMOGLOBIN");
    expect(result.category).toBe("blood_counts");
    expect(result.relevanceReasons).toEqual(["cancer_care_monitoring"]);
    expect(result.eligible).toBe(true);
  });

  it("keeps abnormal non-cancer labs with outside-range relevance", () => {
    const result = classifyLabResult({
      name: "ALT",
      resultType: "numeric",
      value: 88,
      unit: "U/L",
      referenceMin: 7,
      referenceMax: 56,
    });

    expect(result.category).toBe("liver_nutrition");
    expect(result.relevanceReasons).toEqual([
      "outside_range",
      "cancer_care_monitoring",
    ]);
    expect(result.eligible).toBe(true);
  });

  it("skips normal routine labs that are not cancer-care monitoring results", () => {
    const result = classifyLabResult({
      name: "Vitamin D",
      resultType: "numeric",
      value: 80,
      unit: "nmol/L",
      referenceMin: 50,
      referenceMax: 250,
    });

    expect(result.category).toBe("metabolic_endocrine");
    expect(result.relevanceReasons).toEqual([]);
    expect(result.eligible).toBe(false);
  });

  it("keeps negative molecular findings as oncology-relevant qualitative rows", () => {
    const result = classifyLabResult({
      name: "KRAS",
      resultType: "qualitative",
      stringValue: "No somatic mutation detected (wild-type)",
    });

    expect(result.category).toBe("cancer_biomarker");
    expect(result.relevanceReasons).toEqual(["oncology_relevant"]);
    expect(result.eligible).toBe(true);
  });

  it("retains microbiology culture rows for cancer-care monitoring", () => {
    const result = classifyLabResult({
      name: "Aerobic culture",
      resultType: "qualitative",
      stringValue: "Negative",
    });

    expect(result.category).toBe("other_relevant");
    expect(result.relevanceReasons).toContain("cancer_care_monitoring");
    expect(result.eligible).toBe(true);
    expect(isEligibleLabResult(result)).toBe(true);
  });

  it("normalizes names through existing biomarker aliases", () => {
    expect(normalizeLabResultName("serum ca125")).toBe("CA 125");
  });

  it("projects legacy flattened renal bounds without merging them into gene findings", () => {
    const stored = {
      biomarker: "EGFR",
      resultType: "qualitative",
      stringValue: ">90 mL/min/1.73m²",
      unit: "",
      category: "cancer_biomarker",
      isFlagged: false,
      relevanceReasons: '["oncology_relevant"]',
    };
    expect(projectLabFlag(stored)).toMatchObject({
      biomarker: "eGFR",
      stringValue: ">90",
      unit: "mL/min/1.73m²",
      category: "kidney_electrolytes",
      relevanceReasons: '["cancer_care_monitoring"]',
    });
    expect(
      projectLabFlag({ ...stored, stringValue: "Positive" }),
    ).toMatchObject({
      biomarker: "EGFR",
      category: "cancer_biomarker",
      isFlagged: true,
    });
    expect(stored.biomarker).toBe("EGFR");
  });

  it("does not infer a reference interval from the biomarker name", () => {
    const result = classifyLabResult({
      name: "CA 19-9",
      resultType: "numeric",
      value: 45.2,
      unit: "U/mL",
    });

    expect(result.relevanceReasons).toEqual(["oncology_relevant"]);
  });
});

describe("lab result assessment", () => {
  it("treats null values and missing intervals as not assessed", () => {
    expect(
      assessLabResult({
        resultType: "numeric",
        value: null,
        referenceMin: 0,
        referenceMax: 10,
      }),
    ).toBe("not_assessed");
    expect(assessLabResult({ resultType: "numeric", value: 5 })).toBe(
      "not_assessed",
    );
  });

  it("supports source-provided one-sided intervals", () => {
    expect(
      assessLabResult({
        resultType: "numeric",
        value: 11,
        referenceMax: 10,
      }),
    ).toBe("above_range");
    expect(
      assessLabResult({
        resultType: "numeric",
        value: 2,
        referenceMin: 3,
      }),
    ).toBe("below_range");
    expect(
      assessLabResult({
        resultType: "numeric",
        value: 5,
        referenceMin: 3,
      }),
    ).toBe("within_range");
  });

  it("keeps explicit source flags without inventing bounds", () => {
    expect(
      assessLabResult({
        resultType: "numeric",
        value: 5,
        isFlagged: true,
      }),
    ).toBe("flagged");
    expect(
      assessLabResult({
        resultType: "qualitative",
        isFlagged: true,
      }),
    ).toBe("flagged");
  });

  it("does not assess an invalid reversed interval", () => {
    expect(
      assessLabResult({
        resultType: "numeric",
        value: 5,
        referenceMin: 10,
        referenceMax: 1,
      }),
    ).toBe("not_assessed");
  });
});
