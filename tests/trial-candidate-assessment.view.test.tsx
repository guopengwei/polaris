import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TrialCandidateAssessmentView } from "~/components/dashboard/trials/trial-candidate-assessment-view";
import type { AssessmentPresentation } from "~/lib/trial-candidate-assessment";

const presentation: AssessmentPresentation = {
  assessmentId: "assessment-1",
  patientId: "patient-1",
  contractVersion: "trial-candidate-assessment/1",
  lifecycle: "stale",
  safetyNotice:
    "Polaris supports screening and discussion. It does not confirm eligibility.",
  coverageSummary: "ClinicalTrials.gov: partial (1 retained from 2 records)",
  sourceWarnings: ["ClinicalTrials.gov coverage was partial"],
  portfolioCandidateIds: ["candidate-1"],
  actions: ["view-candidate", "create-discussion-packet"],
  candidates: [
    {
      id: "candidate-1",
      title: "Long-form evidence study",
      sourceLabel: "ClinicalTrials.gov record NCT00000001",
      reviewTier: "possible-with-questions",
      tierReasons: ["Important criteria remain unknown"],
      unknowns: ["Current ECOG performance status"],
      conflicts: [],
      criterionFindings: [
        {
          criterionId: "criterion-1",
          criterionText: "ECOG performance status 0 or 1",
          criterionKind: "inclusion",
          state: "unknown",
          patientEvidenceRefs: [],
          registryEvidenceRef: "rv-1#criterion-1",
          missingEvidence: ["Current ECOG performance status"],
          method: "manual-review",
          methodVersion: "conflict/1",
        },
      ],
      interventions: [],
      phases: ["PHASE2"],
      sites: [],
      freshness: "stale",
      featured: true,
    },
  ],
};

describe("Trial Candidate Assessment view", () => {
  it("presents safety, partial coverage, unknowns, freshness, and exact criteria semantically", () => {
    render(<TrialCandidateAssessmentView presentation={presentation} />);

    expect(
      screen.getByRole("heading", { name: "Review Portfolio" }),
    ).not.toBeNull();
    expect(screen.getByRole("note").textContent).toContain(
      "does not confirm eligibility",
    );
    expect(screen.getByRole("status").textContent).toContain("partial");
    expect(screen.getByText("Possible with questions")).not.toBeNull();
    expect(screen.getByText("Current ECOG performance status")).not.toBeNull();
    expect(screen.getByText("Stale registry evidence")).not.toBeNull();
    expect(screen.getByText("ECOG performance status 0 or 1")).not.toBeNull();
    expect(screen.queryByText(/% eligible/i)).toBeNull();
  });
});
