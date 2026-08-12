import { describe, expect, it } from "vitest";

import { en } from "~/lib/i18n/locales/en";
import { createBiomarkerEntrySchema } from "~/lib/validations/patient-insights";

function numericEntry(overrides: Record<string, string> = {}) {
  return {
    intent: "biomarker:create",
    biomarker: "Glucose",
    resultType: "numeric",
    value: "1.5",
    unit: "mmol/L",
    referenceMin: "1.0",
    referenceMax: "2.0",
    observedAt: "2026-08-08",
    ...overrides,
  };
}

describe("biomarker numeric validation", () => {
  it("parses finite numbers using the selected locale", () => {
    const result = createBiomarkerEntrySchema(en, "de").safeParse(
      numericEntry({
        value: "1.234,5",
        referenceMin: "1.000,0",
        referenceMax: "2.000,0",
      }),
    );

    expect(result.success).toBe(true);
    if (!result.success || result.data.resultType !== "numeric") return;
    expect(result.data.value).toBe(1234.5);
    expect(result.data.referenceMin).toBe(1000);
    expect(result.data.referenceMax).toBe(2000);
  });

  it.each(["12mg", "Infinity", "NaN"])(
    "rejects an invalid numeric value: %s",
    (value) => {
      const result = createBiomarkerEntrySchema(en).safeParse(
        numericEntry({ value }),
      );
      expect(result.success).toBe(false);
    },
  );

  it("requires a unit for numeric results", () => {
    const result = createBiomarkerEntrySchema(en).safeParse(
      numericEntry({ unit: "" }),
    );
    expect(result.success).toBe(false);
  });
});
