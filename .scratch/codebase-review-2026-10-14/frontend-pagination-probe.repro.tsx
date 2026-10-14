import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClinicalTrialResultsExperience } from "~/components/dashboard/trials/clinical-trial-results-experience";
import { TrialCandidateAssessmentView } from "~/components/dashboard/trials/trial-candidate-assessment-view";
import type {
  AssessmentPresentation,
  CandidatePresentation,
} from "~/lib/trial-candidate-assessment";
import { render } from "../../tests/utils/render";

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
      patientEvidenceRefs: ["evidence-1"],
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
  nctId: "NCT00000001",
  sourceUrl: "https://clinicaltrials.gov/study/NCT00000001",
  relevanceScore: null,
  registryUpdatedAt: "2026-08-13T09:00:00.000Z",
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
  actions: [
    "view-candidate",
    "create-discussion-packet",
    "shortlist-candidate",
  ],
  reviewHistory: [],
  snapshotId: "snapshot-1",
  snapshotCreatedAt: "2026-08-12T09:00:00.000Z",
  audience: "patient",
};


describe("whole-codebase review repro", () => {
  it("reuses the initial cursor after reaching the terminal v5 page", async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      items: [{...candidate, id: "candidate-2", title: "Second candidate"}], total: 2, nextCursor: null,
    }), {status: 200, headers: {"Content-Type": "application/json"}}));
    vi.stubGlobal("fetch", request);
    const view = render(<ClinicalTrialResultsExperience presentation={{...presentation,
      contractVersion:"trial-candidate-assessment/5", candidatePage:{items:[candidate], total:2, nextCursor:"cursor-initial"}
    }} />);
    const button = screen.getByRole("button", {name:/load more/i});
    fireEvent.click(button);
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText("Second candidate")).toBeTruthy());
    expect(screen.getByRole("button", {name:/load more/i})).toBeTruthy();
    fireEvent.click(screen.getByRole("button", {name:/load more/i}));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(request.mock.calls[1][0]).toContain("cursor=cursor-initial");
    view.unmount();
    vi.unstubAllGlobals();
  });
});
