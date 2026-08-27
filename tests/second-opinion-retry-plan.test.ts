import {
  computeSecondOpinionRetryPlan,
  SecondOpinionOutputValidationError,
} from "@workers/second-opinion/retry";
import { describe, expect, it } from "vitest";

describe("second opinion retry plan", () => {
  it("retries transient failures while attempts remain", () => {
    const nowMs = Date.UTC(2026, 2, 2, 10, 0, 0);
    const queuedAt = new Date(nowMs - 30_000);

    const plan = computeSecondOpinionRetryPlan({
      queuedAt,
      attempts: 1,
      messageAttempts: 1,
      maxAttempts: 5,
      nowMs,
    });

    expect(plan).toEqual({ retry: true, delaySeconds: 15 });
  });

  it("stops retrying once the latency window is exceeded", () => {
    const nowMs = Date.UTC(2026, 2, 2, 10, 0, 0);
    const queuedAt = new Date(nowMs - 601_000);

    const plan = computeSecondOpinionRetryPlan({
      queuedAt,
      attempts: 1,
      messageAttempts: 1,
      maxAttempts: 5,
      nowMs,
    });

    expect(plan).toEqual({ retry: false });
  });

  it("stops retrying when queue delivery attempts are exhausted", () => {
    const nowMs = Date.UTC(2026, 2, 2, 10, 0, 0);
    const queuedAt = new Date(nowMs - 45_000);

    const plan = computeSecondOpinionRetryPlan({
      queuedAt,
      attempts: 2,
      messageAttempts: 3,
      maxAttempts: 3,
      nowMs,
    });

    expect(plan).toEqual({ retry: false });
  });

  it("treats invalid argument errors as permanent failures", () => {
    const nowMs = Date.UTC(2026, 2, 2, 10, 0, 0);
    const queuedAt = new Date(nowMs - 45_000);

    const plan = computeSecondOpinionRetryPlan({
      queuedAt,
      attempts: 1,
      messageAttempts: 1,
      maxAttempts: 5,
      error: new Error("INVALID_ARGUMENT: bad request"),
      nowMs,
    });

    expect(plan).toEqual({ retry: false });
  });

  it("uses a larger provider retry hint for queue and database scheduling", () => {
    const nowMs = Date.UTC(2026, 2, 2, 10, 0, 0);
    expect(
      computeSecondOpinionRetryPlan({
        queuedAt: new Date(nowMs - 30_000),
        attempts: 1,
        messageAttempts: 1,
        maxAttempts: 3,
        error: new Error("retryDelay: 120s"),
        nowMs,
      }),
    ).toEqual({ retry: true, delaySeconds: 120 });
  });

  it("retries schema validation failures while attempts remain", () => {
    const nowMs = Date.UTC(2026, 2, 2, 10, 0, 0);

    expect(
      computeSecondOpinionRetryPlan({
        queuedAt: new Date(nowMs - 30_000),
        attempts: 1,
        messageAttempts: 1,
        maxAttempts: 3,
        error: new SecondOpinionOutputValidationError(
          "invalid_treatment_review",
        ),
        nowMs,
      }),
    ).toEqual({ retry: true, delaySeconds: 15 });
  });
});
