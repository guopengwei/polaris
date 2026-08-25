import { TrialAssessmentBatcher } from "./assessment-batching";
import type { TrialMatcherEngine } from "./engine";
import { TrialRankingPublication } from "./ranking-publication";
import { TrialSearchDiscovery } from "./search-discovery";
import type { MatchTrialsInput, TrialAssessment } from "./types";

export class TrialMatchPhaseRunner {
  private readonly discovery: TrialSearchDiscovery;
  private readonly batcher: TrialAssessmentBatcher;
  private readonly publication: TrialRankingPublication;

  constructor(engine: TrialMatcherEngine) {
    this.discovery = new TrialSearchDiscovery(engine);
    this.batcher = new TrialAssessmentBatcher(engine);
    this.publication = new TrialRankingPublication(engine);
  }

  runSearch(...args: Parameters<TrialSearchDiscovery["run"]>) {
    return this.discovery.run(...args);
  }

  runAssessment(input: Parameters<TrialAssessmentBatcher["run"]>[0]) {
    return this.batcher.run(input);
  }

  runPublication(input: Parameters<TrialRankingPublication["run"]>[0]) {
    return this.publication.run(input);
  }

  async runCanonical(input: MatchTrialsInput): Promise<number> {
    const discovery = await this.runSearch(input);
    const assessments: Record<string, TrialAssessment> = {};
    for (const batch of discovery.assessmentBatches) {
      Object.assign(
        assessments,
        await this.runAssessment({
          batch,
          contextSummary: input.contextSummary,
          searchTerms: discovery.searchTerms,
          language: input.language,
          guidelineSeed: input.guidelineSeed,
          promptVersion: input.promptVersion,
        }),
      );
    }
    return this.runPublication({
      matchInput: input,
      trials: discovery.trials,
      assessments,
      pendingAssessments: discovery.pendingAssessments,
      preAssessmentReasons: discovery.preAssessmentReasons,
    });
  }
}
