import {
  fireEvent,
  render as renderTree,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ClinicalTrialResultsExperience } from "~/components/dashboard/trials/clinical-trial-results-experience";
import { TrialCandidateAssessmentView } from "~/components/dashboard/trials/trial-candidate-assessment-view";
import { I18nProvider } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type {
  AssessmentPresentation,
  CandidatePresentation,
} from "~/lib/trial-candidate-assessment";
import { render } from "./utils/render";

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

describe("Trial Candidate Assessment view", () => {
  it("leads v5 with one three-answer Review Portfolio card", () => {
    const threeAnswerCandidate: CandidatePresentation = {
      ...candidate,
      canonicalRank: 1,
      rankingReasons: ["Clinical relevance precedes site distance."],
      portfolioStatus: "featured",
      clinicalRelevance: {
        policyVersion: "clinical-relevance/1",
        strength: "exact-phenotype",
        summary:
          "Verified patient evidence aligns with the study's exact cancer type.",
        factors: [],
        patientEvidenceRefs: ["evidence-1"],
        registryEvidenceRefs: ["rv-1#condition"],
      },
      screeningOutlook: {
        policyVersion: "screening-outlook/1",
        state: "possible-fit-confirmation-needed",
        label: "Possible fit—confirmation needed",
        reasons: [
          "Current ECOG performance status needs confirmation.",
          "Recent laboratory values were not available in the snapshot.",
        ],
        confirmationNeeds: ["Confirm current ECOG performance status."],
        patientEvidenceRefs: [],
        registryEvidenceRefs: ["rv-1#criterion-1"],
        coverage: {
          materialCriteria: 1,
          assessedCriteria: 0,
          unknownCriteria: 1,
          completeParsing: true,
        },
      },
      recruitingSiteProximity: {
        policyVersion: "site-proximity/1",
        status: "definitive",
        siteId: "site-1",
        siteName: "Cancer Center",
        city: "Seattle",
        country: "United States",
        distanceKm: 25,
        originPrecision: "city",
        sitePrecision: "city",
        freshness: "current",
        sourceUpdatedAt: "2026-08-21T00:00:00.000Z",
        sourceEvidenceRefs: ["rv-1#site:site-1"],
        remoteParticipation: "unknown",
        withinTravelPreference: true,
        warning:
          "Registry-listed recruiting does not confirm site capacity or an open enrollment slot.",
      },
    };
    render(
      <ClinicalTrialResultsExperience
        presentation={{
          ...presentation,
          contractVersion: "trial-candidate-assessment/5",
          lifecycle: "current",
          portfolio: [threeAnswerCandidate],
          candidatePage: {
            items: [threeAnswerCandidate],
            total: 1,
            nextCursor: null,
          },
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Review Portfolio" }),
    ).not.toBeNull();
    expect(
      screen.getByRole("article", {
        name: "Rank 1: Long-form evidence study (NCT00000001)",
      }),
    ).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "Why it may fit" }),
    ).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "Screening outlook" }),
    ).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "Nearest recruiting site" }),
    ).not.toBeNull();
    expect(
      screen.getAllByText("Possible fit—confirmation needed").length,
    ).toBeGreaterThan(0);
    const screeningDetails = screen
      .getByText("Review screening details")
      .closest("details");
    expect(screeningDetails).not.toBeNull();
    expect(screeningDetails?.open).toBe(false);
    expect(
      screen
        .getByText("Current ECOG performance status needs confirmation.")
        .closest("details"),
    ).toBeNull();
    expect(
      screen
        .getByText(
          "Recent laboratory values were not available in the snapshot.",
        )
        .closest("details"),
    ).toBe(screeningDetails);
    fireEvent.click(screen.getByText("Review screening details"));
    expect(screeningDetails?.open).toBe(true);
    expect(screen.getByText(/25 km.*straight-line distance/)).not.toBeNull();
    expect(screen.getAllByText("Long-form evidence study")).toHaveLength(1);
    expect(screen.queryByText("Review Priority")).toBeNull();
    expect(screen.getByLabelText("Registry freshness")).not.toBeNull();
  });

  it("turns a patient-safe v4 summary into a readable review guide", () => {
    const reviewQuestions = [
      "Could Study Drug be appropriate given my diagnosis, prior treatments, and goals?",
      "Which of the 31 study requirements still need verification, and what records or tests would answer them?",
      "Is the Seattle study site currently recruiting?",
    ];
    render(
      <ClinicalTrialResultsExperience
        presentation={{
          ...presentation,
          contractVersion: "trial-candidate-assessment/4",
          lifecycle: "current",
          candidatePage: {
            items: [
              {
                ...candidate,
                summaryOnly: true,
                reviewTier: null,
                tierReasons: [],
                unknowns: [],
                conflicts: [],
                criterionFindings: [],
                orderingFactors: [],
                interventions: [],
                patientSummary: {
                  intervention: "Study Drug",
                  sponsor: "Example Sponsor",
                  studyIntent: "A study of Study Drug for lung cancer.",
                  assessmentCoverage: "complete",
                  supportedCount: 0,
                  possibleExclusionCount: 0,
                  questionsCount: 31,
                  reviewQuestions,
                },
              },
            ],
            total: 1,
            nextCursor: null,
          },
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Eligibility review inconclusive" }),
    ).not.toBeNull();
    expect(
      screen.getByText(/could not confirm any of the 31 study requirements/),
    ).not.toBeNull();
    expect(
      screen.getByText("Questions to take to the study team"),
    ).not.toBeNull();
    expect(screen.queryByText("Supported by records")).toBeNull();
    expect(screen.queryByText("Possible concerns")).toBeNull();
    expect(screen.queryByText("Review guide ready")).toBeNull();
    for (const question of reviewQuestions) {
      expect(screen.getByText(question)).not.toBeNull();
    }
    expect(screen.queryByText("Assessment coverage")).toBeNull();
    expect(screen.queryByText("ECOG performance status 0 or 1")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Study and logistics details" }),
    );
    expect(
      screen.getAllByText("A study of Study Drug for lung cancer.").length,
    ).toBeGreaterThan(1);
    expect(screen.getAllByText("Study Drug").length).toBeGreaterThan(0);
  });

  it("does not describe withheld clinical findings as absent", () => {
    render(
      <TrialCandidateAssessmentView
        presentation={{
          ...presentation,
          candidatePage: {
            ...presentation.candidatePage,
            items: [
              {
                ...candidate,
                clinicalReviewWithheld: true,
                criterionFindings: [],
                unknowns: [],
                orderingFactors: [],
              },
            ],
          },
        }}
      />,
    );

    expect(
      screen.queryByText(
        "No inclusion criteria were assessed for this trial candidate.",
      ),
    ).toBeNull();
    expect(
      screen.queryByText(
        "No exclusion criteria were assessed for this trial candidate.",
      ),
    ).toBeNull();
    expect(
      screen.queryByText("None recorded; this does not confirm eligibility."),
    ).toBeNull();
    expect(
      screen.getAllByText("Important criteria remain unknown"),
    ).not.toHaveLength(0);
  });

  it("presents safety, partial coverage, unknowns, freshness, and exact criteria semantically", () => {
    render(<TrialCandidateAssessmentView presentation={presentation} />);

    expect(
      screen.getByRole("heading", { name: "Ranked Trial Candidates" }),
    ).not.toBeNull();
    expect(screen.getByRole("note").textContent).toContain(
      "does not confirm eligibility",
    );
    expect(screen.getByRole("status").textContent).toContain("Complete");
    expect(
      screen.getAllByText("Current ECOG performance status"),
    ).not.toHaveLength(0);
    expect(screen.getAllByText(/Registry freshness: stale/)).not.toHaveLength(
      0,
    );
    expect(
      screen.getAllByText("ECOG performance status 0 or 1"),
    ).not.toHaveLength(0);
    expect(screen.getByLabelText("Criterion state")).not.toBeNull();
    expect(
      screen.getByLabelText("Search title or NCT identifier"),
    ).not.toBeNull();
    expect(screen.queryByText(/% eligible/i)).toBeNull();
    expect(screen.getAllByText("Review Priority")).not.toHaveLength(0);
    expect(
      screen.getAllByRole("link", { name: /NCT00000001/ }),
    ).not.toHaveLength(0);
    expect(
      screen.getAllByRole("heading", { name: /Inclusion criteria/ }),
    ).not.toHaveLength(0);
    expect(
      screen.getAllByRole("heading", { name: /Exclusion criteria/ }),
    ).not.toHaveLength(0);
    expect(
      screen.getAllByText("0 Supported · 0 Not supported · 1 Need review"),
    ).not.toHaveLength(0);
    expect(
      screen.getAllByText(
        "No exclusion criteria were assessed for this trial candidate.",
      ),
    ).not.toHaveLength(0);
    expect(screen.queryByText("0 Met · 0 Not met · 0 Unknown")).toBeNull();
    expect(
      screen.getByText(/Patient Snapshot snapshot-1/).textContent,
    ).toContain("2026-08-12");
    expect(screen.queryByText("Review Portfolio")).toBeNull();
    expect(screen.queryByText("Overview")).toBeNull();
    expect(screen.queryByText("Questions and actions")).toBeNull();
    expect(screen.queryByText("Evidence and sources")).toBeNull();
  });

  it("describes exclusion findings without reversing their clinical meaning", () => {
    const sourceFinding = candidate.criterionFindings[0];
    if (!sourceFinding) throw new Error("Expected criterion fixture");

    render(
      <TrialCandidateAssessmentView
        presentation={{
          ...presentation,
          candidatePage: {
            ...presentation.candidatePage,
            items: [
              {
                ...candidate,
                criterionFindings: [
                  {
                    ...sourceFinding,
                    criterionId: "exclusion-1",
                    criterionKind: "exclusion",
                    state: "met",
                  },
                  {
                    ...sourceFinding,
                    criterionId: "exclusion-2",
                    criterionKind: "exclusion",
                    state: "not_met",
                  },
                ],
              },
            ],
          },
        }}
      />,
    );

    expect(
      screen.getByText("1 Possible exclusions · 1 Ruled out · 0 Need review"),
    ).not.toBeNull();
    expect(screen.getByText("Possible exclusion")).not.toBeNull();
    expect(screen.getByText("Ruled out")).not.toBeNull();
  });

  it("summarizes repeated exclusion concerns without hiding criterion details", () => {
    const sourceFinding = candidate.criterionFindings[0];
    if (!sourceFinding) throw new Error("Expected criterion fixture");

    const exclusionFindings = Array.from({ length: 4 }, (_, index) => ({
      ...sourceFinding,
      criterionId: `exclusion-${index + 1}`,
      criterionText: `Exclusion criterion ${index + 1}`,
      criterionKind: "exclusion" as const,
      state: "met" as const,
    }));

    render(
      <TrialCandidateAssessmentView
        presentation={{
          ...presentation,
          candidatePage: {
            ...presentation.candidatePage,
            items: [{ ...candidate, criterionFindings: exclusionFindings }],
          },
        }}
      />,
    );

    const concernHeading = screen.getByRole("heading", {
      name: "Important concern",
    });
    const concernSection = concernHeading.closest("section");
    if (!concernSection) throw new Error("Expected concern section");

    expect(
      within(concernSection).getByText(
        "4 exclusion criteria may apply. Review the details with the trial team.",
      ),
    ).not.toBeNull();
    expect(
      within(concernSection).queryByText(
        /this exclusion criterion appears met/i,
      ),
    ).toBeNull();
    expect(
      screen.getByText("4 Possible exclusions · 0 Ruled out · 0 Need review"),
    ).not.toBeNull();

    const exclusionHeading = screen.getByRole("heading", {
      name: "Exclusion criteria",
    });
    const exclusionSection = exclusionHeading.closest("section");
    if (!exclusionSection) throw new Error("Expected exclusion section");
    for (let index = 1; index <= 4; index += 1) {
      expect(
        within(exclusionSection).getByText(`Exclusion criterion ${index}`),
      ).not.toBeNull();
    }
    expect(
      within(exclusionSection).getAllByText("Possible exclusion"),
    ).toHaveLength(4);
  });

  it("keeps shortlist state through filtering and presents retry and detail states truthfully", async () => {
    render(
      <ClinicalTrialResultsExperience
        presentation={{
          ...presentation,
          candidatePage: {
            ...presentation.candidatePage,
            items: [{ ...candidate, relevanceScore: 88 }],
          },
        }}
        executionState="retrying"
        attempt={2}
        priorSnapshot
      />,
    );

    expect(screen.getByRole("status").textContent).toContain(
      "Retrying · Attempt 2",
    );
    expect(screen.getByRole("status").textContent).toContain(
      "earlier Patient Snapshot",
    );
    expect(screen.getByText("Relevance Score 88/100")).not.toBeNull();
    expect(screen.queryByText(/88%/)).toBeNull();
    expect(screen.getByText(/restricted for this audience/)).not.toBeNull();
    expect(screen.queryByRole("link", { name: "Email shortlist" })).toBeNull();

    const shortlist = screen.getByRole("checkbox", { name: "Shortlist" });
    fireEvent.click(shortlist);
    const emailLink = screen.getByRole("link", { name: "Email shortlist" });
    expect(emailLink.getAttribute("href")).toContain("mailto:");
    expect(decodeURIComponent(emailLink.getAttribute("href") ?? "")).toContain(
      "Long-form evidence study",
    );
    expect(emailLink.getAttribute("href")).not.toContain("format=email");
    expect(
      screen.getByRole("link", { name: "CSV" }).getAttribute("href"),
    ).toContain("candidate=candidate-1");
    fireEvent.change(
      screen.getByRole("searchbox", {
        name: "Search title or NCT identifier",
      }),
      { target: { value: "does not match" } },
    );
    expect(screen.getByText(/1 shortlisted/)).not.toBeNull();
    const resetButtons = screen.getAllByRole("button", {
      name: "Reset filters",
    });
    expect(resetButtons.length).toBeGreaterThan(0);
    fireEvent.click(resetButtons[0] as HTMLButtonElement);
    expect(
      (
        screen.getByRole("checkbox", {
          name: "Shortlist",
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);

    const detailsButton = screen.getByRole("button", {
      name: "Study and logistics details",
    });
    detailsButton.focus();
    fireEvent.click(detailsButton);
    expect(
      screen.getByRole("dialog", { name: "Long-form evidence study" }),
    ).not.toBeNull();
    expect(screen.getByText(/trials@example.org/)).not.toBeNull();
    expect(screen.getByRole("button", { name: "Close study details" })).toBe(
      document.activeElement,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(detailsButton).toBe(document.activeElement));
  });

  it("keeps shortlist permission independent from export permission", () => {
    render(
      <ClinicalTrialResultsExperience
        presentation={{
          ...presentation,
          actions: ["view-candidate", "create-discussion-packet"],
        }}
      />,
    );

    expect(
      screen.getByRole("navigation", { name: "Results exports" }),
    ).not.toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Shortlist" })).toBeNull();
  });

  it("describes a legacy rerun as refreshing trial results", () => {
    render(
      <ClinicalTrialResultsExperience
        presentation={{ ...presentation, lifecycle: "legacy" }}
        canRerun
      />,
    );

    expect(
      screen.getByRole("button", { name: "Refresh Trial Results" }),
    ).not.toBeNull();
    expect(
      screen.queryByRole("button", { name: "Run a Current Assessment" }),
    ).toBeNull();
  });

  it("offers an authorized user a current assessment from legacy results", () => {
    render(
      <ClinicalTrialResultsExperience
        presentation={{ ...presentation, lifecycle: "legacy" }}
        canRerun
        rerunCreatesCurrentAssessment
      />,
    );

    expect(
      screen.getByRole("button", { name: "Run a Current Assessment" }),
    ).not.toBeNull();
    expect(
      screen.queryByRole("button", { name: "Refresh Trial Results" }),
    ).toBeNull();
  });

  it("presents an empty current assessment as completed and snapshot-bound", () => {
    render(
      <ClinicalTrialResultsExperience
        presentation={{
          ...presentation,
          lifecycle: "current",
          portfolio: [],
          candidatePage: { items: [], total: 0, nextCursor: null },
        }}
        executionState="complete"
        canRerun
        rerunCreatesCurrentAssessment
      />,
    );

    expect(screen.getByText(/Patient Snapshot snapshot-1/)).not.toBeNull();
    expect(screen.queryByText("No completed Patient Snapshot yet")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("Complete");
    expect(
      screen.getByText(
        "This assessment completed, but no Trial Candidates were retained.",
      ),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Reassess Trial Candidates" }),
    ).not.toBeNull();
  });
});

it.each([
  "trial-candidate-assessment/4",
  "trial-candidate-assessment/5",
] as const)(
  "reads updated provider controls and keeps the English artifact notice for %s",
  (contractVersion) => {
    function trialView(language: "en" | "es") {
      return (
        <I18nProvider
          language={language}
          dictionary={getMergedDictionary(language)}
        >
          <ClinicalTrialResultsExperience
            presentation={{ ...presentation, contractVersion }}
          />
        </I18nProvider>
      );
    }
    const english =
      getMergedDictionary("en").dashboard.trials.resultsExperience;
    const spanish =
      getMergedDictionary("es").dashboard.trials.resultsExperience;
    const view = renderTree(trialView("en"));
    expect(screen.getByRole("heading", { name: english.title })).toBeTruthy();
    expect(
      screen.queryByText(english.threeAnswer.englishFallbackNotice),
    ).toBeNull();
    view.rerender(trialView("es"));
    expect(screen.getByRole("heading", { name: spanish.title })).toBeTruthy();
    expect(
      screen.getByText(spanish.threeAnswer.englishFallbackNotice),
    ).toBeTruthy();
    expect(screen.getByText(presentation.safetyNotice)).toBeTruthy();
  },
);
