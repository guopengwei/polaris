import { TrialAssessmentBatcher } from "@workers/trial-matcher/assessment-batching";
import { TrialRankingPublication } from "@workers/trial-matcher/ranking-publication";
import { validateDiscoveryResult } from "@workers/trial-matcher/search-discovery";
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
    expect(() =>
      validateDiscoveryResult({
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
    ).toThrow("trial-search-batch-contract-invalid");
  });

  it("rejects duplicate assessment keys before model dispatch", async () => {
    const generateContent = vi.fn();
    const request = {
      trialKey: "trial-1",
      trialTitle: "Trial",
      nctId: "NCT1",
      eligibilityCriteria: "criteria",
    };
    await expect(
      new TrialAssessmentBatcher({
        client: { models: { generateContent } } as never,
        logger: {} as never,
      }).run({
        batch: [request, request],
        contextSummary: "summary",
        searchTerms,
      }),
    ).rejects.toThrow("trial-assessment-batch-duplicate-key");
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("rejects publication assessments that were not requested", () => {
    expect(() =>
      new TrialRankingPublication({} as never, {} as never).run({
        matchInput: { patientId: "patient-1", contextSummary: "summary" },
        trials: [],
        assessments: { unexpected: {} as never },
        pendingAssessments: [],
        preAssessmentReasons: {},
      }),
    ).toThrow("trial-ranking-publication-contract-invalid");
  });
});
