import { render, screen } from "@testing-library/react";
import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { describe, expect, it } from "vitest";

import { ExecutiveSummaryTab } from "~/components/second-opinion/ExecutiveSummaryTab";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const report: SecondOpinionPayload = {
  assessmentStatus: "assessed",
  executiveSummary: "Patient-specific summary",
  overallConfidence: "high",
  diagnosticCertainty: {
    assessment: "high",
    confidence: "high",
    explanation: "Supported by the supplied records.",
    diagnosticQuality: "The diagnosis is documented.",
    differentialDiagnoses: [],
    recommendedTests: [],
  },
  treatmentReview: {
    currentApproachAssessment: "The current approach was reviewed.",
    alignmentWithStandards: "The supplied guideline was reviewed.",
    alternativeOptions: [],
    clinicalTrialMatching: [],
    emergingTherapies: [],
  },
  gapsIdentified: [],
  redFlags: [],
  questionsForOncologist: [],
  patientActions: [],
  candidAssessment: "Caregiver-only assessment.",
  keyTakeaways: [],
};

describe("second-opinion executive summary", () => {
  it("does not repeat the report title inside an embedded workspace", () => {
    render(
      <I18nProvider dictionary={en} language="en">
        <ExecutiveSummaryTab report={report} showAssessmentSummary={false} />
      </I18nProvider>,
    );

    expect(
      screen.queryByRole("heading", { name: "Independent Second Opinion" }),
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Executive Summary" }),
    ).toBeTruthy();
    expect(screen.getByText("Patient-specific summary")).toBeTruthy();
  });
});
