import type { GoogleGenAI } from "@google/genai";
import { TrialAssessmentBatcher } from "@workers/trial-matcher/assessment-batching";
import type { TrialSearchTerms } from "@workers/trial-matcher/types";
import { describe, expect, it, vi } from "vitest";
import { createLogger } from "~/lib/observability/logger";

const signals: TrialSearchTerms = {
  condition: "Synthetic condition",
  biomarkers: [],
  location: "",
  conditionKeywords: [],
  keywords: [],
  mutationKeywords: [],
  negativeKeywords: [],
  demographics: {},
};
const logger = createLogger("test");
function trial(index: number, count: number) {
  const nctId = `NCT${String(index).padStart(8, "0")}`;
  return {
    nctId,
    trialKey: `${nctId}-${index}`,
    trialTitle: "Synthetic study",
    eligibilityCriteria:
      "Inclusion Criteria:\n" +
      Array.from(
        { length: count },
        (_, i) => `- Synthetic criterion ${i + 1}`,
      ).join("\n"),
  };
}
function response(key: string, reviewed: number) {
  return {
    trialKey: key,
    nctId: key.split("-")[0],
    decision: "More Information Needed",
    rationale: "The trial site must verify outstanding criteria.",
    matched_criteria: [],
    missing_information: ["Verify the outstanding criteria."],
    reviewed_criteria_count: reviewed,
    criteria_assessments: [],
  };
}
function withProvider(generateContent: ReturnType<typeof vi.fn>) {
  return new TrialAssessmentBatcher({
    client: { models: { generateContent } } as unknown as GoogleGenAI,
    logger,
  });
}
const common = {
  contextSummary: "Synthetic patient record.",
  searchTerms: signals,
  language: "en",
};
describe("compact trial screening", () => {
  it("screens all 100 short trials in 13 requests and restores all 1,200 registry findings", async () => {
    const requests = vi.fn(async ({ contents }) => {
      const prompt: string = contents[0].parts[0].text;
      expect(prompt).toContain("reviewed_criteria_count");
      return {
        text: JSON.stringify(
          [...prompt.matchAll(/Trial Key: (NCT\d+-\d+)/gu)].map(([, key]) =>
            response(key!, 12),
          ),
        ),
      };
    });
    const batcher = withProvider(requests);
    const batch = Array.from({ length: 100 }, (_, i) => trial(i + 1, 12));
    const context = {
      safeContext: common.contextSummary,
      searchSignalText: "",
    };
    expect(batcher.buildAssessmentBatches(batch, context, 3)).toHaveLength(25);
    const result = await batcher.run({ ...common, batch, promptVersion: 4 });
    expect(requests).toHaveBeenCalledTimes(13);
    expect(Object.keys(result)).toHaveLength(100);
    for (const candidate of Object.values(result)) {
      expect(candidate.criteria_assessments).toHaveLength(12);
      expect(
        candidate.criteria_assessments?.every(
          (f) =>
            f.result === "unclear" &&
            f.patient_evidence_refs.length === 0 &&
            f.missing_information.length > 0,
        ),
      ).toBe(true);
    }
  });
  it("keeps long registry checklists in smaller batches without removing evidence", () => {
    const batcher = withProvider(vi.fn());
    const trials = Array.from({ length: 8 }, (_, i) => trial(i + 1, 70));
    const groups = batcher.buildAssessmentBatches(
      trials,
      { safeContext: common.contextSummary, searchSignalText: "" },
      4,
    );
    expect(groups.map((group) => group.length)).toEqual([2, 2, 2, 2]);
    expect(groups.flat().map((x) => x.safeCriteria)).toEqual(
      trials.map((x) => x.eligibilityCriteria),
    );
  });
  it.each([
    ["Synthetic patient record.", false],
    [
      "## Lab Results\n| Test | Value | Range | Category | Relevance | Flagged | Observed |\n| --- | --- | --- | --- | --- | --- | --- |\n| HER2 | positive | - | - | - | No | 2025-01-01 |",
      true,
    ],
    [
      "## Lab Results\n| Test | Value | Range | Category | Relevance | Flagged | Observed |\n| --- | --- | --- | --- | --- | --- | --- |\n| HER2 | negative | - | - | - | No | 2025-01-01 |",
      false,
    ],
    [
      "## Lab Results\n| Test | Value | Range | Category | Relevance | Flagged | Observed |\n| --- | --- | --- | --- | --- | --- | --- |\n| HER2 | positive | - | - | - | No | 2025-01-01 |\n| HER2 | negative | - | - | - | No | 2025-01-02 |",
      false,
    ],
  ])(
    "binds each exclusion to a dated uncontradicted patient fact (#%#)",
    async (contextSummary, supported) => {
      const candidate = trial(1, 2);
      candidate.eligibilityCriteria += "\nExclusion Criteria:\n- HER2 positive";
      const raw = {
        ...response(candidate.trialKey, 3),
        decision: "Likely Ineligible",
        criteria_assessments: [
          {
            criterion_id: "criterion:3",
            result: "met",
            patient_evidence_refs: ["patient:1"],
          },
        ],
      };
      const batcher = withProvider(
        vi.fn().mockResolvedValue({ text: JSON.stringify([raw]) }),
      );
      const result = await batcher.run({
        ...common,
        contextSummary,
        batch: [candidate],
        promptVersion: 4,
      });
      expect(result[candidate.trialKey]?.decision).toBe(
        supported ? "Likely Ineligible" : "More Information Needed",
      );
      expect(result[candidate.trialKey]?.missing_information).toHaveLength(
        supported ? 2 : 3,
      );
      expect(result[candidate.trialKey]?.criteria_assessments).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            criterion: "HER2 positive",
            criterion_kind: "exclusion",
            result: supported ? "met" : "unclear",
            patient_evidence_refs: supported
              ? ["patient:1", "patient:1:line:4:2025-01-01:her2:positive"]
              : [],
          }),
          expect.objectContaining({
            criterion: "Synthetic criterion 2",
            result: "unclear",
            patient_evidence_refs: [],
          }),
        ]),
      );
    },
  );
  it.each([
    ["One of the following:", "met"],
    ["One of the following:", "unclear"],
    ["For cohort A only:", "met"],
    ["Unless a prior exception applies:", "unclear"],
    ["", "met"],
  ])(
    "abstains on a failed alternative in %s when its sibling is %s",
    async (scope, sibling) => {
      const candidate = trial(1, 0);
      candidate.eligibilityCriteria += `${scope}\n- HER2 positive\n- ER positive`;
      const offset = scope ? 1 : 0;
      const raw = {
        ...response(candidate.trialKey, offset + 2),
        decision: "Likely Ineligible",
        criteria_assessments: [
          {
            criterion_id: `criterion:${offset + 1}`,
            result: "not_met",
            patient_evidence_refs: ["patient:1"],
          },
          ...(sibling === "met"
            ? [
                {
                  criterion_id: `criterion:${offset + 2}`,
                  result: "met",
                  patient_evidence_refs: ["patient:1"],
                },
              ]
            : []),
        ],
      };
      const result = await withProvider(
        vi.fn().mockResolvedValue({ text: JSON.stringify([raw]) }),
      ).run({
        ...common,
        contextSummary:
          "## Lab Results\n| Test | Value | Range | Category | Relevance | Flagged | Observed |\n| --- | --- | --- | --- | --- | --- | --- |\n| HER2 | negative | - | - | - | No | 2025-01-01 |\n| ER | positive | - | - | - | No | 2025-01-01 |",
        batch: [candidate],
        promptVersion: 4,
      });
      expect(result[candidate.trialKey]).toMatchObject({
        decision: "More Information Needed",
        matched_criteria: [],
      });
      expect(
        result[candidate.trialKey]?.criteria_assessments?.every(
          (f) => f.result === "unclear",
        ),
      ).toBe(true);
    },
  );

  it.each([
    ["out-of-range ID", "criterion:3", ["patient:1"]],
    ["unknown evidence source", "criterion:1", ["trial:1"]],
    ["missing evidence", "criterion:1", []],
  ])("rejects a finding with %s", async (_label, id, refs) => {
    const candidate = trial(1, 2);
    const raw = {
      ...response(candidate.trialKey, 2),
      criteria_assessments: [
        { criterion_id: id, result: "met", patient_evidence_refs: refs },
      ],
    };
    const batcher = withProvider(
      vi.fn().mockResolvedValue({ text: JSON.stringify([raw]) }),
    );
    await expect(
      batcher.run({ ...common, batch: [candidate], promptVersion: 4 }),
    ).rejects.toThrow("valid assessment response");
  });
  it("retains the original checklist and never attributes a clipped fragment to a different criterion", async () => {
    const candidate = trial(1, 0);
    candidate.eligibilityCriteria += Array.from(
      { length: 300 },
      (_, i) => `- Criterion ${i + 1}: ${"Synthetic evidence ".repeat(8)}`,
    ).join("\n");
    const provider = vi.fn(async ({ contents }) => {
      const prompt: string = contents[0].parts[0].text;
      const count = Number(
        /Registry criterion count: (\d+)/u.exec(prompt)?.[1],
      );
      expect(count).toBeLessThan(300);
      expect(count).toBeGreaterThan(2);
      return {
        text: JSON.stringify([
          {
            ...response(candidate.trialKey, count),
            criteria_assessments: [
              {
                criterion_id: "criterion:1",
                result: "met",
                patient_evidence_refs: ["patient:1"],
              },
            ],
          },
        ]),
      };
    });
    const result = await withProvider(provider).run({
      ...common,
      batch: [candidate],
      promptVersion: 4,
    });
    const criteria = result[candidate.trialKey]?.criteria_assessments ?? [];
    expect(criteria).toHaveLength(300);
    expect(criteria.filter((f) => f.result === "met")).toHaveLength(0);
    expect(
      criteria.find((f) => f.criterion.startsWith("Criterion 150:"))?.result,
    ).toBe("unclear");
  });
  it.each(["Potential Fit", "Likely Ineligible"])(
    "keeps an unsupported %s decision pending review",
    async (decision) => {
      const candidate = trial(1, 2);
      const raw = {
        ...response(candidate.trialKey, 2),
        decision,
        matched_criteria: ["Unverified match"],
      };
      const batcher = withProvider(
        vi.fn().mockResolvedValue({ text: JSON.stringify([raw]) }),
      );
      const result = await batcher.run({
        ...common,
        batch: [candidate],
        promptVersion: 4,
      });
      expect(result[candidate.trialKey]).toMatchObject({
        decision: "More Information Needed",
        matched_criteria: [],
      });
    },
  );
  it.each([undefined, 1])(
    "rejects incomplete coverage receipts (%s)",
    async (reviewed) => {
      const candidate = trial(1, 2);
      const raw = {
        ...response(candidate.trialKey, 2),
        reviewed_criteria_count: reviewed,
      };
      const batcher = withProvider(
        vi.fn().mockResolvedValue({ text: JSON.stringify([raw]) }),
      );
      await expect(
        batcher.run({ ...common, batch: [candidate], promptVersion: 4 }),
      ).rejects.toThrow();
    },
  );
});
