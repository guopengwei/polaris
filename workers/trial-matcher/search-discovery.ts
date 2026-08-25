import type { TrialMatcherEngine } from "./engine";
import type { MatchTrialsInput } from "./types";

export class TrialSearchDiscovery {
  constructor(private readonly engine: TrialMatcherEngine) {}

  async run(input: MatchTrialsInput, beforePersist?: () => Promise<void>) {
    const result = await this.engine.runSearchPhase(input, beforePersist);
    const pendingKeys = new Set<string>();
    for (const pending of result.pendingAssessments) {
      if (
        !Number.isInteger(pending.index) ||
        pending.index < 0 ||
        !result.trials[pending.index] ||
        pendingKeys.has(pending.trialKey)
      ) {
        throw new Error("trial-search-discovery-contract-invalid");
      }
      pendingKeys.add(pending.trialKey);
    }
    for (const batch of result.assessmentBatches) {
      for (const request of batch) {
        if (!pendingKeys.has(request.trialKey)) {
          throw new Error("trial-search-batch-contract-invalid");
        }
      }
    }
    return result;
  }
}
