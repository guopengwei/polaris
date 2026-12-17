import type { GoogleGenAI } from "@google/genai";
import type { EncryptedLlmCache } from "@workers/shared/llm-cache";
import type { RateLimiter } from "@workers/shared/rate-limit";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import type { Logger } from "~/lib/observability/logger";
import { TrialAssessmentBatcher } from "./assessment-batching";
import {
  computeRankingScore,
  enrichAssessmentWithSignals,
  TrialRankingPublication,
} from "./ranking-publication";
import { TrialRegistrySource } from "./registry-source";
import { evaluatePreAssessment, scoreTrial } from "./search-criteria";
import { TrialSearchDiscovery } from "./search-discovery";
import type { ClinicalTrial, MatchTrialsInput, TrialAssessment } from "./types";

export class TrialMatchPhaseRunner {
  private readonly registry: TrialRegistrySource;
  readonly discovery: TrialSearchDiscovery;
  readonly assessment: TrialAssessmentBatcher;
  readonly publication: TrialRankingPublication;
  constructor(
    client: GoogleGenAI,
    db: DrizzleD1Database<typeof schema>,
    private readonly logger: Logger,
    limiter?: RateLimiter,
    cache?: EncryptedLlmCache,
    cacheScope?: string,
  ) {
    this.registry = new TrialRegistrySource(logger, cache);
    const model = { client, logger, cache, cacheScope };
    this.assessment = new TrialAssessmentBatcher(model);
    this.publication = new TrialRankingPublication(db, logger);
    this.discovery = new TrialSearchDiscovery(
      model,
      this.registry,
      this.assessment,
      this.publication,
      limiter,
    );
  }
  async assessSingleTrial(input: {
    trialId: string;
    nctId: string;
    contextSummary: string;
    contextHash: string;
    language?: string;
    guidelineSeed?: string | null;
    promptVersion?: number;
  }): Promise<{
    registry: ClinicalTrial;
    decision: string;
    rationale: string;
    matchedCriteria: string[];
    missingInformation: string[];
    rankingScore: number;
    criteriaAssessments?: NonNullable<TrialAssessment["criteria_assessments"]>;
    scoreBreakdown?: NonNullable<TrialAssessment["score_breakdown"]>;
  }> {
    this.logger.info("Starting single trial assessment", {
      trialId: input.trialId,
      nctId: input.nctId,
    });

    // Fetch trial from ClinicalTrials.gov
    const trial = await this.registry.fetchTrialByNctId(input.nctId);
    if (!trial) {
      throw new Error(`Trial ${input.nctId} not found on ClinicalTrials.gov`);
    }

    // Extract search terms from patient context
    const searchTerms = await this.discovery.extractSearchTerms(
      input.contextSummary,
      input.language,
      input.guidelineSeed,
      input.promptVersion,
    );

    if (
      trial.nct_id.trim().toUpperCase() !== input.nctId.trim().toUpperCase() ||
      !evaluatePreAssessment(trial, searchTerms, false).allowAssessment
    ) {
      throw new Error("trial-reassessment-precheck-failed");
    }

    // Score the trial for fit
    const scored = scoreTrial(trial, searchTerms);
    const scoredTrial = {
      ...trial,
      fitScore: scored.fitScore,
      diseaseMatchFactor: scored.diseaseMatchFactor,
      matchSignals: scored.matchSignals,
      warningSignals: scored.warningSignals,
    };

    // Perform LLM assessment
    const assessment = await this.assessment.assessEligibility(
      input.contextSummary,
      trial.title,
      trial.nct_id,
      trial.eligibility_criteria,
      searchTerms,
      input.language,
      input.guidelineSeed,
      input.promptVersion,
    );

    // Enrich with signals
    const enriched = enrichAssessmentWithSignals(assessment, scoredTrial);

    // Compute ranking score
    const rankingScore = computeRankingScore(
      enriched.decision,
      scoredTrial.fitScore,
      enriched.relevanceScore,
      scoredTrial.diseaseMatchFactor,
    );

    this.logger.info("Single trial assessment complete", {
      trialId: input.trialId,
      nctId: input.nctId,
      decision: enriched.decision,
      rankingScore,
    });

    return {
      registry: trial,
      decision: enriched.decision,
      rationale: enriched.rationale,
      matchedCriteria: enriched.matched_criteria,
      missingInformation: enriched.missing_information,
      rankingScore,
      criteriaAssessments: enriched.criteria_assessments ?? [],
      scoreBreakdown: enriched.score_breakdown ?? [],
    };
  }
  async runCanonical(input: MatchTrialsInput): Promise<number> {
    const discovery = await this.discovery.run(input);
    const assessments: Record<string, TrialAssessment> = {};
    for (const batch of discovery.assessmentBatches) {
      Object.assign(
        assessments,
        await this.assessment.run({
          batch,
          contextSummary: input.contextSummary,
          searchTerms: discovery.searchTerms,
          language: input.language,
          guidelineSeed: input.guidelineSeed,
          promptVersion: input.promptVersion,
        }),
      );
    }
    return this.publication.run({
      matchInput: input,
      trials: discovery.trials,
      assessments,
      pendingAssessments: discovery.pendingAssessments,
      preAssessmentReasons: discovery.preAssessmentReasons,
    });
  }
}
