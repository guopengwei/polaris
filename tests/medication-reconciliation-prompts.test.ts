import { performGuidelineAnalysis } from "@workers/guideline/shared";
import { describe, expect, it, vi } from "vitest";

import { MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS } from "~/lib/clinical/medication-reconciliation";

vi.mock("~/lib/guidelines/nccn-data.server", () => ({
  resolveGuidelinePromptContext: vi.fn(() => {
    return "Disease-specific NCCN patient guideline excerpt.";
  }),
}));

function readCapturedPrompt(generateContent: ReturnType<typeof vi.fn>): string {
  const request = generateContent.mock.calls[0]?.[0] as
    | {
        contents?: Array<{ parts?: Array<{ text?: unknown }> }>;
      }
    | undefined;
  const text = request?.contents?.[0]?.parts?.[0]?.text;
  return typeof text === "string" ? text : "";
}

describe("medication reconciliation guideline prompt boundary", () => {
  it("applies the same fail-closed constraints to patient and caregiver prompts", async () => {
    const guidelinePatientGenerate = vi.fn(async () => ({ text: "{}" }));
    const guidelineCaregiverGenerate = vi.fn(async () => ({ text: "{}" }));
    const logger = { warn: vi.fn() } as never;

    await expect(
      performGuidelineAnalysis(
        { models: { generateContent: guidelinePatientGenerate } } as never,
        "Historical medication: Warfarin.",
        "local-guideline",
        "Supplied reference text.",
        logger,
        { record: vi.fn() } as never,
        "en",
      ),
    ).rejects.toThrow("malformed or incomplete output");
    await expect(
      performGuidelineAnalysis(
        { models: { generateContent: guidelineCaregiverGenerate } } as never,
        "Historical medication: Warfarin.",
        "local-guideline",
        "Supplied reference text.",
        logger,
        { record: vi.fn() } as never,
        "en",
        { audience: "caregiver" },
      ),
    ).rejects.toThrow("malformed or incomplete output");
    const prompts = [
      readCapturedPrompt(guidelinePatientGenerate),
      readCapturedPrompt(guidelineCaregiverGenerate),
    ];

    for (const prompt of prompts) {
      expect(prompt).toContain(MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS);
      expect(prompt).toContain("active/current status, dose, route, frequency");
      expect(prompt).toContain("Do not infer medication interactions");
      expect(prompt).toContain("Omission never means");
      expect(prompt).toContain("never direct the patient to start, stop");
    }
  });
});
