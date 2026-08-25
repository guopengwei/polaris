import type { TrialMatcherEngine } from "./engine";
import type { ClinicalTrial, MatchTrialsInput, TrialAssessment } from "./types";

export function runTrialRankingPublication(
  engine: TrialMatcherEngine,
  input: {
    matchInput: MatchTrialsInput;
    trials: ClinicalTrial[];
    assessments: Record<string, TrialAssessment>;
    pendingAssessments: { index: number; trialKey: string }[];
    preAssessmentReasons: Record<number, string[]>;
    beforePersist?: () => Promise<void>;
  },
) {
  return new TrialRankingPublication(engine).run(input);
}

export class TrialRankingPublication {
  constructor(private readonly engine: TrialMatcherEngine) {}

  run(input: {
    matchInput: MatchTrialsInput;
    trials: ClinicalTrial[];
    assessments: Record<string, TrialAssessment>;
    pendingAssessments: { index: number; trialKey: string }[];
    preAssessmentReasons: Record<number, string[]>;
    beforePersist?: () => Promise<void>;
  }) {
    const pendingKeys = new Set(
      input.pendingAssessments.map((pending) => pending.trialKey),
    );
    if (
      input.pendingAssessments.some(
        (pending) =>
          !Number.isInteger(pending.index) ||
          pending.index < 0 ||
          !input.trials[pending.index],
      ) ||
      Object.keys(input.assessments).some((key) => !pendingKeys.has(key))
    ) {
      throw new Error("trial-ranking-publication-contract-invalid");
    }
    return this.engine.runFinalizePhase(
      input.matchInput,
      input.trials,
      input.assessments,
      input.pendingAssessments,
      input.preAssessmentReasons,
      input.beforePersist,
    );
  }
}
