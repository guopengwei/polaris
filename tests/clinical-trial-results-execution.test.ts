import { describe, expect, it } from "vitest";

import { resolveTrialResultsExecution } from "~/lib/trial-results/execution";

describe("Clinical Trial Results execution states", () => {
  it.each([
    [
      { status: "queued", attempt: 0 },
      { state: "waiting", attempt: null },
    ],
    [
      { status: "processing", attempt: 0 },
      { state: "running", attempt: null },
    ],
    [
      { status: "processing", attempt: 1 },
      { state: "running", attempt: null },
    ],
    [
      { status: "processing", attempt: 2 },
      { state: "retrying", attempt: 2 },
    ],
    [
      { status: "failed", attempt: 3 },
      { state: "needs-attention", attempt: null },
    ],
    [
      { status: "completed", attempt: 1 },
      { state: "complete", attempt: null },
    ],
  ] as const)("maps %j to the truthful compact state", (input, expected) => {
    expect(resolveTrialResultsExecution(input)).toEqual(expected);
  });
});
