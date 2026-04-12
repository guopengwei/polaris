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
      },
    ]);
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
      },
      {
        type: "qualitative",
        name: "HER2",
        value: "2+",
        observedAt: "2025-01-15",
      },
    ]);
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
      },
    ]);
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
      },
    ]);
  });
});
