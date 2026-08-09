import { performSecondOpinion } from "@workers/second-opinion/shared";
import { describe, expect, it, vi } from "vitest";

import { MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS } from "~/lib/clinical/medication-reconciliation";

describe("medication reconciliation second-opinion prompt boundary", () => {
  it("applies the shared fail-closed medication constraints", async () => {
    const generateContent = vi.fn(async (_request: unknown) => ({
      text: "{}",
    }));

    await expect(
      performSecondOpinion(
        { google: { models: { generateContent } } } as never,
        "Historical medication: Warfarin.",
        "{}",
        "local-guideline",
        "Supplied reference text.",
        "en",
      ),
    ).rejects.toThrow("malformed or incomplete output");

    const request = generateContent.mock.calls[0]?.[0] as
      | {
          contents?: Array<{ parts?: Array<{ text?: unknown }> }>;
        }
      | undefined;
    const text = request?.contents?.[0]?.parts?.[0]?.text;
    const prompt = typeof text === "string" ? text : "";

    expect(prompt).toContain(MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS);
    expect(prompt).toContain("active/current status, dose, route, frequency");
    expect(prompt).toContain("Do not infer medication interactions");
    expect(prompt).toContain("Omission never means");
    expect(prompt).toContain("never direct the patient to start, stop");
  });
});
