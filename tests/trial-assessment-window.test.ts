import type { GoogleGenAI } from "@google/genai";
import { TrialAssessmentBatcher } from "@workers/trial-matcher/assessment-batching";
import { afterEach, expect, it, vi } from "vitest";
import { createLogger } from "~/lib/observability/logger";

afterEach(() => vi.restoreAllMocks());

it("shares the deadline across recursive provider calls", async () => {
  let now = 100_000;
  const deadlineAt = now + 115_000;
  vi.spyOn(Date, "now").mockImplementation(() => now);

  const providerBudgets: number[] = [];
  const provider = vi.fn(async ({ config }) => {
    providerBudgets.push(config.httpOptions.timeout);
    now += config.httpOptions.timeout;
    throw new DOMException("synthetic provider timeout", "TimeoutError");
  });
  const batcher = new TrialAssessmentBatcher({
    client: { models: { generateContent: provider } } as unknown as GoogleGenAI,
    logger: createLogger("test"),
  });
  const request = {
    batch: Array.from({ length: 8 }, (_, index) => ({
      trialKey: `trial-${index}`,
      nctId: `NCT${String(index).padStart(8, "0")}`,
      trialTitle: "Synthetic study",
      eligibilityCriteria: "Inclusion Criteria:\n- Adults",
    })),
    contextSummary: "Synthetic patient record.",
    searchTerms: {
      condition: "Synthetic condition",
      biomarkers: [],
      location: "",
      conditionKeywords: [],
      keywords: [],
      mutationKeywords: [],
      negativeKeywords: [],
      demographics: {},
    },
    language: "en",
    promptVersion: 4,
    deadlineAt,
  };

  await expect(batcher.run(request)).rejects.toMatchObject({
    name: "TimeoutError",
  });
  expect(providerBudgets).toEqual([90_000, 25_000]);
  expect(now).toBe(deadlineAt);

  provider.mockClear();
  await expect(batcher.run(request)).rejects.toMatchObject({
    name: "TimeoutError",
  });
  expect(provider).not.toHaveBeenCalled();
});
