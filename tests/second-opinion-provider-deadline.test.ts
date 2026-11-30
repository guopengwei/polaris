import { computeSecondOpinionRetryPlan } from "@workers/second-opinion/retry";
import { performSecondOpinion } from "@workers/second-opinion/shared";
import { expect, it, vi } from "vitest";

it("uses the remaining job budget and retains the family retry policy for a stalled provider", async () => {
  vi.useFakeTimers();
  try {
    const generateContent = vi.fn(() => new Promise(() => {}));
    const now = Date.now();
    const result = performSecondOpinion(
      { google: { models: { generateContent } } } as never,
      "summary",
      "{}",
      "guideline",
      null,
      "en",
      { deadlineAt: now + 55 },
    );
    const failure = result.catch((e) => e as Error);
    await vi.advanceTimersByTimeAsync(55);
    const error = await failure;
    expect(error).toMatchObject({ name: "TimeoutError" });
    expect(
      computeSecondOpinionRetryPlan({
        queuedAt: new Date(now),
        attempts: 1,
        maxAttempts: 3,
        error: error as Error,
      }).retry,
    ).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});
