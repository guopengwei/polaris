import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TrialCandidateAssessmentView } from "~/components/dashboard/trials/trial-candidate-assessment-view";
import type {
  AssessmentPresentation,
  CandidatePresentation,
} from "~/lib/trial-candidate-assessment";

const candidate: CandidatePresentation = {
  id: "candidate-1",
  clusterId: "cluster:ClinicalTrials.gov:NCT00000001",
  registryVersionId: "rv-1",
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
  orderingFactors: [
    {
      factor: "unresolved-criteria",
      direction: "lower-first",
      value: 1,
      missingValueTreatment: "last",
      explanation: "1 criterion finding remains unknown",
    },
  ],
  interventions: [
    {
      sourceName: "Study Drug",
      type: "DRUG",
      modalities: ["small molecule"],
      mechanisms: ["kinase inhibition"],
      targets: ["ALK"],
      combination: false,
      provenance: "rv-1#interventions/0",
    },
  ],
  phases: ["PHASE2"],
  sites: [
    {
      id: "site-1",
      name: "Cancer Center",
      status: "RECRUITING",
      country: "United States",
      city: "Seattle",
      precision: "city",
      remoteParticipation: "unknown",
      contacts: [
        {
          id: "contact-1",
          role: "Central contact",
          email: "trials@example.org",
          source: "ClinicalTrials.gov",
          retrievedAt: "2026-08-13T09:00:00.000Z",
          checkedAt: "2026-08-13T10:00:00.000Z",
        },
      ],
    },
  ],
  freshness: "stale",
  featured: true,
  accountingState: "featured",
  accountingReason: "Selected for the bounded Review Portfolio",
  safeNextAction: "Prepare questions for the qualified care team.",
};

const presentation: AssessmentPresentation = {
  assessmentId: "assessment-1",
  patientId: "patient-1",
  contractVersion: "trial-candidate-assessment/1",
  lifecycle: "stale",
  safetyNotice:
    "Polaris supports screening and discussion. It does not confirm eligibility.",
  coverageSummary: "ClinicalTrials.gov: partial (1 retained from 2 records)",
  sourceWarnings: ["ClinicalTrials.gov coverage was partial"],
  portfolio: [candidate],
  candidatePage: { items: [candidate], total: 1, nextCursor: null },
  actions: ["view-candidate", "create-discussion-packet"],
  reviewHistory: [],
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
    expect(screen.getAllByText("Possible with questions")).not.toHaveLength(0);
    expect(
      screen.getAllByText("Current ECOG performance status"),
    ).not.toHaveLength(0);
    expect(screen.getAllByText("Stale registry evidence")).not.toHaveLength(0);
    expect(
      screen.getAllByText("ECOG performance status 0 or 1"),
    ).not.toHaveLength(0);
    expect(screen.getAllByText("Registry Version")).not.toHaveLength(0);
    expect(screen.getAllByText(/trials@example.org/)).not.toHaveLength(0);
    expect(screen.getByText("More candidate filters")).not.toBeNull();
    expect(screen.getByLabelText("Criterion state")).not.toBeNull();
    expect(screen.getByLabelText("Maximum distance (km)")).not.toBeNull();
    expect(screen.getByLabelText("Assessment lifecycle")).not.toBeNull();
    expect(screen.queryByText(/% eligible/i)).toBeNull();
  });
});
