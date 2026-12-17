import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type { Logger } from "~/lib/observability/logger";
import {
  DECISION_ORDER,
  DECISION_SCORE_WEIGHT,
  DEFAULT_CONTEXT_HASH,
  FIT_SCORE_WEIGHT,
  MAX_DECISION_ORDER_VALUE,
} from "./constants";
import {
  createTrialMatchRecord as createTrialMatchRecordValue,
  type InsertClinicalTrialMatch,
  replaceTrialMatches as replaceTrialMatchesValue,
} from "./persistence";
import type { ClinicalTrial, MatchTrialsInput, TrialAssessment } from "./types";
import { guardCompactTrialDecision } from "./verified-criteria";
export function computeRankingScore(
  decision: keyof typeof DECISION_ORDER,
  fitScore?: number,
  _relevanceScore?: number,
  diseaseMatchFactor?: number,
): number {
  const diseaseFactor =
    typeof diseaseMatchFactor === "number" &&
    Number.isFinite(diseaseMatchFactor)
      ? Math.min(Math.max(diseaseMatchFactor, 0), 1)
      : 1;

  const decisionScore = DECISION_ORDER[decision] ?? DECISION_ORDER.Unknown;

  // HEAVY PENALTY for Likely Ineligible to bury them.
  if (decision === "Likely Ineligible") {
    return 0;
  }

  const normalizedDecision =
    MAX_DECISION_ORDER_VALUE === 0
      ? 1
      : 1 - decisionScore / MAX_DECISION_ORDER_VALUE;
  const normalizedFit =
    typeof fitScore === "number" && Number.isFinite(fitScore)
      ? Math.min(Math.max(fitScore, 0), 100) / 100
      : 0;
  const compositeScore =
    normalizedDecision * DECISION_SCORE_WEIGHT +
    normalizedFit * FIT_SCORE_WEIGHT;
  return Math.round(compositeScore * 100 * diseaseFactor);
}
function createDeferredAssessment(
  trial: ClinicalTrial,
  reasons: string[],
  language?: string,
): TrialAssessment {
  const missing = new Set([
    ...(trial.warningSignals ?? []),
    ...reasons.filter(Boolean),
  ]);

  const copy = getMergedDictionary(
    resolveLanguagePreference(language ?? "en", "stored").effectiveLanguage,
  ).common.aiFallbacks;

  return {
    decision: "Not Assessed",
    rationale:
      reasons.length > 0
        ? formatTranslation(copy.manualReviewRequiredTemplate, {
            reasons: reasons.join("; "),
          })
        : copy.manualReviewRequired,
    // Discovery signals can come from exclusion text, never patient evidence.
    matched_criteria: [],
    missing_information: Array.from(missing),
  };
}
function createAssessmentFallback(language?: string): TrialAssessment {
  const copy = getMergedDictionary(
    resolveLanguagePreference(language ?? "en", "stored").effectiveLanguage,
  ).common.aiFallbacks;
  return {
    decision: "Not Assessed",
    rationale: copy.eligibilityUnavailable,
    matched_criteria: [],
    missing_information: [copy.manualReviewRequired],
  };
}
export function enrichAssessmentWithSignals(
  assessment: TrialAssessment,
  _trial: ClinicalTrial,
  additionalWarnings: string[] = [],
): TrialAssessment {
  const matches = new Set(
    assessment.decision === "Not Assessed" ? [] : assessment.matched_criteria,
  );

  const warnings = new Set([
    ...(assessment.missing_information ?? []),
    ...additionalWarnings,
  ]);

  const matchedCriteria = Array.from(matches).filter(Boolean);
  const missingInformation = Array.from(warnings).filter(Boolean);
  const decision = assessment.decision;

  return {
    ...assessment,
    decision,
    matched_criteria: matchedCriteria,
    missing_information: missingInformation,
  };
}
function rankedRecord(
  input: MatchTrialsInput,
  trial: ClinicalTrial,
  assessment: TrialAssessment,
) {
  return createTrialMatchRecordValue({
    patientId: input.patientId,
    trial,
    assessment,
    rankingScore: computeRankingScore(
      assessment.decision,
      trial.fitScore,
      assessment.relevanceScore,
      trial.diseaseMatchFactor,
    ),
    contextHash: input.contextHash ?? DEFAULT_CONTEXT_HASH,
    promptVersion: input.promptVersion ?? 1,
    schemaVersion: input.schemaVersion ?? 1,
    resultSetId: input.resultSetId,
    policy: input.searchTerms
      ? {
          searchTerms: input.searchTerms,
          strictLocation: Boolean(input.strictLocation),
        }
      : undefined,
  });
}
export class TrialRankingPublication {
  constructor(
    private readonly db: DrizzleD1Database<typeof schema>,
    private readonly logger: Logger,
  ) {}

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
    return this.publish(
      input.matchInput,
      input.trials,
      input.assessments,
      input.pendingAssessments,
      input.preAssessmentReasons,
      input.beforePersist,
    );
  }

  async publishProvisional(
    input: MatchTrialsInput,
    trials: ClinicalTrial[],
    reasons: Map<number, string[]>,
    beforePersist?: () => Promise<void>,
  ) {
    const records = trials.map((trial, index) =>
      rankedRecord(
        input,
        trial,
        createDeferredAssessment(
          trial,
          reasons.get(index) ?? [],
          input.language,
        ),
      ),
    );
    await beforePersist?.();
    await this.replaceMatches(input.patientId, records, input);
    return records.length;
  }
  private async publish(
    input: MatchTrialsInput,
    trials: ClinicalTrial[],
    allAssessments: Record<string, TrialAssessment>,
    pendingAssessments: { index: number; trialKey: string }[],
    preAssessmentReasons: Record<number, string[]>,
    beforePersist?: () => Promise<void>,
  ): Promise<number> {
    const assessmentsByIndex = new Map<number, TrialAssessment>();

    // Map deferred assessments for non-pending trials
    for (let index = 0; index < trials.length; index += 1) {
      const trial = trials[index];
      if (!trial) continue;
      const isPending = pendingAssessments.some((p) => p.index === index);
      if (!isPending) {
        assessmentsByIndex.set(
          index,
          createDeferredAssessment(
            trial,
            preAssessmentReasons[index] ?? [],
            input.language,
          ),
        );
      }
    }

    // Map LLM assessments for pending trials
    let fallbackAssessments = 0;
    for (const pending of pendingAssessments) {
      const assessment =
        allAssessments[pending.trialKey] ??
        createAssessmentFallback(input.language);
      if (!allAssessments[pending.trialKey]) {
        fallbackAssessments += 1;
      }
      assessmentsByIndex.set(
        pending.index,
        (input.promptVersion ?? 1) >= 2 &&
          assessment.decision !== "Not Assessed"
          ? guardCompactTrialDecision(
              assessment,
              input.language,
              input.contextSummary,
              trials[pending.index]?.eligibility_criteria ?? "",
            )
          : assessment,
      );
    }

    if (fallbackAssessments > 0) {
      this.logger.warn(
        "Some trials fell back to manual review; LLM results were missing",
        {
          patientId: input.patientId,
          missingAssessments: fallbackAssessments,
          requestedAssessments: pendingAssessments.length,
        },
      );
    }

    const pendingRecords: InsertClinicalTrialMatch[] = [];
    for (let index = 0; index < trials.length; index += 1) {
      const trial = trials[index];
      if (!trial) continue;

      const assessment =
        assessmentsByIndex.get(index) ??
        createAssessmentFallback(input.language);
      const enriched = enrichAssessmentWithSignals(
        assessment,
        trial,
        preAssessmentReasons[index] ?? [],
      );
      pendingRecords.push(rankedRecord(input, trial, enriched));
    }

    await beforePersist?.();
    await this.replaceMatches(input.patientId, pendingRecords, input);

    this.logger.info("Stored final trial matches", {
      patientId: input.patientId,
      stored: pendingRecords.length,
    });

    return pendingRecords.length;
  }
  async replaceMatches(
    patientId: string,
    records: InsertClinicalTrialMatch[],
    versions: {
      promptVersion?: number;
      schemaVersion?: number;
      contextHash?: string;
      resultSetId?: string;
    } = {},
  ): Promise<void> {
    await replaceTrialMatchesValue(this.db, patientId, records, {
      promptVersion: versions.promptVersion ?? 1,
      schemaVersion: versions.schemaVersion ?? 1,
      contextHash:
        versions.contextHash ?? records[0]?.contextHash ?? DEFAULT_CONTEXT_HASH,
      resultSetId: versions.resultSetId,
    });
  }
}
