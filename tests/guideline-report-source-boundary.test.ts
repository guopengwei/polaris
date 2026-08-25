import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("guideline report source boundary", () => {
  it("keeps raw guideline sections out of every report presentation", () => {
    const reportPresenters = [
      "app/components/guideline/ExecutiveSummaryTab.tsx",
      "app/components/guideline/DoctorQuestionsTab.tsx",
      "app/components/patient/guideline/GuidelinePatientOverview.tsx",
      "app/components/guideline/CaregiverGuidelinesContent.tsx",
      "app/components/dashboard/guidelines/guideline-report-utils.ts",
    ];

    for (const path of reportPresenters) {
      const presenter = source(path);
      expect(presenter, path).not.toContain("referenceSections");
      expect(presenter, path).not.toContain("primaryGuidelineSection");
    }

    for (const path of reportPresenters.filter(
      (path) => !path.endsWith("CaregiverGuidelinesContent.tsx"),
    )) {
      expect(source(path), path).not.toContain("guidelineReference");
    }
  });
});
