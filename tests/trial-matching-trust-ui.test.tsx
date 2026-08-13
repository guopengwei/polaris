import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  TrialCard,
  TrialEligibilityNotice,
} from "~/components/dashboard/trials/TrialsPageSections";
import { en } from "~/lib/i18n/locales/en";
import type { TrialMatch } from "~/lib/services/clinical-trials.server";

const t = en.dashboard.trials;

function trial(overrides: Partial<TrialMatch> = {}): TrialMatch {
  return {
    id: "trial-1",
    nctId: "NCT00000001",
    title: "EGFR study",
    phase: "Phase 2",
    status: "Recruiting",
    sponsor: "Example sponsor",
    location: "Seattle, United States",
    decision: "Likely Eligible",
    rankingScore: 87,
    rationale: "The available EGFR result contributed to this ranking.",
    matchedCriteria: ["EGFR exon 19 deletion"],
    missingInformation: ["Prior treatment washout period"],
    needsAssessment: false,
    matchedAt: "2026-08-08T00:00:00.000Z",
    source: "match",
    isRecruiting: true,
    criteriaAssessments: [],
    scoreBreakdown: [],
    registryUpdatedAt: null,
    promptVersion: 2,
    schemaVersion: 2,
    ...overrides,
  };
}

function renderCard(overrides: Partial<TrialMatch> = {}) {
  render(
    <TrialCard
      trial={trial(overrides)}
      isSelected={false}
      onToggle={vi.fn()}
      onViewDetails={vi.fn()}
      onAssess={vi.fn()}
      isAssessing={false}
      isJobRunning={false}
      t={t}
    />,
  );
}

describe("clinical trial matching trust UI", () => {
  it("states the eligibility boundary and explains the heuristic score", () => {
    render(<TrialEligibilityNotice t={t} />);

    const notice = screen.getByRole("note");
    expect(notice.textContent).toContain(
      "Polaris does not determine trial eligibility",
    );
    expect(notice.textContent).toContain("not a probability of eligibility");
    expect(notice.textContent).toContain(
      "Only the trial site, with your clinician, can confirm eligibility",
    );
  });

  it("renders ranking as a heuristic /100 score and foregrounds missing criteria", () => {
    renderCard();

    expect(
      screen.getByText(/Heuristic relevance score\s+87\s*\/100/),
    ).not.toBeNull();
    expect(screen.queryByText("87%")).toBeNull();
    expect(screen.getByText("Unknown or missing criteria")).not.toBeNull();
    expect(screen.getByText("Prior treatment washout period")).not.toBeNull();
    expect(screen.getByText("Profile details considered")).not.toBeNull();
  });

  it("does not turn an empty missing-information array into eligibility reassurance", () => {
    renderCard({ missingInformation: [] });

    expect(
      screen.getByText(
        "No unknown criteria were recorded; full eligibility is still unconfirmed",
      ),
    ).not.toBeNull();
    expect(screen.queryByText(/no gaps flagged/i)).toBeNull();
    expect(screen.queryByText(/strong fit/i)).toBeNull();
  });
});
