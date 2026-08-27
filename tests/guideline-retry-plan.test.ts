import {
  computeGuidelineRetryPlan,
  GuidelineRecommendationError,
  GuidelineStructuredOutputError,
} from "@workers/guideline/retry";
import { describe, expect, it } from "vitest";

describe("guideline retry plan", () => {
  it("retries analysis failures beyond two minutes when within retry window", () => {
    const nowMs = Date.UTC(2026, 2, 1, 14, 41, 15);
    const queuedAt = new Date(nowMs - 127_000);

    const plan = computeGuidelineRetryPlan({
      queuedAt,
      attempts: 1,
      maxAttempts: 5,
      nowMs,
    });

    expect(plan).toEqual({ retry: true, delaySeconds: 15 });
  });

  it("stops retrying once max latency window is exceeded", () => {
    const nowMs = Date.UTC(2026, 2, 1, 14, 41, 15);
    const queuedAt = new Date(nowMs - 601_000);

    const plan = computeGuidelineRetryPlan({
      queuedAt,
      attempts: 1,
      maxAttempts: 5,
      nowMs,
    });

    expect(plan).toEqual({ retry: false });
  });

  it("stops retrying when attempts are exhausted", () => {
    const nowMs = Date.UTC(2026, 2, 1, 14, 41, 15);
    const queuedAt = new Date(nowMs - 30_000);

    const plan = computeGuidelineRetryPlan({
      queuedAt,
      attempts: 5,
      maxAttempts: 5,
      nowMs,
    });

    expect(plan).toEqual({ retry: false });
  });

  it("does not retry a job after its structured-output repair is exhausted", () => {
    const nowMs = Date.UTC(2026, 2, 1, 14, 41, 15);
    const error = new GuidelineStructuredOutputError(
      "Guideline structured output remained invalid",
    );

    expect(
      computeGuidelineRetryPlan({
        queuedAt: new Date(nowMs - 30_000),
        attempts: 1,
        maxAttempts: 3,
        error,
        nowMs,
      }),
    ).toEqual({ retry: false });
  });

  it("honors a larger provider retry hint up to five minutes", () => {
    const nowMs = Date.UTC(2026, 2, 1, 14, 41, 15);
    expect(
      computeGuidelineRetryPlan({
        queuedAt: new Date(nowMs - 30_000),
        attempts: 1,
        maxAttempts: 3,
        error: new Error("Retry-After: 480 seconds"),
        nowMs,
      }),
    ).toEqual({ retry: true, delaySeconds: 300 });
  });

  it("retries malformed recommendation output within the attempt budget", () => {
    const nowMs = Date.UTC(2026, 2, 1, 14, 41, 15);

    expect(
      computeGuidelineRetryPlan({
        queuedAt: new Date(nowMs - 30_000),
        attempts: 1,
        maxAttempts: 3,
        error: new GuidelineRecommendationError(
          "guideline_recommendation_invalid_output",
          true,
        ),
        nowMs,
      }),
    ).toEqual({ retry: true, delaySeconds: 15 });
  });

  it("does not retry a valid no-applicable-guideline result", () => {
    const nowMs = Date.UTC(2026, 2, 1, 14, 41, 15);

    expect(
      computeGuidelineRetryPlan({
        queuedAt: new Date(nowMs - 30_000),
        attempts: 1,
        maxAttempts: 3,
        error: new GuidelineRecommendationError(
          "guideline_recommendation_not_applicable",
          false,
        ),
        nowMs,
      }),
    ).toEqual({ retry: false });
  });
});
