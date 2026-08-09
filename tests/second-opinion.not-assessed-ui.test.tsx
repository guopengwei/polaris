import { render, screen } from "@testing-library/react";
import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { CriticalIssuesTab } from "~/components/second-opinion/CriticalIssuesTab";
import { TreatmentOptionsTab } from "~/components/second-opinion/TreatmentOptionsTab";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const report: SecondOpinionPayload = {
  assessmentStatus: "not_assessed",
  executiveSummary: "The report could not be assessed.",
  overallConfidence: "low",
  diagnosticCertainty: {
    assessment: "not_assessed",
    confidence: "low",
    explanation: "The necessary source records were not supplied.",
    differentialDiagnoses: [],
    recommendedTests: [],
    diagnosticQuality: "Insufficient evidence for assessment.",
  },
  treatmentReview: {
    currentApproachAssessment: "The current approach was not assessed.",
    alignmentWithStandards: "Guideline alignment was not assessed.",
    alternativeOptions: [],
    clinicalTrialMatching: [],
    emergingTherapies: [],
  },
  gapsIdentified: [],
  redFlags: [],
  questionsForOncologist: [],
  patientActions: [],
  candidAssessment: "Clinician review is required.",
  keyTakeaways: [],
};

function renderWithI18n(node: ReactNode) {
  return render(
    <I18nProvider dictionary={en} language="en">
      {node}
    </I18nProvider>,
  );
}

describe("not-assessed second-opinion UI", () => {
  it("does not turn an empty critical-issues result into a green all-clear", () => {
    renderWithI18n(<CriticalIssuesTab report={report} />);

    expect(screen.queryByText("✓ No Critical Issues Identified")).toBeNull();
    expect(
      screen.getByText("Insufficient evidence for assessment."),
    ).toBeTruthy();
  });

  it("does not turn missing treatment options into an optimal-care claim", () => {
    renderWithI18n(<TreatmentOptionsTab report={report} />);

    expect(screen.queryByText("✓ Current Approach Appears Optimal")).toBeNull();
    expect(
      screen.getAllByText("The current approach was not assessed."),
    ).not.toHaveLength(0);
  });
});
