import { TrialAssessmentBatcher } from "@workers/trial-matcher/assessment-batching";
import type { TrialMatcherEngine } from "@workers/trial-matcher/engine";
import { TrialRankingPublication } from "@workers/trial-matcher/ranking-publication";
import { TrialSearchDiscovery } from "@workers/trial-matcher/search-discovery";
import { describe, expect, it, vi } from "vitest";

const searchTerms = {
  condition: "lung cancer",
  biomarkers: [],
  location: "",
  conditionKeywords: [],
  keywords: [],
  mutationKeywords: [],
  negativeKeywords: [],
  demographics: {},
};

describe("trial match phase modules", () => {
  it("rejects discovery output whose batch is outside the pending set", async () => {
    const engine = {
      runSearchPhase: vi.fn().mockResolvedValue({
        searchTerms,
        trials: [],
        pendingAssessments: [],
        assessmentBatches: [
          [
            {
              trialKey: "unexpected",
              trialTitle: "Trial",
              nctId: "NCT1",
              eligibilityCriteria: "criteria",
            },
          ],
        ],
        provisionalCount: 0,
        preAssessmentReasons: {},
      }),
    } as unknown as TrialMatcherEngine;
    await expect(
      new TrialSearchDiscovery(engine).run({
        patientId: "patient-1",
        contextSummary: "summary",
      }),
    ).rejects.toThrow("trial-search-batch-contract-invalid");
  });

  it("rejects duplicate assessment keys before model dispatch", async () => {
    const runAssessBatch = vi.fn();
    const engine = { runAssessBatch } as unknown as TrialMatcherEngine;
    const request = {
      trialKey: "trial-1",
      trialTitle: "Trial",
      nctId: "NCT1",
      eligibilityCriteria: "criteria",
    };
    await expect(
      new TrialAssessmentBatcher(engine).run({
        batch: [request, request],
        contextSummary: "summary",
        searchTerms,
      }),
    ).rejects.toThrow("trial-assessment-batch-duplicate-key");
    expect(runAssessBatch).not.toHaveBeenCalled();
  });

  it("rejects publication assessments that were not requested", () => {
    const engine = {
      runFinalizePhase: vi.fn(),
    } as unknown as TrialMatcherEngine;
    expect(() =>
      new TrialRankingPublication(engine).run({
        matchInput: { patientId: "patient-1", contextSummary: "summary" },
        trials: [],
        assessments: { unexpected: {} as never },
        pendingAssessments: [],
        preAssessmentReasons: {},
      }),
    ).toThrow("trial-ranking-publication-contract-invalid");
  });
});
