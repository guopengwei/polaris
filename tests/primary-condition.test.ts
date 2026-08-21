import { describe, expect, it, vi } from "vitest";
import {
  PRIMARY_CONDITION_TIE_BREAK_PROMPT_VERSION,
  type PrimaryConditionEvidence,
  resolvePrimaryConditionEvidence,
} from "~/lib/clinical/primary-condition";

const evidence: [PrimaryConditionEvidence, PrimaryConditionEvidence] = [
  {
    label: "Lung cancer",
    documentId: "document-lung",
    sourceJobId: "job-lung",
  },
  {
    label: "Breast cancer",
    documentId: "document-breast",
    sourceJobId: "job-breast",
  },
];

describe("primary condition resolution", () => {
  it("runs a second resolution round whenever first-pass evidence ties", async () => {
    const resolveTie = vi.fn().mockResolvedValue({
      selectedIndex: 1,
      model: "test-model",
      promptVersion: PRIMARY_CONDITION_TIE_BREAK_PROMPT_VERSION,
    });

    const result = await resolvePrimaryConditionEvidence({
      profileCondition: null,
      evidence,
      patientSummary: "The current oncology record describes both diagnoses.",
      language: "en",
      resolveTie,
    });

    expect(resolveTie).toHaveBeenCalledOnce();
    expect(resolveTie).toHaveBeenCalledWith({
      candidates: evidence,
      patientSummary: expect.any(String),
      language: "en",
    });
    expect(result).toEqual({
      ...evidence[1],
      selectionRule: "oncology_primary_diagnosis_ai_tie_break_v1",
      resolverModel: "test-model",
      resolverPromptVersion: PRIMARY_CONDITION_TIE_BREAK_PROMPT_VERSION,
    });
  });

  it("does not run the second round for a unique first-pass winner", async () => {
    const resolveTie = vi.fn();

    const result = await resolvePrimaryConditionEvidence({
      profileCondition: null,
      evidence: [
        evidence[0],
        {
          ...evidence[1],
          label: "History of metastatic breast cancer",
        },
      ],
      patientSummary: "Current lung cancer with prior breast cancer.",
      language: "en",
      resolveTie,
    });

    expect(resolveTie).not.toHaveBeenCalled();
    expect(result).toEqual({
      ...evidence[0],
      selectionRule: "oncology_primary_diagnosis_v1",
    });
  });

  it("remains unresolved when the second round cannot select one candidate", async () => {
    const resolveTie = vi.fn().mockResolvedValue({
      selectedIndex: null,
      model: "test-model",
      promptVersion: PRIMARY_CONDITION_TIE_BREAK_PROMPT_VERSION,
    });

    await expect(
      resolvePrimaryConditionEvidence({
        profileCondition: null,
        evidence,
        patientSummary: "The evidence remains ambiguous.",
        language: "en",
        resolveTie,
      }),
    ).resolves.toBeNull();
  });
});
