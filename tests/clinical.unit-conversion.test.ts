import { describe, expect, it } from "vitest";

import { standardizeBiomarker } from "~/lib/clinical/unit-conversion";

describe("lab unit conversion", () => {
  it("converts the source reference interval with the result", () => {
    const result = standardizeBiomarker("GLUCOSE", 100, "mg/dL", 70, 99);

    expect(result.value).toBeCloseTo(5.55);
    expect(result.unit).toBe("mmol/L");
    expect(result.referenceMin).toBeCloseTo(3.885);
    expect(result.referenceMax).toBeCloseTo(5.4945);
  });

  it("preserves one-sided source intervals", () => {
    const result = standardizeBiomarker("CREATININE", 1.2, "mg/dL", null, 1.3);

    expect(result.referenceMin).toBeNull();
    expect(result.referenceMax).toBeCloseTo(114.92);
  });

  it("does not manufacture an interval when the source omitted it", () => {
    const result = standardizeBiomarker("HEMOGLOBIN", 13, "g/dL", null, null);

    expect(result.value).toBe(130);
    expect(result.referenceMin).toBeNull();
    expect(result.referenceMax).toBeNull();
  });

  it("distinguishes whole-urea mass from BUN nitrogen mass", () => {
    const urea = standardizeBiomarker("UREA", 60.0553, "mg/dL", 18, 48);
    const bun = standardizeBiomarker("BUN", 28.01, "mg/dL", 7, 20);

    expect(urea.value).toBeCloseTo(10, 2);
    expect(urea.referenceMin).toBeCloseTo(2.997, 3);
    expect(urea.referenceMax).toBeCloseTo(7.992, 3);
    expect(bun.value).toBeCloseTo(10, 2);
  });
});
