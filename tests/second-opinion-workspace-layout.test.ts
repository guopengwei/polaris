import { describe, expect, it } from "vitest";
import { resolveSecondOpinionDisplayLayout } from "~/lib/second-opinion/display-layout";

describe("second-opinion workspace layout", () => {
  it("removes nested report chrome when embedded in the V2 workspace", () => {
    expect(resolveSecondOpinionDisplayLayout(true, "simple")).toEqual({
      showReportHeader: false,
      showViewModeToggle: false,
      showPatientOverview: false,
      showClinicalDetails: true,
      showMedicalNotice: false,
    });
  });

  it("preserves the complete standalone legacy report layout", () => {
    expect(resolveSecondOpinionDisplayLayout(false, "simple")).toEqual({
      showReportHeader: true,
      showViewModeToggle: true,
      showPatientOverview: true,
      showClinicalDetails: false,
      showMedicalNotice: true,
    });
  });
});
