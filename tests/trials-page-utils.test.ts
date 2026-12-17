import { describe, expect, it } from "vitest";

import {
  areSetsEqual,
  deriveTherapyCategory,
  filterTrialResults,
  formatTemplate,
  generateTrialsCSV,
  parseList,
  stringOrNull,
  TRIAL_JOB_POLL_INTERVALS,
} from "~/components/dashboard/trials/trials-route-utils";
import { en } from "~/lib/i18n/locales/en";
import type { TrialMatch } from "~/lib/services/clinical-trials.server";

function trial(overrides: Partial<TrialMatch>): TrialMatch {
  return {
    id: "trial-1",
    nctId: "NCT00000001",
    title: "Targeted EGFR study",
    phase: "Phase 2",
    status: "Recruiting",
    sponsor: "Polaris",
    location: "Singapore",
    decision: "Likely suitable",
    rankingScore: 91,
    rationale: "Targets EGFR mutation.",
    matchedCriteria: ["EGFR mutation"],
    missingInformation: [],
    needsAssessment: false,
    matchedAt: "2026-06-11T00:00:00.000Z",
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

describe("trials page utilities", () => {
  it("uses long-running trial matching poll intervals", () => {
    expect(TRIAL_JOB_POLL_INTERVALS).toEqual({
      shortMs: 15_000,
      mediumMs: 20_000,
      longMs: 30_000,
    });
  });

  it("generates CSV with escaped cells and spreadsheet formula protection", () => {
    const csv = generateTrialsCSV(
      [
        trial({
          nctId: "NCT00000002",
          title: '=HYPERLINK("https://example.test")',
          location: 'Singapore, "SG"',
          rationale: "+starts with formula token",
        }),
      ],
      en.dashboard.trials,
    );

    expect(csv).toContain('"NCT00000002"');
    expect(csv).toContain('"\'=HYPERLINK(""https://example.test"")"');
    expect(csv).toContain('"Singapore, ""SG"""');
    expect(csv).toContain('"\'+starts with formula token"');
  });

  it("groups trials by therapy focus keywords", () => {
    expect(
      deriveTherapyCategory(
        trial({ title: "CAR-T study", matchedCriteria: [] }),
      ),
    ).toBe("cell");
    expect(
      deriveTherapyCategory(
        trial({ title: "PD-L1 checkpoint study", matchedCriteria: [] }),
      ),
    ).toBe("immunotherapy");
    expect(
      deriveTherapyCategory(
        trial({ title: "BRAF targeted therapy", matchedCriteria: [] }),
      ),
    ).toBe("targeted");
    expect(deriveTherapyCategory(trial({ title: "Supportive care" }))).toBe(
      "targeted",
    );
    expect(
      deriveTherapyCategory(
        trial({
          title: "Supportive care",
          rationale: null,
          decision: "",
          matchedCriteria: [],
        }),
      ),
    ).toBe("other");
  });

  it("normalizes form list and scalar inputs", () => {
    expect(parseList("EGFR, KRAS\nALK")).toEqual(["EGFR", "KRAS", "ALK"]);
    expect(parseList(null)).toEqual([]);
    expect(stringOrNull("  pancreatic cancer  ")).toBe("pancreatic cancer");
    expect(stringOrNull("   ")).toBeNull();
  });

  it("compares sets and formats repeated placeholders", () => {
    expect(areSetsEqual(new Set(["a", "b"]), new Set(["b", "a"]))).toBe(true);
    expect(areSetsEqual(new Set(["a"]), new Set(["a", "b"]))).toBe(false);
    expect(
      formatTemplate("{count} trial{suffix}: {count}", {
        count: "2",
        suffix: "s",
      }),
    ).toBe("2 trials: 2");
  });
});

it("filters before limiting and ignores display text when filtering by country", () => {
  const trials = Array.from({ length: 31 }, (_, index) =>
    trial({
      id: String(index),
      location: "Canada",
      recruitingCountries: index === 30 ? ["Canada"] : ["Japan"],
    }),
  );
  expect(filterTrialResults(trials, "all", "all", "all")).toHaveLength(30);
  expect(
    filterTrialResults(trials, "Canada", "all", "all").map((row) => row.id),
  ).toEqual(["30"]);
});
