import { describe, expect, it } from "vitest";
import {
  assertClinicalReportReleaseSafe,
  CLINICAL_REPORT_REQUIRES_REVIEW_CODE,
  type ClinicalReportRequiresReviewError,
  collectReportStrings,
  hasUnsafeTreatmentInstruction,
  reportRequiresClinicalReview,
} from "~/lib/clinical/report-release-safety";

describe("clinical report release safety", () => {
  it.each([
    "Pembrolizumab 200 mg every three weeks.",
    "- Start pembrolizumab now.",
    "1. Stop taking the medicine today.",
    "**Increase** the dose immediately.",
  ])("requires clinical review for %s", (instruction) => {
    const report = {
      nested: {
        patientVisibleText: instruction,
      },
    };

    expect(hasUnsafeTreatmentInstruction(collectReportStrings(report))).toBe(
      true,
    );
    expect(reportRequiresClinicalReview(report)).toBe(true);
    expect(() => assertClinicalReportReleaseSafe(report)).toThrowError(
      expect.objectContaining<Partial<ClinicalReportRequiresReviewError>>({
        code: CLINICAL_REPORT_REQUIRES_REVIEW_CODE,
      }),
    );
  });

  it("allows evidence-navigation questions without patient-specific directives", () => {
    const report = {
      recommendation:
        "Ask the treating oncology team whether the cited evidence applies.",
    };

    expect(reportRequiresClinicalReview(report)).toBe(false);
    expect(() => assertClinicalReportReleaseSafe(report)).not.toThrow();
  });
});
