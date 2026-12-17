import { describe, expect, it } from "vitest";
import type { TrialMatch } from "~/lib/services/clinical-trials.server";
import {
  buildPresentationCsv,
  buildPresentationShareText,
} from "~/lib/trial-results/client-export";
import {
  buildLegacyTrialResultsPresentation,
  selectCandidateResultsForExperience,
} from "~/lib/trial-results/presentation";

function legacyTrial(overrides: Partial<TrialMatch> = {}): TrialMatch {
  return {
    id: "trial-1",
    nctId: "NCT00000001",
    title: "Persisted score study",
    phase: "PHASE2",
    status: "RECRUITING",
    sponsor: "Example sponsor",
    location: "Seattle, United States",
    decision: "Likely Eligible",
    rankingScore: 91,
    rationale: "The recorded diagnosis and biomarker are relevant.",
    matchedCriteria: ["ALK-positive disease"],
    missingInformation: ["Current ECOG status"],
    needsAssessment: true,
    matchedAt: "2026-08-16T12:00:00.000Z",
    source: "match",
    isRecruiting: true,
    criteriaAssessments: [
      {
        criterion: "ALK-positive disease",
        result: "met",
        patientEvidenceRefs: ["evidence-1"],
        missingInformation: [],
      },
    ],
    scoreBreakdown: [],
    registryUpdatedAt: "2026-08-15T12:00:00.000Z",
    promptVersion: 2,
    schemaVersion: 3,
    ...overrides,
  };
}

describe("Clinical Trial Results presentation adapters", () => {
  it("keeps the complete retained set for the new experience without changing the legacy limit", () => {
    const candidates = Array.from({ length: 100 }, (_, index) => index);

    expect(selectCandidateResultsForExperience(candidates, true)).toEqual(
      candidates,
    );
    expect(selectCandidateResultsForExperience(candidates, false)).toEqual(
      candidates.slice(0, 30),
    );
  });

  it("preserves persisted legacy scores and orders the historical fallback by score", () => {
    const presentation = buildLegacyTrialResultsPresentation({
      patientId: "patient-1",
      audience: "patient",
      trials: [
        legacyTrial({ id: "low", nctId: "NCT00000002", rankingScore: 63 }),
        legacyTrial({ id: "high", rankingScore: 91 }),
      ],
      canRerun: true,
      canExport: true,
      canShortlist: true,
    });

    expect(presentation.lifecycle).toBe("legacy");
    expect(presentation.candidatePage.items.map((item) => item.id)).toEqual([
      "high",
      "low",
    ]);
    expect(presentation.candidatePage.items[0]?.relevanceScore).toBe(91);
    expect(presentation.candidatePage.items[0]?.nctId).toBe("NCT00000001");
    expect(
      presentation.candidatePage.items[0]?.criterionFindings.every(
        (finding) => finding.criterionKind === "unspecified",
      ),
    ).toBe(true);
    expect(presentation.candidatePage.items[0]?.sponsor).toBe(
      "Example sponsor",
    );
    expect(presentation.safetyNotice).toContain("Historical Legacy Assessment");
    expect(presentation.actions).toEqual(
      expect.arrayContaining([
        "request-reassessment",
        "create-discussion-packet",
        "shortlist-candidate",
      ]),
    );
  });

  it("fails closed for an empty legacy artifact without fabricating a candidate", () => {
    const presentation = buildLegacyTrialResultsPresentation({
      patientId: "patient-1",
      audience: "support",
      trials: [],
      canRerun: false,
      canExport: false,
      canShortlist: false,
    });

    expect(presentation.candidatePage.items).toEqual([]);
    expect(presentation.actions).toEqual(["view-candidate"]);
    expect(presentation.safetyNotice).not.toContain(
      "Historical Legacy Assessment",
    );
    expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN/);
  });

  it("uses only explicitly persisted criterion kinds in current matcher output", () => {
    const presentation = buildLegacyTrialResultsPresentation({
      patientId: "patient-1",
      audience: "patient",
      trials: [
        legacyTrial({
          missingInformation: [
            "Current ECOG status",
            "Confirm infection status",
          ],
          criteriaAssessments: [
            {
              criterion: "EGFR mutation required",
              criterionKind: "inclusion",
              result: "met",
              patientEvidenceRefs: ["patient:1"],
              missingInformation: [],
            },
            {
              criterion: "Active uncontrolled infection",
              criterionKind: "exclusion",
              result: "unclear",
              patientEvidenceRefs: [],
              missingInformation: ["Confirm infection status"],
            },
          ],
        }),
      ],
      canRerun: true,
      canExport: true,
      canShortlist: true,
    });

    expect(
      presentation.candidatePage.items[0]?.criterionFindings.map(
        (finding) => finding.criterionKind,
      ),
    ).toEqual(["inclusion", "exclusion", "unspecified"]);
    expect(presentation.candidatePage.items[0]?.unknowns).toEqual([
      "Confirm infection status",
      "Current ECOG status",
    ]);
  });

  it("keeps legacy warnings, score semantics, and spreadsheet protection in sharing outputs", () => {
    const presentation = buildLegacyTrialResultsPresentation({
      patientId: "patient-1",
      audience: "caregiver",
      trials: [
        legacyTrial({
          title: "=FORMULA() study",
          rationale: "+recorded reasoning",
        }),
      ],
      canRerun: true,
      canExport: true,
      canShortlist: true,
    });

    const csv = buildPresentationCsv(presentation);
    const shared = buildPresentationShareText(presentation);

    expect(csv).toContain("Historical Legacy Assessment");
    expect(csv).toContain("'=FORMULA() study");
    expect(csv).toContain("'+recorded reasoning");
    expect(shared).toContain("non-comparable");
    expect(shared).toContain("91/100 (heuristic Relevance Score");
    expect(shared).not.toContain("91%");
  });
});
