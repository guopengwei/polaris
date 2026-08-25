import type { TrialMatcherEngine } from "./engine";
import type { TrialAssessmentRequest, TrialSearchTerms } from "./types";

export function runTrialAssessmentBatch(
  engine: TrialMatcherEngine,
  input: {
    batch: TrialAssessmentRequest[];
    contextSummary: string;
    searchTerms: TrialSearchTerms;
    language?: string;
    guidelineSeed?: string | null;
    promptVersion?: number;
  },
) {
  return new TrialAssessmentBatcher(engine).run(input);
}

export class TrialAssessmentBatcher {
  constructor(private readonly engine: TrialMatcherEngine) {}

  async run(input: {
    batch: TrialAssessmentRequest[];
    contextSummary: string;
    searchTerms: TrialSearchTerms;
    language?: string;
    guidelineSeed?: string | null;
    promptVersion?: number;
  }) {
    const requestedKeys = new Set(input.batch.map((item) => item.trialKey));
    if (requestedKeys.size !== input.batch.length) {
      throw new Error("trial-assessment-batch-duplicate-key");
    }
    const results = await this.engine.runAssessBatch(
      input.batch,
      input.contextSummary,
      input.searchTerms,
      input.language,
      input.guidelineSeed,
      input.promptVersion,
    );
    if (Object.keys(results).some((key) => !requestedKeys.has(key))) {
      throw new Error("trial-assessment-batch-output-key-invalid");
    }
    return results;
  }
}
