import { describe, expect, it } from "vitest";

import { __private__ } from "~/lib/documents/structured-extraction";

describe("structured extraction normalization", () => {
  it("normalizes valid documentDate values", () => {
    const result = __private__.normaliseStructuredPayload({
      documentDate: "2025-01-15",
    });

    expect(result.documentDate).toBe("2025-01-15");
  });

  it("normalizes international date formats (DD-MM-YYYY)", () => {
    // The system now supports international formats
    const result = __private__.normaliseStructuredPayload({
      documentDate: "15-01-2025", // European format
    });

    expect(result.documentDate).toBe("2025-01-15");
  });

  it("keeps qualitative biomarker results when the model returns them in `value`", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "KRAS",
            value: "No somatic mutation detected (wild-type)",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.biomarkers).toEqual([
      {
        type: "qualitative",
        name: "KRAS",
        value: "No somatic mutation detected (wild-type)",
        observedAt: "2025-01-15",
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("treats percent/plus qualitative values as qualitative even if they start numeric", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "PD-L1",
            value: "10%",
            date: "2025-01-15",
          },
          {
            name: "HER2",
            value: "2+",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.biomarkers).toEqual([
      {
        type: "qualitative",
        name: "PD L1",
        value: "10%",
        observedAt: "2025-01-15",
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
      {
        type: "qualitative",
        name: "HER2",
        value: "2+",
        observedAt: "2025-01-15",
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("parses numeric values when the value is a strict number string", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "CA 19-9",
            value: "45.2",
            unit: "U/mL",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.biomarkers).toEqual([
      {
        type: "numeric",
        name: "CA 19-9",
        value: 45.2,
        unit: "U/mL",
        observedAt: "2025-01-15",
        referenceMin: undefined,
        referenceMax: undefined,
        category: "cancer_biomarker",
        relevanceReasons: ["outside_range", "oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("normalizes labResults payloads with category and relevance reasons", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "ALT",
            value: 88,
            unit: "U/L",
            referenceMin: 7,
            referenceMax: 56,
            date: "2025-01-15",
            category: "liver_nutrition",
            relevanceReasons: ["outside_range", "cancer_care_monitoring"],
            sourcePanel: "Comprehensive metabolic panel",
            clinicalNote: "High on report",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([
      {
        type: "numeric",
        name: "ALT",
        value: 88,
        unit: "U/L",
        observedAt: "2025-01-15",
        referenceMin: 7,
        referenceMax: 56,
        category: "liver_nutrition",
        relevanceReasons: ["outside_range", "cancer_care_monitoring"],
        sourcePanel: "Comprehensive metabolic panel",
        clinicalNote: "High on report",
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("accepts legacy biomarkers payloads during the transition", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "KRAS",
            qualitativeValue: "No somatic mutation detected (wild-type)",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([
      {
        type: "qualitative",
        name: "KRAS",
        value: "No somatic mutation detected (wild-type)",
        observedAt: "2025-01-15",
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("drops normal routine labs that do not pass the relevance gate", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Vitamin D",
            value: 80,
            unit: "nmol/L",
            referenceMin: 50,
            referenceMax: 250,
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([]);
  });

  it("keeps normal cancer-care monitoring labs", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 142,
            unit: "g/L",
            referenceMin: 130,
            referenceMax: 170,
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults[0]).toMatchObject({
      type: "numeric",
      name: "HEMOGLOBIN",
      category: "blood_counts",
      relevanceReasons: ["cancer_care_monitoring"],
    });
  });

  it("drops microbiology culture findings from biomarkers", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "Aerobic culture",
            value: "Negative",
            date: "2025-01-15",
          },
          {
            name: "KRAS",
            value: "No somatic mutation detected (wild-type)",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.biomarkers).toEqual([
      {
        type: "qualitative",
        name: "KRAS",
        value: "No somatic mutation detected (wild-type)",
        observedAt: "2025-01-15",
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });
});
