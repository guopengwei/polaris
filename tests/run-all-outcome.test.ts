import { sanitizeTransitionError } from "@workers/shared/llm-jobs/runtime";
import { describe, expect, it } from "vitest";
import {
  classifyRunAllChildState,
  classifyRunAllParentOutcome,
  resolveGuidelineSchedulingOutcome,
  resolveSecondOpinionFailureCategory,
} from "~/lib/services/run-all-outcome";

describe("run-all outcome semantics", () => {
  it("normalizes explicit and legacy guideline scheduling outcomes", () => {
    expect(
      resolveGuidelineSchedulingOutcome({
        outcome: "not_applicable",
        result: { recommendations: [] },
      }),
    ).toBe("not_applicable");
    expect(
      resolveGuidelineSchedulingOutcome({
        result: { recommendations: [] },
      }),
    ).toBe("not_applicable");
    expect(
      resolveGuidelineSchedulingOutcome({
        result: {
          recommendations: [
            {
              guidelineId: "Non-Small Cell Lung Cancer",
              confidence: 0.92,
            },
          ],
        },
      }),
    ).toBe("result");
  });

  it("normalizes a historical completed empty recommendation without rewriting it", () => {
    expect(
      classifyRunAllChildState({
        tool: "guidelineRecommendation",
        status: "completed",
        payload: JSON.stringify({
          recommendationResult: { recommendations: [] },
        }),
      }),
    ).toEqual({
      phase: "terminal",
      outcome: "not_applicable",
      code: "guideline_recommendation_not_applicable",
    });
  });

  it("distinguishes an expected dependent skip from an unexpected failure", () => {
    expect(
      classifyRunAllChildState({
        tool: "guidelineAnalysis",
        status: "skipped",
        sanitizedErrorCode: "prerequisite_not_applicable",
      }),
    ).toEqual({
      phase: "terminal",
      outcome: "dependency_unavailable",
      code: "prerequisite_not_applicable",
    });

    expect(
      classifyRunAllChildState({
        tool: "secondOpinion",
        status: "failed",
        sanitizedErrorCode: "second_opinion_output_invalid_incomplete_response",
      }),
    ).toEqual({
      phase: "terminal",
      outcome: "failed",
      code: "second_opinion_output_invalid_incomplete_response",
    });
  });

  it("completes a parent with runnable results and expected skips", () => {
    expect(
      classifyRunAllParentOutcome([
        {
          tool: "guidelineRecommendation",
          status: "skipped",
          sanitizedErrorCode: "guideline_recommendation_not_applicable",
        },
        {
          tool: "guidelineAnalysis",
          status: "skipped",
          sanitizedErrorCode: "prerequisite_not_applicable",
        },
        {
          tool: "secondOpinion",
          status: "skipped",
          sanitizedErrorCode: "prerequisite_not_applicable",
        },
        { tool: "trials", status: "completed" },
      ]),
    ).toEqual({ status: "completed", code: null });
  });

  it("marks an unexpected recommendation failure as partial when trials complete", () => {
    expect(
      classifyRunAllParentOutcome([
        {
          tool: "guidelineRecommendation",
          status: "failed",
          sanitizedErrorCode: "guideline_recommendation_provider_error",
        },
        {
          tool: "guidelineAnalysis",
          status: "skipped",
          sanitizedErrorCode: "guideline_recommendation_provider_error",
        },
        {
          tool: "secondOpinion",
          status: "skipped",
          sanitizedErrorCode: "guideline_recommendation_provider_error",
        },
        { tool: "trials", status: "completed" },
      ]),
    ).toEqual({
      status: "partial_failed",
      code: "guideline_recommendation_provider_error",
    });
  });

  it("maps structured-output codes to safe presentation categories", () => {
    expect(
      resolveSecondOpinionFailureCategory(
        "Second-opinion generation returned malformed output " +
          "(second_opinion_output_invalid:incomplete_response)",
      ),
    ).toBe("incomplete");
    expect(
      resolveSecondOpinionFailureCategory(
        "second_opinion_output_invalid_invalid_treatment_review",
      ),
    ).toBe("treatment_review");
    expect(
      sanitizeTransitionError(
        "Second-opinion generation returned malformed output " +
          "(second_opinion_output_invalid:incomplete_response)",
      ),
    ).toBe("second_opinion_output_invalid_incomplete_response");
  });
});
