import { describe, expect, it } from "vitest";

import { buildRoleAwareSystemPrompt } from "~/lib/assistant/prompts";
import { MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS } from "~/lib/clinical/medication-reconciliation";

describe("medication reconciliation assistant prompt boundary", () => {
  it("applies the shared fail-closed medication constraints", () => {
    const prompt = buildRoleAwareSystemPrompt(
      "patient",
      "Patient",
      undefined,
      "en",
    );

    expect(prompt).toContain(MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS);
    expect(prompt).toContain("active/current status, dose, route, frequency");
    expect(prompt).toContain("Do not infer medication interactions");
    expect(prompt).toContain("Omission never means");
    expect(prompt).toContain("never direct the patient to start, stop");
  });
});
