import { isPhiAiProcessingApproved } from "@workers/doc/phi-processing";
import { describe, expect, it } from "vitest";

describe("document external PHI-processing capability", () => {
  it.each([
    undefined,
    "",
    "false",
    "yes",
    "1",
  ])("fails closed for %s", (value) => {
    expect(
      isPhiAiProcessingApproved({ PHI_AI_PROCESSING_APPROVED: value }),
    ).toBe(false);
  });

  it("requires an explicit true value", () => {
    expect(
      isPhiAiProcessingApproved({ PHI_AI_PROCESSING_APPROVED: " true " }),
    ).toBe(true);
  });
});
