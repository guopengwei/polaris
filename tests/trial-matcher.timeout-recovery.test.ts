import type { GoogleGenAI } from "@google/genai";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { TrialAssessmentBatcher } from "~/../workers/trial-matcher/assessment-batching";
import type { Logger } from "~/lib/observability/logger";

const trials = Array.from({ length: 4 }, (_, index) => ({
  trialKey: `NCT0000000${index + 1}-${index}`,
  nctId: `NCT0000000${index + 1}`,
  trialTitle: "Synthetic registry trial",
  eligibilityCriteria: "- Age 18 years or older",
}));
const signals = {
  condition: "Lung cancer",
  biomarkers: [],
  location: "",
  conditionKeywords: [],
  keywords: [],
  mutationKeywords: [],
  negativeKeywords: [],
  demographics: {},
};
const response = (subset = trials) => ({
  text: JSON.stringify(
    subset.map((trial) => ({
      trialKey: trial.trialKey,
      nctId: trial.nctId,
      decision: "More Information Needed",
      rationale: "The trial site must verify eligibility.",
      criteria_assessments: [
        {
          criterion_id: "criterion:1",
          result: "unclear",
          patient_evidence_refs: [],
          missing_information: ["Confirm age"],
        },
      ],
    })),
  ),
});

describe("trial assessment provider timeout recovery", () => {
  const generateContent = vi.fn();
  let assessment: TrialAssessmentBatcher;
  beforeEach(async () => {
    generateContent.mockReset();
    const logger: Logger = {
      scope: "test",
      meta: {},
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      critical: vi.fn(),
      child: () => logger,
    };
    assessment = new TrialAssessmentBatcher({
      client: { models: { generateContent } } as unknown as GoogleGenAI,
      logger,
    });
  });
  const assess = () =>
    assessment.run({
      batch: trials,
      contextSummary: "Synthetic patient context",
      searchTerms: signals,
      language: "en",
      guidelineSeed: null,
      promptVersion: 2,
    });

  it.each([408, 504, 524])(
    "recovers HTTP %s by assessing both halves with complete evidence",
    async (status) => {
      // The provider gets the time remaining on the request deadline.
      // Keep synchronous setup from consuming a millisecond of that budget.
      const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now());
      onTestFinished(() => {
        clock.mockRestore();
      });
      generateContent
        .mockRejectedValueOnce(Object.assign(new Error("timeout"), { status }))
        .mockResolvedValueOnce(response(trials.slice(0, 2)))
        .mockResolvedValueOnce(response(trials.slice(2)));
      const result = await assess();
      expect(Object.keys(result)).toEqual(
        trials.map((trial) => trial.trialKey),
      );
      for (const assessment of Object.values(result)) {
        expect(assessment.criteria_assessments?.[0]?.criterion).toBe(
          "Age 18 years or older",
        );
      }
      expect(generateContent).toHaveBeenCalledTimes(3);
      for (const [request] of generateContent.mock.calls) {
        expect(request.config.httpOptions.timeout).toBe(90_000);
      }
    },
  );

  it("splits after the actual request deadline aborts the provider call", async () => {
    vi.useFakeTimers();
    try {
      generateContent
        .mockImplementationOnce(
          ({ config }) =>
            new Promise((_, reject) => {
              config.abortSignal.addEventListener(
                "abort",
                () => reject(config.abortSignal.reason),
                { once: true },
              );
            }),
        )
        .mockResolvedValueOnce(response(trials.slice(0, 2)))
        .mockResolvedValueOnce(response(trials.slice(2)));
      const pending = expect(assess()).resolves.toHaveProperty("NCT00000004-3");
      await vi.waitFor(() => expect(generateContent).toHaveBeenCalledTimes(1));
      await vi.advanceTimersByTimeAsync(90_000);
      await pending;
      expect(generateContent).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("recovers an aborted provider request", async () => {
    generateContent
      .mockRejectedValueOnce(new DOMException("Timed out", "TimeoutError"))
      .mockResolvedValueOnce(response(trials.slice(0, 2)))
      .mockResolvedValueOnce(response(trials.slice(2)));
    expect(Object.keys(await assess())).toHaveLength(4);
    expect(generateContent).toHaveBeenCalledTimes(3);
  });

  it("bounds eight short trials across two complete assessment requests", async () => {
    const additional = trials.map((trial, index) => ({
      ...trial,
      trialKey: `NCT0000000${index + 5}-${index + 4}`,
      nctId: `NCT0000000${index + 5}`,
    }));
    const candidates = [...trials, ...additional];
    generateContent.mockImplementation(async ({ contents }) => {
      const prompt: string = contents[0].parts[0].text;
      const requested = candidates.filter(({ trialKey }) =>
        prompt.includes(trialKey),
      );
      expect(requested).toHaveLength(4);
      return response(requested);
    });
    const result = await assessment.run({
      batch: [...trials, ...additional],
      contextSummary: "Synthetic patient context",
      searchTerms: signals,
      language: "en",
      guidelineSeed: null,
      promptVersion: 2,
    });
    expect(Object.keys(result)).toHaveLength(8);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("stops splitting at one trial and fails instead of returning partial results", async () => {
    const error = Object.assign(new Error("timeout"), { status: 524 });
    generateContent.mockRejectedValue(error);
    await expect(assess()).rejects.toBe(error);
    expect(generateContent).toHaveBeenCalledTimes(3);
  });

  it.each([400, 401, 429, 503])(
    "leaves HTTP %s to the job retry policy",
    async (status) => {
      const error = Object.assign(new Error("provider error"), { status });
      generateContent.mockRejectedValue(error);
      await expect(assess()).rejects.toBe(error);
      expect(generateContent).toHaveBeenCalledTimes(1);
    },
  );

  it("retains strict validation after splitting", async () => {
    generateContent
      .mockRejectedValueOnce(
        Object.assign(new Error("timeout"), { status: 524 }),
      )
      .mockResolvedValueOnce(response(trials.slice(0, 2)))
      .mockResolvedValueOnce({ text: "[]" });
    await expect(assess()).rejects.toThrow(
      "omitted one or more requested trials",
    );
    expect(generateContent).toHaveBeenCalledTimes(3);
  });
});
