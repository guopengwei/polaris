import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrialAssessmentProgress } from "~/components/dashboard/trials/trial-assessment-progress";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import { trialProgressCopy } from "~/lib/i18n/trial-progress-copy";

const preview = {
  assessed: 4,
  total: 100,
  candidates: [
    {
      nctId: "NCT00000001",
      title: "Synthetic trial",
      rationale: "Age requires confirmation",
      missingInformation: ["Age"],
    },
  ],
};
describe("incremental trial results", () => {
  it("clearly labels incomplete results and keeps completed findings available", () => {
    render(
      <I18nProvider language="en" dictionary={en}>
        <TrialAssessmentProgress preview={preview} />
      </I18nProvider>,
    );
    expect(screen.getByRole("status").textContent).toBe(
      "Assessed 4 of 100 candidates",
    );
    expect(screen.getByText(/results are incomplete/)).toBeTruthy();
    expect(screen.getByText("Age requires confirmation")).toBeTruthy();
    expect(screen.getByRole("link").getAttribute("href")).toBe(
      "https://clinicaltrials.gov/study/NCT00000001",
    );
  });
  it("provides progress copy and coverage placeholders in every supported locale", () => {
    expect(Object.keys(trialProgressCopy)).toHaveLength(16);
    for (const copy of Object.values(trialProgressCopy)) {
      expect(copy.assessedTemplate).toContain("{count}");
      expect(copy.assessedTemplate).toContain("{total}");
      expect(copy.partialNotice.length).toBeGreaterThan(20);
    }
  });
});
