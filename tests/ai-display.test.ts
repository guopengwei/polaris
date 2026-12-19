import { describe, expect, it } from "vitest";

import { redactAiModelNames } from "~/lib/ai/display";

describe("AI display privacy", () => {
  it("redacts model identifiers and names from user-visible errors", () => {
    expect(
      redactAiModelNames(
        "Google Gemini gemini-4-hydrogen failed after Gemini timed out.",
      ),
    ).toBe("Google AI AI service failed after AI service timed out.");
  });

  it("redacts nonnumeric model IDs without swallowing punctuation", () => {
    expect(redactAiModelNames("Request failed for gemini-helium.")).toBe(
      "Request failed for AI service.",
    );
  });

  it("preserves provider-neutral error details", () => {
    expect(redactAiModelNames("Upstream request failed (503).")).toBe(
      "Upstream request failed (503).",
    );
  });
});
