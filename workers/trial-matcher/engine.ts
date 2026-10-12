import type { GoogleGenAI } from "@google/genai";
import { ThinkingLevel } from "@google/genai";
import {
  assertGeneratedLanguage,
  shouldApplyLanguageGuardrail,
} from "@workers/shared/language-guardrail";
import {
  type EncryptedLlmCache,
  hashFingerprint,
} from "@workers/shared/llm-cache";
import type { WorkerLogger } from "@workers/shared/logger";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import type { RateLimiter } from "@workers/shared/rate-limit";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import { getResponseText } from "~/lib/gemini/response";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import {
  clampTrialAssessmentLimit,
  DEFAULT_TRIAL_ASSESSMENT_LIMIT,
} from "~/lib/services/trial-matching/constants";
import type {
  EligibilityAssessmentExecutor,
  EligibilityAssessmentTask,
  ModelFindingOutput,
} from "~/lib/trial-candidate-assessment";
import * as assessmentRecovery from "./assessment-timeout";
import { parseAssessmentBatchResponse } from "./batch-response";
import {
  ASSESSMENT_BATCH_CONCURRENCY,
  ASSESSMENT_BATCH_SIZE,
  BASKET_TRIAL_DISEASE_MATCH_FACTOR,
  BASKET_TRIAL_TERMS,
  BROAD_CONDITION_TERMS,
  COUNTRY_ALIAS_TO_CANONICAL,
  CTGOV_BATCH_SIZE,
  DECISION_ORDER,
  DECISION_SCORE_WEIGHT,
  DEFAULT_CONTEXT_HASH,
  DEFAULT_LOCATION_FALLBACK,
  FIT_SCORE_WEIGHT,
  INTERVENTIONAL_STUDY_TYPE,
  LOCATION_TIER_SCORE,
  MAX_CONTEXT_CHARS,
  MAX_CRITERIA_CHARS,
  MAX_DECISION_ORDER_VALUE,
  MAX_ENHANCED_EVIDENCE_SOURCE_CHARS,
  MAX_EXTENDED_RESULTS,
  MAX_LOCATION_SUMMARY_ITEMS,
  MAX_PAGINATED_PAGES,
  MAX_QUERY_PLANS,
  MAX_STORED_TRIALS,
  MIN_POSITIVE_FIT_SCORE,
  NO_LOCATION_PREFERENCE_TOKENS,
  RECRUITING_STATUS_SET,
  SEARCH_MODEL,
  STATUS_FILTER_PARAMS,
  STATUS_SCORE_MAP,
  SUBTYPE_MISSING_MATCH_FACTOR,
  TARGET_BATCH_CONTEXT_CHARS,
  THERAPY_THEMES,
  TREATMENT_PRIMARY_PURPOSE,
  TRIAL_MATCHER_MODEL_TIMEOUT_MS,
  WEIGHTS,
} from "./constants";
import {
  indexExplicitRegistryCriteria,
  normalizeRegistryCriterionText,
  TRIAL_CRITERION_REFERENCE_CONTRACT,
} from "./criteria";
import {
  assessmentResponseSchema,
  candidateEligibilityResponseSchema,
  trialSearchTermsResponseSchema,
} from "./gemini-schemas";
import {
  createTrialMatchRecord as createTrialMatchRecordValue,
  type InsertClinicalTrialMatch,
  replaceTrialMatches as replaceTrialMatchesValue,
} from "./persistence";
import {
  assessmentBatchFitsEvidencePacket,
  buildAssessmentBatchPrompt,
  buildBatchLanguageInstruction,
  buildCandidateEligibilityAssessmentPrompt,
  buildEligibilityPrompt,
  buildSearchTermsPrompt,
  formatSearchSignals,
} from "./prompts";
import { stableStringify } from "./stable-json";
import type {
  ClinicalTrial,
  ClinicalTrialsApiResponse,
  LocationMatchTier,
  MatchTrialsInput,
  ParsedLocation,
  PendingTrialAssessment,
  PreAssessmentOutcome,
  PreparedTrialAssessment,
  QueryPlan,
  TrialAssessment,
  TrialAssessmentRequest,
  TrialInclusionOutcome,
  TrialSearchTerms,
} from "./types";

export type {
  ClinicalTrial,
  MatchTrialsInput,
  TrialAssessment,
  TrialAssessmentRequest,
  TrialSearchTerms,
} from "./types";

export class TrialMatcherEngine {
  private readonly searchTermsCache = new Map<string, TrialSearchTerms>();
  private readonly searchTermsCacheLimit = 32;
  private readonly maxRetries = 3;
  private readonly requestTimeout = 30000;

  constructor(
    private readonly client: GoogleGenAI,
    private readonly db: DrizzleD1Database<typeof schema>,
    private readonly logger: WorkerLogger,
    private readonly globalRateLimiter?: RateLimiter,
    private readonly cache?: EncryptedLlmCache,
  ) {}

  private buildSearchTermsCacheKey(
    contextHash: string,
    language?: string,
    overrides?: MatchTrialsInput["searchOverrides"],
    guidelineSeed?: string | null,
    promptVersion = 1,
    schemaVersion = 1,
  ): string {
    const normalizedLanguage = normalizeQueueLanguage(language);
    const overrideSignature = overrides ? stableStringify(overrides) : "";

    return `${contextHash}:${normalizedLanguage}:prompt-${promptVersion}:schema-${schemaVersion}:${overrideSignature}:${guidelineSeed ?? ""}`;
  }

  private setSearchTermsCache(key: string, terms: TrialSearchTerms): void {
    if (this.searchTermsCache.size >= this.searchTermsCacheLimit) {
      this.searchTermsCache.clear();
    }
    this.searchTermsCache.set(key, terms);
  }

  private resolveAssessmentLimit(limit?: number): number {
    return Math.min(
      clampTrialAssessmentLimit(limit ?? DEFAULT_TRIAL_ASSESSMENT_LIMIT),
      MAX_STORED_TRIALS,
    );
  }

  private truncateWithWarning(
    text: string,
    maxLength: number,
    label: string,
  ): string {
    if (text.length <= maxLength) {
      return text;
    }
    this.logger.warn(`${label} truncated for LLM input`, {
      originalLength: text.length,
      truncatedTo: maxLength,
    });
    return this.truncateText(text, maxLength);
  }

  private truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
      return text;
    }
    if (maxLength < 512) {
      return text.substring(0, maxLength);
    }
    const marker =
      "\n\n[...middle omitted; verify against source criteria...]\n\n";
    const available = maxLength - marker.length;
    const headLength = Math.ceil(available / 2);
    const tailLength = Math.floor(available / 2);
    return `${text.slice(0, headLength)}${marker}${text.slice(-tailLength)}`;
  }

  private prepareTrialAssessment(
    trial: TrialAssessmentRequest,
    safeContext: string,
    criteriaLimit: number,
    enhanced: boolean,
  ): PreparedTrialAssessment {
    const label = `Eligibility criteria for ${trial.nctId}`;
    if (!enhanced) {
      return {
        ...trial,
        safeCriteria: this.truncateWithWarning(
          trial.eligibilityCriteria,
          criteriaLimit,
          label,
        ),
      };
    }

    const upperBound = Math.min(
      trial.eligibilityCriteria.length,
      criteriaLimit,
    );
    let lowerBound = 0;
    let remainingUpperBound = upperBound;
    let safeLimit = 0;

    while (lowerBound <= remainingUpperBound) {
      const candidateLimit = Math.floor((lowerBound + remainingUpperBound) / 2);
      const candidate: PreparedTrialAssessment = {
        ...trial,
        safeCriteria: this.truncateText(
          trial.eligibilityCriteria,
          candidateLimit,
        ),
      };
      if (
        assessmentBatchFitsEvidencePacket({
          safeContext,
          trials: [candidate],
        })
      ) {
        safeLimit = candidateLimit;
        lowerBound = candidateLimit + 1;
      } else {
        remainingUpperBound = candidateLimit - 1;
      }
    }

    return {
      ...trial,
      safeCriteria: this.truncateWithWarning(
        trial.eligibilityCriteria,
        safeLimit,
        label,
      ),
    };
  }

  private containsClinicalTerm(text: string, term: string): boolean {
    const normalizedTerm = this.normalizeTextForOverlap(term).trim();
    if (!normalizedTerm) return false;
    const normalizedText = ` ${this.normalizeTextForOverlap(text).trim()} `;
    return normalizedText.includes(` ${normalizedTerm} `);
  }

  async matchTrials(input: MatchTrialsInput): Promise<number> {
    const contextHash = input.contextHash ?? DEFAULT_CONTEXT_HASH;
    const searchCacheKey = this.buildSearchTermsCacheKey(
      contextHash,
      input.language,
      input.searchOverrides,
      input.guidelineSeed,
      input.promptVersion ?? 1,
      input.schemaVersion ?? 1,
    );
    const cachedTerms = this.searchTermsCache.get(searchCacheKey);
    const searchTerms =
      cachedTerms ??
      this.applySearchOverrides(
        await this.extractSearchTerms(
          input.contextSummary,
          input.language,
          input.guidelineSeed,
          input.promptVersion,
        ),
        input.searchOverrides,
      );
    if (!cachedTerms) {
      this.setSearchTermsCache(searchCacheKey, searchTerms);
    }
    const trials = await this.searchClinicalTrials(
      searchTerms,
      input.searchOverrides?.therapyFocus,
    );
    if (trials.length === 0) {
      await this.replaceTrialMatches(input.patientId, [], input);
      this.logger.warn("Trial search returned no studies", {
        patientId: input.patientId,
      });
      return 0;
    }

    const assessmentLimit = this.resolveAssessmentLimit(input.assessmentLimit);
    const pendingRecords: InsertClinicalTrialMatch[] = [];
    const limitedTrials = trials.slice(0, assessmentLimit);
    const deferredReasonCounts = new Map<string, number>();
    let assessedCount = 0;
    let fallbackAssessments = 0;
    const assessmentsByIndex = new Map<number, TrialAssessment>();
    const preAssessmentReasons = new Map<number, string[]>();
    const pendingAssessments: PendingTrialAssessment[] = [];

    for (let index = 0; index < limitedTrials.length; index += 1) {
      const trial = limitedTrials[index];
      if (!trial) {
        continue;
      }

      const preAssessment = this.evaluatePreAssessment(
        trial,
        searchTerms,
        Boolean(input.strictLocation),
      );
      preAssessmentReasons.set(index, preAssessment.reasons);

      if (preAssessment.allowAssessment) {
        const trialKey = `${trial.nct_id || "unknown"}-${index}`;
        pendingAssessments.push({ index, trial, trialKey });
        assessedCount += 1;
      } else {
        if (preAssessment.reasons.length === 0) {
          this.incrementDeferredReasonCounts(deferredReasonCounts, [
            "Manual review required",
          ]);
        } else {
          this.incrementDeferredReasonCounts(
            deferredReasonCounts,
            preAssessment.reasons,
          );
        }
        assessmentsByIndex.set(
          index,
          this.createDeferredAssessment(
            trial,
            preAssessment.reasons.length > 0
              ? preAssessment.reasons
              : ["Trial does not meet top match criteria"],
            input.language,
          ),
        );
      }
    }

    // Store provisional heuristic matches quickly before LLM assessment
    const provisionalRecords: InsertClinicalTrialMatch[] = limitedTrials.map(
      (trial, index) => {
        const deferred = this.createDeferredAssessment(
          trial,
          preAssessmentReasons.get(index) ?? [],
          input.language,
        );
        const rankingScore = this.computeRankingScore(
          deferred.decision,
          trial.fitScore,
          deferred.relevanceScore,
          trial.diseaseMatchFactor,
        );
        return this.createTrialMatchRecord({
          patientId: input.patientId,
          trial,
          assessment: deferred,
          rankingScore,
          contextHash,
          promptVersion: input.promptVersion ?? 1,
          schemaVersion: input.schemaVersion ?? 1,
          resultSetId: input.resultSetId,
        });
      },
    );
    if (provisionalRecords.length > 0) {
      await this.replaceTrialMatches(
        input.patientId,
        provisionalRecords,
        input,
      );
    }

    if (pendingAssessments.length > 0) {
      const batchRequests: TrialAssessmentRequest[] = pendingAssessments.map(
        (pending) => ({
          trialKey: pending.trialKey,
          trialTitle: pending.trial.title,
          nctId: pending.trial.nct_id,
          eligibilityCriteria: pending.trial.eligibility_criteria,
        }),
      );
      const batchResults = await this.assessTrialsWithLlm(
        input.contextSummary,
        batchRequests,
        searchTerms,
        input.language,
        input.guidelineSeed,
        input.promptVersion,
      );
      for (const pending of pendingAssessments) {
        const assessment =
          batchResults.get(pending.trialKey) ??
          this.createAssessmentFallback(input.language);
        if (!batchResults.has(pending.trialKey)) {
          fallbackAssessments += 1;
        }
        assessmentsByIndex.set(pending.index, assessment);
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
    }

    for (let index = 0; index < limitedTrials.length; index += 1) {
      const trial = limitedTrials[index];
      if (!trial) {
        continue;
      }

      const assessment =
        assessmentsByIndex.get(index) ??
        this.createAssessmentFallback(input.language);
      const enriched = this.enrichAssessmentWithSignals(
        assessment,
        trial,
        preAssessmentReasons.get(index) ?? [],
      );
      const rankingScore = this.computeRankingScore(
        enriched.decision,
        trial.fitScore,
        enriched.relevanceScore,
        trial.diseaseMatchFactor,
      );

      pendingRecords.push(
        this.createTrialMatchRecord({
          patientId: input.patientId,
          trial,
          assessment: enriched,
          rankingScore,
          contextHash,
          promptVersion: input.promptVersion ?? 1,
          schemaVersion: input.schemaVersion ?? 1,
          resultSetId: input.resultSetId,
        }),
      );
    }

    await this.replaceTrialMatches(input.patientId, pendingRecords, input);

    this.logger.info("Stored trial matches", {
      patientId: input.patientId,
      stored: pendingRecords.length,
      assessed: assessedCount,
      deferredReasons: Object.fromEntries(deferredReasonCounts),
      recruiting: limitedTrials.filter((trial) =>
        this.isRecruitingStatus(trial.statusKey),
      ).length,
    });

    return pendingRecords.length;
  }

  /**
   * Phase 1: Extract search terms, search ClinicalTrials.gov, pre-assess,
   * store provisional matches, and return data needed for assess batches.
   */
  async runSearchPhase(
    input: MatchTrialsInput,
    beforePersist?: () => Promise<void>,
  ): Promise<{
    searchTerms: TrialSearchTerms;
    trials: ClinicalTrial[];
    pendingAssessments: { index: number; trialKey: string }[];
    assessmentBatches: TrialAssessmentRequest[][];
    provisionalCount: number;
    preAssessmentReasons: Record<number, string[]>;
  }> {
    const contextHash = input.contextHash ?? DEFAULT_CONTEXT_HASH;
    const searchCacheKey = this.buildSearchTermsCacheKey(
      contextHash,
      input.language,
      input.searchOverrides,
      input.guidelineSeed,
      input.promptVersion ?? 1,
      input.schemaVersion ?? 1,
    );
    const cachedTerms = this.searchTermsCache.get(searchCacheKey);
    const searchTerms =
      cachedTerms ??
      this.applySearchOverrides(
        await this.extractSearchTerms(
          input.contextSummary,
          input.language,
          input.guidelineSeed,
          input.promptVersion,
        ),
        input.searchOverrides,
      );
    if (!cachedTerms) {
      this.setSearchTermsCache(searchCacheKey, searchTerms);
    }

    const trials = await this.searchClinicalTrials(
      searchTerms,
      input.searchOverrides?.therapyFocus,
    );
    if (trials.length === 0) {
      await beforePersist?.();
      await this.replaceTrialMatches(input.patientId, [], input);
      this.logger.warn("Trial search returned no studies", {
        patientId: input.patientId,
      });
      return {
        searchTerms,
        trials: [],
        pendingAssessments: [],
        assessmentBatches: [],
        provisionalCount: 0,
        preAssessmentReasons: {},
      };
    }

    const assessmentLimit = this.resolveAssessmentLimit(input.assessmentLimit);
    const limitedTrials = trials.slice(0, assessmentLimit);
    const pendingAssessments: PendingTrialAssessment[] = [];
    const preAssessmentReasons = new Map<number, string[]>();

    for (let index = 0; index < limitedTrials.length; index += 1) {
      const trial = limitedTrials[index];
      if (!trial) continue;

      const preAssessment = this.evaluatePreAssessment(
        trial,
        searchTerms,
        Boolean(input.strictLocation),
      );
      preAssessmentReasons.set(index, preAssessment.reasons);

      if (preAssessment.allowAssessment) {
        const trialKey = `${trial.nct_id || "unknown"}-${index}`;
        pendingAssessments.push({ index, trial, trialKey });
      }
    }

    // Store provisional heuristic matches
    const provisionalRecords: InsertClinicalTrialMatch[] = limitedTrials.map(
      (trial, index) => {
        const deferred = this.createDeferredAssessment(
          trial,
          preAssessmentReasons.get(index) ?? [],
          input.language,
        );
        const rankingScore = this.computeRankingScore(
          deferred.decision,
          trial.fitScore,
          deferred.relevanceScore,
          trial.diseaseMatchFactor,
        );
        return this.createTrialMatchRecord({
          patientId: input.patientId,
          trial,
          assessment: deferred,
          rankingScore,
          contextHash,
          promptVersion: input.promptVersion ?? 1,
          schemaVersion: input.schemaVersion ?? 1,
          resultSetId: input.resultSetId,
        });
      },
    );
    if (provisionalRecords.length > 0) {
      await beforePersist?.();
      await this.replaceTrialMatches(
        input.patientId,
        provisionalRecords,
        input,
      );
    }

    // Build assessment batches for pending trials
    const batchRequests: TrialAssessmentRequest[] = pendingAssessments.map(
      (pending) => ({
        trialKey: pending.trialKey,
        trialTitle: pending.trial.title,
        nctId: pending.trial.nct_id,
        eligibilityCriteria: pending.trial.eligibility_criteria,
      }),
    );

    const enhanced = (input.promptVersion ?? 1) >= 2;
    const safeContext = this.truncateWithWarning(
      input.contextSummary,
      enhanced ? MAX_ENHANCED_EVIDENCE_SOURCE_CHARS : MAX_CONTEXT_CHARS,
      "Patient context for batch assessments",
    );
    const searchSignalText = formatSearchSignals(searchTerms);
    const assessmentBatches = this.buildAssessmentBatches(
      batchRequests,
      {
        safeContext,
        searchSignalText,
      },
      input.promptVersion,
    );

    // Convert Map to plain object for serialization
    const reasonsObj: Record<number, string[]> = {};
    for (const [key, value] of preAssessmentReasons) {
      reasonsObj[key] = value;
    }

    return {
      searchTerms,
      trials: limitedTrials,
      pendingAssessments: pendingAssessments.map((p) => ({
        index: p.index,
        trialKey: p.trialKey,
      })),
      assessmentBatches: assessmentBatches.map((batch) =>
        batch.map((item) => ({
          trialKey: item.trialKey,
          trialTitle: item.trialTitle,
          nctId: item.nctId,
          eligibilityCriteria: item.eligibilityCriteria,
        })),
      ),
      provisionalCount: provisionalRecords.length,
      preAssessmentReasons: reasonsObj,
    };
  }

  /**
   * Phase 2: Assess a single batch of trials via LLM.
   * Returns a map of trialKey → TrialAssessment.
   */
  async runAssessBatch(
    batch: TrialAssessmentRequest[],
    contextSummary: string,
    searchTerms: TrialSearchTerms,
    language?: string,
    guidelineSeed?: string | null,
    promptVersion?: number,
  ): Promise<Record<string, TrialAssessment>> {
    const results = await this.assessTrialsWithLlm(
      contextSummary,
      batch,
      searchTerms,
      language,
      guidelineSeed,
      promptVersion,
    );
    return Object.fromEntries(results);
  }

  /**
   * Phase 3: Build final enriched records and replace trial matches in D1.
   * Returns the final match count.
   */
  async runFinalizePhase(
    input: MatchTrialsInput,
    trials: ClinicalTrial[],
    allAssessments: Record<string, TrialAssessment>,
    pendingAssessments: { index: number; trialKey: string }[],
    preAssessmentReasons: Record<number, string[]>,
    beforePersist?: () => Promise<void>,
  ): Promise<number> {
    const contextHash = input.contextHash ?? DEFAULT_CONTEXT_HASH;
    const assessmentsByIndex = new Map<number, TrialAssessment>();

    // Map deferred assessments for non-pending trials
    for (let index = 0; index < trials.length; index += 1) {
      const trial = trials[index];
      if (!trial) continue;
      const isPending = pendingAssessments.some((p) => p.index === index);
      if (!isPending) {
        assessmentsByIndex.set(
          index,
          this.createDeferredAssessment(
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
        this.createAssessmentFallback(input.language);
      if (!allAssessments[pending.trialKey]) {
        fallbackAssessments += 1;
      }
      assessmentsByIndex.set(pending.index, assessment);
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
        this.createAssessmentFallback(input.language);
      const enriched = this.enrichAssessmentWithSignals(
        assessment,
        trial,
        preAssessmentReasons[index] ?? [],
      );
      const rankingScore = this.computeRankingScore(
        enriched.decision,
        trial.fitScore,
        enriched.relevanceScore,
        trial.diseaseMatchFactor,
      );

      pendingRecords.push(
        this.createTrialMatchRecord({
          patientId: input.patientId,
          trial,
          assessment: enriched,
          rankingScore,
          contextHash,
          promptVersion: input.promptVersion ?? 1,
          schemaVersion: input.schemaVersion ?? 1,
          resultSetId: input.resultSetId,
        }),
      );
    }

    await beforePersist?.();
    await this.replaceTrialMatches(input.patientId, pendingRecords, input);

    this.logger.info("Stored final trial matches", {
      patientId: input.patientId,
      stored: pendingRecords.length,
    });

    return pendingRecords.length;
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
    const trial = await this.fetchTrialByNctId(input.nctId);
    if (!trial) {
      throw new Error(`Trial ${input.nctId} not found on ClinicalTrials.gov`);
    }

    // Extract search terms from patient context
    const searchTerms = await this.extractSearchTerms(
      input.contextSummary,
      input.language,
      input.guidelineSeed,
      input.promptVersion,
    );

    // Score the trial for fit
    const scored = this.scoreTrial(trial, searchTerms);
    const scoredTrial = {
      ...trial,
      fitScore: scored.fitScore,
      diseaseMatchFactor: scored.diseaseMatchFactor,
      matchSignals: scored.matchSignals,
      warningSignals: scored.warningSignals,
    };

    // Perform LLM assessment
    const assessment = await this.assessEligibility(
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
    const enriched = this.enrichAssessmentWithSignals(assessment, scoredTrial);

    // Compute ranking score
    const rankingScore = this.computeRankingScore(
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
      decision: enriched.decision,
      rationale: enriched.rationale,
      matchedCriteria: enriched.matched_criteria,
      missingInformation: enriched.missing_information,
      rankingScore,
      criteriaAssessments: enriched.criteria_assessments ?? [],
      scoreBreakdown: enriched.score_breakdown ?? [],
    };
  }

  private async fetchTrialByNctId(
    nctId: string,
  ): Promise<ClinicalTrial | null> {
    const url = new URL("https://clinicaltrials.gov/api/v2/studies");
    url.searchParams.set("format", "json");
    url.searchParams.set("query.id", nctId);
    url.searchParams.set(
      "fields",
      [
        "protocolSection.identificationModule",
        "protocolSection.statusModule",
        "protocolSection.designModule",
        "protocolSection.armsInterventionsModule",
        "protocolSection.sponsorCollaboratorsModule",
        "protocolSection.eligibilityModule",
        "protocolSection.contactsLocationsModule",
        "protocolSection.conditionsModule",
      ].join(","),
    );

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.requestTimeout);
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          "User-Agent": "Polaris-TrialMatcher/1.0 (+https://polaris.dpath.ai)",
          Accept: "application/json",
        },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        this.logger.warn("ClinicalTrials.gov fetch failed", {
          nctId,
          status: response.status,
        });
        return null;
      }

      const data = (await response.json()) as {
        studies?: Array<Record<string, unknown>>;
      };
      const study = data.studies?.[0];
      if (!study) {
        return null;
      }

      return this.mapStudyToTrial(study, "single-assessment");
    } catch (error) {
      this.logger.warn("Failed to fetch trial by NCT ID", {
        nctId,
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }

  private async extractSearchTerms(
    patientContext: string,
    language?: string,
    guidelineSeed?: string | null,
    promptVersion?: number,
  ): Promise<TrialSearchTerms> {
    let raw: string | null = null;
    const safeContext = this.truncateWithWarning(
      patientContext,
      MAX_CONTEXT_CHARS,
      "Patient context (extractSearchTerms)",
    );
    const prompt = buildSearchTermsPrompt({
      safeContext,
      guidelineSeed,
      language,
      promptVersion,
    });

    try {
      raw = await this.callModelWithFallback(
        prompt,
        {
          maxTokens: 65536,
          responseMimeType: "application/json",
        },
        {
          namespace: "trial-matcher:extract-terms",
          fingerprintParts: [
            patientContext,
            guidelineSeed ?? "",
            language ?? "en",
            `prompt-${promptVersion ?? 1}`,
            `schema-${(promptVersion ?? 1) >= 2 ? 2 : 1}`,
          ],
          ttlSeconds: 60 * 60 * 6, // 6h
        },
      );
      const parsedResult = trialSearchTermsResponseSchema.safeParse(
        parseGeminiJson(raw),
      );
      const parsed = parsedResult.success ? parsedResult.data : undefined;
      this.logger.info("Extracted trial search terms", {
        condition: parsed?.condition,
        biomarkerCount: parsed?.biomarkers?.length ?? 0,
      });

      return this.normalizeSearchTerms(parsed ?? {}, patientContext);
    } catch (error) {
      this.logger.error("Failed to extract search terms", {
        error: error instanceof Error ? error.message : "unknown-error",
      });
      return this.normalizeSearchTerms({}, patientContext);
    }
  }

  private async searchClinicalTrials(
    searchTerms: TrialSearchTerms,
    therapyFocus?: "targeted" | "immunotherapy" | "cell" | "any",
  ): Promise<ClinicalTrial[]> {
    const basePlans = this.buildSearchQueries(searchTerms, therapyFocus);
    const aggregate = new Map<string, ClinicalTrial>();
    const queue: (QueryPlan & { pageToken?: string; pageDepth: number })[] =
      basePlans.map((plan) => ({ ...plan, pageDepth: 0 }));

    while (queue.length > 0 && aggregate.size < MAX_EXTENDED_RESULTS) {
      const batch = queue.splice(0, CTGOV_BATCH_SIZE);
      if (batch.length === 0) {
        break;
      }

      const batchResults = await Promise.allSettled(
        batch.map(async (plan) => {
          try {
            if (this.globalRateLimiter) {
              await this.globalRateLimiter.acquire();
            }
            const { trials, nextPageToken } = await this.fetchTrialsForQuery(
              plan.url,
              searchTerms,
              {
                pageToken: plan.pageToken,
                originTag:
                  plan.pageDepth === 0
                    ? plan.originTag
                    : `${plan.originTag} (page ${plan.pageDepth + 1})`,
              },
            );
            return { plan, trials, nextPageToken };
          } catch (error) {
            throw { plan, error };
          }
        }),
      );

      for (const result of batchResults) {
        if (result.status === "fulfilled") {
          for (const trial of result.value.trials) {
            const current = aggregate.get(trial.nct_id);
            if (!current || (trial.fitScore ?? 0) > (current.fitScore ?? 0)) {
              aggregate.set(trial.nct_id, trial);
            }
          }
          const { plan, nextPageToken } = result.value;
          if (
            nextPageToken &&
            plan.pageDepth < MAX_PAGINATED_PAGES &&
            aggregate.size < MAX_EXTENDED_RESULTS
          ) {
            queue.push({
              url: plan.url,
              originTag: plan.originTag,
              pageToken: nextPageToken,
              pageDepth: plan.pageDepth + 1,
            });
          }
        } else {
          const reason = result.reason as {
            plan?: QueryPlan;
            error?: unknown;
          };
          const error =
            reason?.error instanceof Error
              ? reason.error.message
              : reason?.error
                ? String(reason.error)
                : result.reason instanceof Error
                  ? result.reason.message
                  : "unknown-error";
          this.logger.warn("Failed to fetch ClinicalTrials.gov query", {
            plan: reason?.plan,
            error,
          });
        }
      }
    }

    const deduped = this.dedupeTrials(Array.from(aggregate.values()));
    deduped.sort((a, b) => this.compareTrials(a, b));
    return deduped;
  }

  private async fetchTrialsForQuery(
    url: string,
    searchTerms: TrialSearchTerms,
    options?: { pageToken?: string; originTag?: string },
  ): Promise<{ trials: ClinicalTrial[]; nextPageToken?: string }> {
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < this.maxRetries; attempt += 1) {
      try {
        const urlObject = new URL(url);
        if (options?.pageToken) {
          urlObject.searchParams.set("pageToken", options.pageToken);
        } else {
          urlObject.searchParams.delete("pageToken");
        }

        const controller = new AbortController();
        const timeout = setTimeout(
          () => controller.abort(),
          this.requestTimeout,
        );
        const response = await fetch(urlObject.toString(), {
          signal: controller.signal,
          headers: {
            "User-Agent":
              "Polaris-TrialMatcher/1.0 (+https://polaris.dpath.ai)",
            Accept: "application/json",
          },
        });
        clearTimeout(timeout);

        if (!response.ok) {
          throw new Error(
            `ClinicalTrials.gov responded with ${response.status}`,
          );
        }

        const data = (await response.json()) as ClinicalTrialsApiResponse;
        const trials: ClinicalTrial[] = [];
        const filterCounts = new Map<string, number>();
        const conditionMatchers = this.buildConditionMatchers(searchTerms);
        const highSpecificityTerms =
          this.buildHighSpecificityTerms(searchTerms);
        for (const study of data.studies ?? []) {
          const trial = this.mapStudyToTrial(study, options?.originTag);
          if (!trial) continue;
          const inclusion = this.evaluateTrialInclusion(
            trial,
            conditionMatchers,
            highSpecificityTerms,
          );
          if (!inclusion.include) {
            this.incrementDeferredReasonCounts(filterCounts, inclusion.reasons);
            continue;
          }
          const scored = this.scoreTrial(trial, searchTerms, {
            conditionMatchers,
            highSpecificityTerms,
          });
          trials.push({
            ...trial,
            fitScore: scored.fitScore,
            diseaseMatchFactor: scored.diseaseMatchFactor,
            matchSignals: scored.matchSignals,
            warningSignals: scored.warningSignals,
          });
        }
        if (filterCounts.size > 0) {
          this.logger.debug("Filtered ClinicalTrials.gov results", {
            originTag: options?.originTag,
            filtered: Object.fromEntries(filterCounts),
            kept: trials.length,
          });
        }
        return { trials, nextPageToken: data.nextPageToken };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        await this.delay((attempt + 1) * 500);
      }
    }

    throw lastError ?? new Error("ClinicalTrials.gov fetch failed");
  }

  private scoreTrial(
    trial: ClinicalTrial,
    searchTerms: TrialSearchTerms,
    options?: {
      conditionMatchers?: string[];
      highSpecificityTerms?: string[];
    },
  ): {
    fitScore: number;
    matchSignals: string[];
    warningSignals: string[];
    diseaseMatchFactor: number;
  } {
    let score = 0;
    const matches = new Set<string>();
    const warnings = new Set<string>();

    const title = trial.title.toLowerCase();
    const criteria = trial.eligibility_criteria.toLowerCase();
    const combinedText = `${title}\n${criteria}`;

    const conditionMatchers =
      options?.conditionMatchers ?? this.buildConditionMatchers(searchTerms);
    const highSpecificityTerms =
      options?.highSpecificityTerms ??
      this.buildHighSpecificityTerms(searchTerms);
    const diseaseMatchFactor = this.computeDiseaseMatchFactor(
      trial,
      searchTerms,
      conditionMatchers,
      highSpecificityTerms,
    );

    const variantTokenPattern = /\b([A-Z][0-9]{1,4}[A-Z])\b/gu;
    const patientVariantTokens = new Set<string>();
    for (const term of [
      ...(searchTerms.biomarkers ?? []),
      ...(searchTerms.mutationKeywords ?? []),
    ]) {
      const normalizedTerm = term.toUpperCase().replace(/[^A-Z0-9]+/g, " ");
      for (const match of normalizedTerm.matchAll(variantTokenPattern)) {
        const token = match[1];
        if (token) {
          patientVariantTokens.add(token);
        }
      }
    }

    for (const theme of THERAPY_THEMES) {
      if (
        theme.terms.some((term) => combinedText.includes(term.toLowerCase()))
      ) {
        score += WEIGHTS.targetedTherapyContext;
        matches.add(`${theme.label} signals present`);
      }
    }

    if (this.trialMatchesCondition(trial, conditionMatchers)) {
      score += WEIGHTS.condition;
      matches.add(`Matches cancer type: ${searchTerms.condition}`);
    }

    if (searchTerms.cancerSubtype) {
      if (this.trialMatchesSubtype(trial, searchTerms.cancerSubtype)) {
        score += WEIGHTS.subtype;
        matches.add(`Matches cancer subtype: ${searchTerms.cancerSubtype}`);
      }
    }

    if (searchTerms.negativeKeywords) {
      for (const neg of searchTerms.negativeKeywords) {
        if (this.containsClinicalTerm(combinedText, neg)) {
          score -= 50;
          warnings.add(`Possible exclusion: ${neg}`);
        }
      }
    }

    for (const biomarker of searchTerms.biomarkers) {
      if (this.containsClinicalTerm(combinedText, biomarker)) {
        score += WEIGHTS.biomarker;
        matches.add(`Biomarker: ${biomarker}`);
      }
    }

    for (const mutation of searchTerms.mutationKeywords) {
      if (this.containsClinicalTerm(combinedText, mutation)) {
        score += WEIGHTS.mutation;
        matches.add(`Mutation: ${mutation}`);
      }
    }

    for (const variantToken of patientVariantTokens) {
      if (!variantToken) continue;
      if (this.containsClinicalTerm(combinedText, variantToken)) {
        score += WEIGHTS.exactVariantBonus;
        matches.add(`Variant: ${variantToken}`);
      }
    }

    if (searchTerms.staging) {
      const normalizedStage = searchTerms.staging.toLowerCase();
      if (combinedText.includes(normalizedStage)) {
        score += WEIGHTS.related;
        matches.add(`Stage mentions ${searchTerms.staging}`);
      }
    }

    for (const keyword of searchTerms.keywords) {
      if (title.includes(keyword.toLowerCase())) {
        score += WEIGHTS.related;
      }
    }

    const statusScore =
      STATUS_SCORE_MAP.get(trial.statusKey || "unknown") ??
      STATUS_SCORE_MAP.get("unknown");
    if (typeof statusScore === "number") {
      score += WEIGHTS.status + statusScore / 5;
      if (this.isRecruitingStatus(trial.statusKey)) {
        matches.add(`Status: ${trial.status}`);
      }
    }

    const hasLocationPreference = this.hasLocationPreference(
      searchTerms.location,
    );
    const locationMatchTier = this.resolveLocationMatchTier(
      searchTerms.location,
      trial.location,
    );

    if (locationMatchTier !== "none") {
      score += LOCATION_TIER_SCORE[locationMatchTier];
      matches.add(
        locationMatchTier === "city"
          ? `Location closely matches ${searchTerms.location}`
          : locationMatchTier === "region"
            ? `Location matches ${searchTerms.location}`
            : `Country matches ${searchTerms.location}`,
      );
    } else if (hasLocationPreference) {
      warnings.add(`Location preference: ${searchTerms.location}`);
    }

    const patientSex = searchTerms.demographics.sex;
    if (
      patientSex &&
      trial.sex &&
      trial.sex !== "all" &&
      trial.sex !== patientSex
    ) {
      warnings.add(`Requires ${trial.sex} participants`);
    }

    const patientMinAge = searchTerms.demographics.minAge;
    const patientMaxAge = searchTerms.demographics.maxAge;
    if (
      typeof patientMinAge === "number" &&
      typeof trial.maxAge === "number" &&
      patientMinAge > trial.maxAge
    ) {
      warnings.add(`Exceeds trial maximum age ${trial.maxAge}`);
    }
    if (
      typeof patientMaxAge === "number" &&
      typeof trial.minAge === "number" &&
      patientMaxAge < trial.minAge
    ) {
      warnings.add(`Below trial minimum age ${trial.minAge}`);
    }

    if (trial.originTag) {
      matches.add(`Search origin: ${trial.originTag}`);
    }

    if (score < MIN_POSITIVE_FIT_SCORE) {
      warnings.add("Limited signal overlap with patient summary");
    }

    return {
      fitScore: Math.max(score, 0),
      matchSignals: Array.from(matches),
      warningSignals: Array.from(warnings),
      diseaseMatchFactor,
    };
  }

  private evaluatePreAssessment(
    trial: ClinicalTrial,
    searchTerms: TrialSearchTerms,
    strictLocation: boolean,
  ): PreAssessmentOutcome {
    const reasons: string[] = [];

    if (!this.isRecruitingStatus(trial.statusKey)) {
      reasons.push(
        `Status ${trial.status || "Unknown"} is not accepting new patients`,
      );
    }

    const patientSex = searchTerms.demographics.sex;
    if (
      patientSex &&
      trial.sex &&
      trial.sex !== "all" &&
      trial.sex !== patientSex
    ) {
      reasons.push(`Requires ${trial.sex} participants`);
    }

    const patientMinAge = searchTerms.demographics.minAge;
    const patientMaxAge = searchTerms.demographics.maxAge;

    if (
      typeof patientMinAge === "number" &&
      typeof trial.maxAge === "number" &&
      patientMinAge > trial.maxAge
    ) {
      reasons.push(`Trial maximum age ${trial.maxAge}`);
    }

    if (
      typeof patientMaxAge === "number" &&
      typeof trial.minAge === "number" &&
      patientMaxAge < trial.minAge
    ) {
      reasons.push(`Trial minimum age ${trial.minAge}`);
    }

    const preferredLocation = searchTerms.location?.trim();
    const hasLocationPreference = this.hasLocationPreference(preferredLocation);
    const locationMatchTier = this.resolveLocationMatchTier(
      preferredLocation,
      trial.location,
    );

    if (
      strictLocation &&
      hasLocationPreference &&
      locationMatchTier === "none"
    ) {
      reasons.push(`Location preference: ${preferredLocation}`);
    } else if (strictLocation && !hasLocationPreference) {
      // No-op by design: strict location only applies when users set a
      // specific location preference.
    }

    return {
      allowAssessment: reasons.length === 0,
      reasons,
    };
  }

  private createDeferredAssessment(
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
      decision: "More Information Needed",
      rationale:
        reasons.length > 0
          ? formatTranslation(copy.manualReviewRequiredTemplate, {
              reasons: reasons.join("; "),
            })
          : copy.manualReviewRequired,
      matched_criteria: trial.matchSignals ?? [],
      missing_information: Array.from(missing),
    };
  }

  private createAssessmentFallback(language?: string): TrialAssessment {
    const copy = getMergedDictionary(
      resolveLanguagePreference(language ?? "en", "stored").effectiveLanguage,
    ).common.aiFallbacks;
    return {
      decision: "More Information Needed",
      rationale: copy.eligibilityUnavailable,
      matched_criteria: [],
      missing_information: [copy.manualReviewRequired],
    };
  }

  private incrementDeferredReasonCounts(
    counts: Map<string, number>,
    reasons: string[],
  ): void {
    for (const reason of reasons) {
      const key = reason || "unspecified";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  private normalizeCtgovKey(value: string | null | undefined): string | null {
    if (!value || typeof value !== "string") {
      return null;
    }
    const normalized = value
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "_");
    return normalized.length > 0 ? normalized : null;
  }

  private isBroadConditionTerm(value: string): boolean {
    const normalized = value
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    if (!normalized) {
      return true;
    }
    if (BROAD_CONDITION_TERMS.has(normalized)) {
      return true;
    }
    return (
      normalized.includes("solid tumor") ||
      normalized.includes("solid tumour") ||
      normalized === "cancer" ||
      normalized === "tumor" ||
      normalized === "tumour" ||
      normalized === "carcinoma" ||
      normalized === "neoplasm" ||
      normalized === "malignancy"
    );
  }

  private buildConditionMatchers(searchTerms: TrialSearchTerms): string[] {
    const matchers = new Set<string>();
    const candidates = [
      searchTerms.condition,
      ...(searchTerms.conditionKeywords ?? []),
      searchTerms.cancerSubtype,
    ].filter((term): term is string => typeof term === "string");

    for (const candidate of candidates) {
      const normalized = candidate.trim().toLowerCase();
      if (!normalized) continue;
      matchers.add(normalized);
    }

    const conditionLower = searchTerms.condition.toLowerCase();
    const looksLikeCholangio =
      conditionLower.includes("cholangiocarcinoma") ||
      conditionLower.includes("bile duct") ||
      conditionLower.includes("biliary");

    if (looksLikeCholangio) {
      for (const synonym of [
        "cholangiocarcinoma",
        "bile duct cancer",
        "biliary tract cancer",
        "biliary tract carcinoma",
        "bile duct carcinoma",
        "intrahepatic cholangiocarcinoma",
        "extrahepatic cholangiocarcinoma",
      ]) {
        matchers.add(synonym);
      }
    }

    return Array.from(matchers).filter(
      (matcher) => !this.isBroadConditionTerm(matcher),
    );
  }

  private trialMatchesCondition(
    trial: ClinicalTrial,
    matchers: string[],
  ): boolean {
    if (matchers.length === 0) {
      return false;
    }

    const conditionsText = (trial.conditions ?? []).join(" | ").toLowerCase();
    const titleText = trial.title.toLowerCase();
    const criteriaText = trial.eligibility_criteria.toLowerCase();
    const combined = `${titleText}\n${conditionsText}\n${criteriaText}`;

    for (const matcher of matchers) {
      if (matcher && combined.includes(matcher)) {
        return true;
      }
    }

    return false;
  }

  private trialMatchesSubtype(trial: ClinicalTrial, subtype: string): boolean {
    const normalizedSubtype = subtype.trim().toLowerCase();
    if (!normalizedSubtype) {
      return false;
    }

    const conditionsText = (trial.conditions ?? []).join(" | ").toLowerCase();
    const combined =
      `${trial.title}\n${conditionsText}\n${trial.eligibility_criteria}`.toLowerCase();
    return combined.includes(normalizedSubtype);
  }

  private computeDiseaseMatchFactor(
    trial: ClinicalTrial,
    searchTerms: TrialSearchTerms,
    conditionMatchers: string[],
    highSpecificityTerms: string[],
  ): number {
    const matchersAvailable = conditionMatchers.length > 0;
    const matchesCondition = matchersAvailable
      ? this.trialMatchesCondition(trial, conditionMatchers)
      : false;

    const subtype = searchTerms.cancerSubtype?.trim();
    const matchesSubtype = subtype
      ? this.trialMatchesSubtype(trial, subtype)
      : false;
    const isBasket = this.isBasketTrial(trial);
    const hasBiomarkerOverlap = this.hasBiomarkerOverlap(
      trial,
      highSpecificityTerms,
    );

    if (matchesCondition) {
      if (subtype) {
        return matchesSubtype ? 1 : SUBTYPE_MISSING_MATCH_FACTOR;
      }
      return 1;
    }

    if (!matchersAvailable) {
      return 1;
    }

    if (isBasket) {
      if (hasBiomarkerOverlap) {
        return BASKET_TRIAL_DISEASE_MATCH_FACTOR;
      }
      // Allow broad basket trials to surface even with weak/no biomarker
      // overlap, but downweight them to avoid outranking disease-specific fits.
      return BASKET_TRIAL_DISEASE_MATCH_FACTOR * 0.5;
    }

    return 0;
  }

  private isBasketTrial(trial: ClinicalTrial): boolean {
    const conditionsText = (trial.conditions ?? []).join(" | ").toLowerCase();
    const combined =
      `${trial.title}\n${conditionsText}\n${trial.eligibility_criteria}`.toLowerCase();
    return BASKET_TRIAL_TERMS.some((term) => combined.includes(term));
  }

  private buildHighSpecificityTerms(searchTerms: TrialSearchTerms): string[] {
    return Array.from(
      new Set(
        [...searchTerms.biomarkers, ...searchTerms.mutationKeywords]
          .map((term) => term.trim())
          .filter(Boolean),
      ),
    );
  }

  private normalizeTextForOverlap(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, " ");
  }

  private computeBiomarkerOverlapCount(
    trial: ClinicalTrial,
    highSpecificityTerms: string[],
  ): number {
    if (highSpecificityTerms.length === 0) {
      return 0;
    }

    const combined = this.normalizeTextForOverlap(
      `${trial.title}\n${trial.eligibility_criteria}`,
    );

    let overlap = 0;

    for (const term of highSpecificityTerms) {
      const normalizedTerm = this.normalizeTextForOverlap(term).trim();
      if (normalizedTerm.length < 3) {
        continue;
      }
      if (this.containsClinicalTerm(combined, normalizedTerm)) {
        overlap += 1;
      }
    }

    return overlap;
  }

  private hasBiomarkerOverlap(
    trial: ClinicalTrial,
    highSpecificityTerms: string[],
  ): boolean {
    return this.computeBiomarkerOverlapCount(trial, highSpecificityTerms) > 0;
  }

  private evaluateTrialInclusion(
    trial: ClinicalTrial,
    conditionMatchers: string[],
    _highSpecificityTerms: string[],
  ): TrialInclusionOutcome {
    const reasons: string[] = [];

    const studyTypeKey = this.normalizeCtgovKey(trial.studyType);
    if (studyTypeKey && studyTypeKey !== INTERVENTIONAL_STUDY_TYPE) {
      reasons.push(`Study type ${studyTypeKey}`);
    }

    const primaryPurposeKey = this.normalizeCtgovKey(trial.primaryPurpose);
    if (primaryPurposeKey && primaryPurposeKey !== TREATMENT_PRIMARY_PURPOSE) {
      reasons.push(`Primary purpose ${primaryPurposeKey}`);
    }

    const matchersAvailable = conditionMatchers.length > 0;
    const matchesCondition = matchersAvailable
      ? this.trialMatchesCondition(trial, conditionMatchers)
      : false;
    const isBasket = this.isBasketTrial(trial);

    if (!matchesCondition && !isBasket) {
      if (matchersAvailable) {
        reasons.push("Condition mismatch");
      }
    }

    return {
      include: reasons.length === 0,
      reasons,
    };
  }

  async assessCandidateEligibilityTasks(input: {
    tasks: EligibilityAssessmentTask[];
    modelVersion: string;
    promptVersion: string;
    apiKey?: string;
  }): ReturnType<EligibilityAssessmentExecutor> {
    const prompt = buildCandidateEligibilityAssessmentPrompt({
      tasks: input.tasks,
      promptVersion: input.promptVersion,
    });
    const raw = input.apiKey
      ? await this.callCandidateEligibilityRest(
          prompt,
          input.apiKey,
          input.modelVersion,
        )
      : await this.callModelWithFallback(
          prompt,
          {
            maxTokens: 8192,
            responseMimeType: "application/json",
            timeoutMs: 45_000,
            thinkingLevel: ThinkingLevel.LOW,
          },
          {
            namespace: "trial-matcher:candidate-eligibility",
            fingerprintParts: [
              JSON.stringify(input.tasks),
              input.modelVersion,
              input.promptVersion,
            ],
            ttlSeconds: 60 * 60 * 12,
          },
        );
    const parsedResult = candidateEligibilityResponseSchema.safeParse(
      parseGeminiJson(raw),
    );
    const parsed = parsedResult.success ? parsedResult.data : undefined;
    const candidates = Array.isArray(parsed?.candidates)
      ? parsed.candidates
      : [];
    return Object.fromEntries(
      input.tasks.map((task) => {
        const matches = candidates.filter(
          (candidate) => candidate.candidateId === task.candidateId,
        );
        const rawOutputs = matches[0]?.outputs;
        if (matches.length !== 1 || !Array.isArray(rawOutputs)) {
          return [
            task.candidateId,
            {
              outputs: null,
              failureCode: "eligibility-assessment-malformed-output",
            },
          ];
        }
        const outputs = rawOutputs.filter(
          (output): output is ModelFindingOutput => {
            if (!output || typeof output !== "object") return false;
            const value = output as Record<string, unknown>;
            return (
              typeof value.criterionId === "string" &&
              (value.state === "met" ||
                value.state === "not_met" ||
                value.state === "unknown") &&
              Array.isArray(value.patientEvidenceRefs) &&
              value.patientEvidenceRefs.every(
                (reference) => typeof reference === "string",
              ) &&
              typeof value.registryEvidenceRef === "string" &&
              typeof value.rationale === "string"
            );
          },
        );
        return [
          task.candidateId,
          outputs.length === rawOutputs.length
            ? { outputs }
            : {
                outputs: null,
                failureCode: "eligibility-assessment-malformed-output",
              },
        ];
      }),
    );
  }

  private async callCandidateEligibilityRest(
    prompt: string,
    apiKey: string,
    modelVersion: string,
  ): Promise<string> {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelVersion)}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: 8192,
            responseMimeType: "application/json",
            thinkingConfig: { thinkingLevel: "LOW" },
          },
        }),
      },
    );
    if (!response.ok) {
      throw new Error(
        `Candidate eligibility model returned HTTP ${response.status}`,
      );
    }
    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: unknown }> };
      }>;
    };
    const text = payload.candidates?.[0]?.content?.parts
      ?.flatMap((part) => (typeof part.text === "string" ? [part.text] : []))
      .join("");
    if (!text?.trim()) {
      throw new Error("Candidate eligibility model response was empty");
    }
    return text;
  }

  private async assessEligibility(
    patientContext: string,
    trialTitle: string,
    nctId: string,
    eligibilityCriteria: string,
    searchSignals: TrialSearchTerms,
    language?: string,
    guidelineSeed?: string | null,
    promptVersion?: number,
  ): Promise<TrialAssessment> {
    let raw: string | null = null;
    const safeContext = this.truncateWithWarning(
      patientContext,
      MAX_CONTEXT_CHARS,
      "Patient context (assessEligibility)",
    );
    const safeCriteria = this.truncateWithWarning(
      eligibilityCriteria,
      MAX_CRITERIA_CHARS,
      "Eligibility criteria",
    );

    const prompt = buildEligibilityPrompt({
      safeContext,
      safeCriteria,
      trialTitle,
      nctId,
      searchSignals,
      guidelineSeed,
      language,
      promptVersion,
    });

    try {
      raw = await this.callModelWithFallback(
        prompt,
        {
          maxTokens: 65536,
          responseMimeType: "application/json",
        },
        {
          namespace: "trial-matcher:eligibility",
          fingerprintParts: [
            patientContext,
            eligibilityCriteria,
            trialTitle,
            nctId,
            JSON.stringify(searchSignals),
            guidelineSeed ?? "",
            language ?? "en",
            `prompt-${promptVersion ?? 1}`,
            `schema-${(promptVersion ?? 1) >= 2 ? 2 : 1}`,
            TRIAL_CRITERION_REFERENCE_CONTRACT,
          ],
          ttlSeconds: 60 * 60 * 12, // 12h
        },
      );
      const parsedResult = assessmentResponseSchema.safeParse(
        parseGeminiJson(raw),
      );
      const parsed = parsedResult.success ? parsedResult.data : undefined;

      if (parsed) {
        const decision = this.normalizeDecision(
          typeof parsed.decision === "string" ? parsed.decision : undefined,
        );
        const rationale =
          typeof parsed.rationale === "string" && parsed.rationale.trim()
            ? parsed.rationale.trim()
            : getMergedDictionary(
                resolveLanguagePreference(language ?? "en", "stored")
                  .effectiveLanguage,
              ).common.aiFallbacks.rationaleUnavailable;

        const matchedCriteria = this.toStringArray(
          parsed.matched_criteria ?? parsed.matchedCriteria,
        );

        const missing = this.toStringArray(
          parsed.missing_information ?? parsed.missingInformation,
        );

        const relevanceScore =
          typeof parsed.relevance_score === "number"
            ? parsed.relevance_score
            : typeof parsed.relevanceScore === "number"
              ? parsed.relevanceScore
              : undefined;

        const strictEvidence = (promptVersion ?? 1) >= 2;
        return {
          decision,
          rationale,
          matched_criteria: matchedCriteria,
          missing_information: missing,
          relevanceScore,
          criteria_assessments: this.normalizeCriteriaAssessments(
            parsed.criteria_assessments,
            strictEvidence,
            new Set(["patient:1"]),
            safeCriteria,
            language,
          ),
          score_breakdown: this.normalizeScoreBreakdown(
            parsed.score_breakdown,
            strictEvidence,
            new Set(["patient:1", "trial:1"]),
          ),
        };
      }

      this.logger.warn("Eligibility assessment returned no parseable JSON", {
        trial: nctId,
        rawLength: raw?.length ?? 0,
      });
    } catch (error) {
      this.logger.warn("Eligibility assessment failed", {
        trial: nctId,
        error: error instanceof Error ? error.message : String(error),
      });
      if ((promptVersion ?? 1) >= 2) {
        throw error;
      }
    }

    return {
      decision: "More Information Needed",
      rationale: getMergedDictionary(
        resolveLanguagePreference(language ?? "en", "stored").effectiveLanguage,
      ).common.aiFallbacks.eligibilityUnavailable,
      matched_criteria: [],
      missing_information: [
        getMergedDictionary(
          resolveLanguagePreference(language ?? "en", "stored")
            .effectiveLanguage,
        ).common.aiFallbacks.manualReviewRequired,
      ],
    };
  }

  private async assessTrialsWithLlm(
    patientContext: string,
    trials: TrialAssessmentRequest[],
    searchSignals: TrialSearchTerms,
    language?: string,
    guidelineSeed?: string | null,
    promptVersion?: number,
  ): Promise<Map<string, TrialAssessment>> {
    const results = new Map<string, TrialAssessment>();
    if (trials.length === 0) {
      return results;
    }

    const enhanced = (promptVersion ?? 1) >= 2;
    const safeContext = this.truncateWithWarning(
      patientContext,
      enhanced ? MAX_ENHANCED_EVIDENCE_SOURCE_CHARS : MAX_CONTEXT_CHARS,
      "Patient context for batch assessments",
    );
    const searchSignalText = formatSearchSignals(searchSignals);
    const languageInstruction = buildBatchLanguageInstruction(language);

    const batches = this.buildAssessmentBatches(
      trials,
      {
        safeContext,
        searchSignalText,
      },
      promptVersion,
    );
    if (batches.length === 0) {
      return results;
    }

    let cursor = 0;
    const worker = async () => {
      while (cursor < batches.length) {
        const batchIndex = cursor;
        cursor += 1;
        const batch = batches[batchIndex];
        if (!batch) continue;
        let batchResults = await this.runAssessmentBatch(
          batch,
          safeContext,
          searchSignalText,
          languageInstruction,
          searchSignals,
          language,
          guidelineSeed,
          promptVersion,
        );
        const expectedLanguage = resolveLanguagePreference(
          language ?? "en",
          "stored",
        ).effectiveLanguage;
        const rationaleText = [...batchResults.values()]
          .map(({ rationale }) => rationale)
          .join("\n\n");
        const guardrail = shouldApplyLanguageGuardrail(
          rationaleText,
          expectedLanguage,
        );
        if (guardrail.apply) {
          batchResults = await this.runAssessmentBatch(
            batch,
            safeContext,
            searchSignalText,
            `${languageInstruction}\nBefore returning JSON, verify every rationale is in the requested language.`,
            searchSignals,
            language,
            guidelineSeed,
            promptVersion,
          );
          assertGeneratedLanguage(
            [...batchResults.values()]
              .map(({ rationale }) => rationale)
              .join("\n\n"),
            expectedLanguage,
            "trial-candidate-rationales",
          );
        }
        for (const [trialKey, assessment] of batchResults) {
          results.set(trialKey, assessment);
        }
      }
    };

    const concurrency = Math.min(ASSESSMENT_BATCH_CONCURRENCY, batches.length);
    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    return results;
  }

  private buildAssessmentBatches(
    trials: TrialAssessmentRequest[],
    context: { safeContext: string; searchSignalText: string },
    promptVersion?: number,
  ): PreparedTrialAssessment[][] {
    const batches: PreparedTrialAssessment[][] = [];
    const enhanced = (promptVersion ?? 1) >= 2;
    const criteriaLimit = enhanced
      ? MAX_ENHANCED_EVIDENCE_SOURCE_CHARS
      : MAX_CRITERIA_CHARS;
    let offset = 0;

    while (offset < trials.length) {
      const batch: PreparedTrialAssessment[] = [];
      let accumulatedChars =
        context.safeContext.length + context.searchSignalText.length;

      while (offset < trials.length && batch.length < ASSESSMENT_BATCH_SIZE) {
        const trial = trials[offset];
        if (!trial) {
          offset += 1;
          continue;
        }
        const preparedTrial = this.prepareTrialAssessment(
          trial,
          context.safeContext,
          criteriaLimit,
          enhanced,
        );
        const estimatedChars = (trial.eligibilityCriteria?.length ?? 0) + 500;
        if (
          batch.length > 0 &&
          (enhanced
            ? !assessmentBatchFitsEvidencePacket({
                safeContext: context.safeContext,
                trials: [...batch, preparedTrial],
              })
            : accumulatedChars + estimatedChars > TARGET_BATCH_CONTEXT_CHARS)
        ) {
          break;
        }
        batch.push(preparedTrial);
        accumulatedChars += estimatedChars;
        offset += 1;
      }

      if (batch.length === 0) {
        const fallbackTrial = trials[offset];
        if (fallbackTrial) {
          batch.push(
            this.prepareTrialAssessment(
              fallbackTrial,
              context.safeContext,
              criteriaLimit,
              enhanced,
            ),
          );
        }
        offset += 1;
      }

      if (batch.length > 0) {
        batches.push(batch);
      }
    }

    return batches;
  }

  private async runAssessmentBatch(
    batch: PreparedTrialAssessment[],
    safeContext: string,
    searchSignalText: string,
    languageInstruction: string,
    searchSignals: TrialSearchTerms,
    language?: string,
    guidelineSeed?: string | null,
    promptVersion?: number,
  ): Promise<Map<string, TrialAssessment>> {
    const results = new Map<string, TrialAssessment>();
    const skippedReasons: { notObject: number; missingTrialKey: number } = {
      notObject: 0,
      missingTrialKey: 0,
    };
    const { prompt, trialsSection } = buildAssessmentBatchPrompt({
      languageInstruction,
      safeContext,
      searchSignalText,
      trials: batch,
      guidelineSeed,
      promptVersion,
      language,
    });

    try {
      const raw = await this.callModelWithFallback(
        prompt,
        {
          ...assessmentRecovery.assessmentRequestConfig,
          validateResponse: (raw) =>
            parseAssessmentBatchResponse(raw, batch, (promptVersion ?? 1) >= 2),
        },
        {
          namespace: "trial-matcher:eligibility-batch",
          fingerprintParts: [
            safeContext,
            trialsSection,
            JSON.stringify(searchSignals),
            guidelineSeed ?? "",
            language ?? "en",
            `prompt-${promptVersion ?? 1}`,
            `schema-${(promptVersion ?? 1) >= 2 ? 2 : 1}`,
            TRIAL_CRITERION_REFERENCE_CONTRACT,
          ],
          ttlSeconds: 60 * 60 * 6, // 6h
        },
      );
      const entries = parseAssessmentBatchResponse(
        raw,
        batch,
        (promptVersion ?? 1) >= 2,
      );
      const expectedTrials = new Map(
        batch.map((trial) => [trial.trialKey, trial.nctId.toUpperCase()]),
      );
      for (const entry of entries) {
        if (!entry || typeof entry !== "object") {
          skippedReasons.notObject += 1;
          continue;
        }
        const trialKeyValue =
          typeof entry.trialKey === "string" && entry.trialKey.trim()
            ? entry.trialKey.trim()
            : typeof entry.key === "string" && entry.key.trim()
              ? entry.key.trim()
              : undefined;
        if (!trialKeyValue) {
          skippedReasons.missingTrialKey += 1;
          continue;
        }
        const expectedNctId = expectedTrials.get(trialKeyValue);
        const returnedNctId =
          typeof entry.nctId === "string" ? entry.nctId.toUpperCase() : null;
        if (
          !expectedNctId ||
          (returnedNctId !== null && returnedNctId !== expectedNctId)
        ) {
          skippedReasons.missingTrialKey += 1;
          continue;
        }

        const trialIndex = batch.findIndex(
          (trial) => trial.trialKey === trialKeyValue,
        );
        const strictEvidence = (promptVersion ?? 1) >= 2;
        const mapped: TrialAssessment = {
          decision: this.normalizeDecision(
            typeof entry.decision === "string" && entry.decision
              ? entry.decision
              : "More Information Needed",
          ),
          rationale:
            typeof entry.rationale === "string" && entry.rationale
              ? entry.rationale
              : getMergedDictionary(
                  resolveLanguagePreference(language ?? "en", "stored")
                    .effectiveLanguage,
                ).common.aiFallbacks.rationaleUnavailable,
          matched_criteria: Array.isArray(entry.matchedCriteria)
            ? entry.matchedCriteria
                .map((value) => (typeof value === "string" ? value : ""))
                .filter(Boolean)
            : Array.isArray(entry.matched_criteria)
              ? entry.matched_criteria
                  .map((value) => (typeof value === "string" ? value : ""))
                  .filter(Boolean)
              : [],
          missing_information: Array.isArray(entry.missingInformation)
            ? entry.missingInformation
                .map((value) => (typeof value === "string" ? value : ""))
                .filter(Boolean)
            : Array.isArray(entry.missing_information)
              ? entry.missing_information
                  .map((value) => (typeof value === "string" ? value : ""))
                  .filter(Boolean)
              : [],
          relevanceScore:
            typeof entry.relevance_score === "number"
              ? entry.relevance_score
              : typeof entry.relevanceScore === "number"
                ? entry.relevanceScore
                : undefined,
          criteria_assessments: this.normalizeCriteriaAssessments(
            entry.criteria_assessments,
            strictEvidence,
            new Set(["patient:1"]),
            batch[trialIndex]?.safeCriteria ?? "",
            language,
          ),
          score_breakdown: this.normalizeScoreBreakdown(
            entry.score_breakdown,
            strictEvidence,
            new Set(["patient:1", `trial:${trialIndex + 1}`]),
          ),
        };
        results.set(trialKeyValue, mapped);
      }
    } catch (error) {
      assessmentRecovery.logAssessmentFailure(this.logger, error, batch.length);
      if ((promptVersion ?? 1) >= 2) {
        return assessmentRecovery.recoverTimedOutAssessment(
          error,
          batch,
          (subset) =>
            this.runAssessmentBatch(
              subset,
              safeContext,
              searchSignalText,
              languageInstruction,
              searchSignals,
              language,
              guidelineSeed,
              promptVersion,
            ),
        );
      }
    }

    const missingEntries = batch.length - results.size;
    if (missingEntries > 0) {
      const filteredSkipped = Object.fromEntries(
        Object.entries(skippedReasons).filter(([, count]) => count > 0),
      );
      this.logger.warn(
        "Assessment batch returned fewer results than requested",
        {
          requested: batch.length,
          received: results.size,
          missingEntries,
          skipped: filteredSkipped,
        },
      );
    }

    return results;
  }

  private enrichAssessmentWithSignals(
    assessment: TrialAssessment,
    _trial: ClinicalTrial,
    additionalWarnings: string[] = [],
  ): TrialAssessment {
    const matches = new Set(assessment.matched_criteria ?? []);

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

  private computeRankingScore(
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

  private createTrialMatchRecord({
    patientId,
    trial,
    assessment,
    rankingScore,
    contextHash,
    promptVersion,
    schemaVersion,
    resultSetId,
  }: {
    patientId: string;
    trial: ClinicalTrial;
    assessment: TrialAssessment;
    rankingScore: number;
    contextHash: string;
    promptVersion: number;
    schemaVersion: number;
    resultSetId?: string;
  }): InsertClinicalTrialMatch {
    return createTrialMatchRecordValue({
      patientId,
      trial,
      assessment,
      rankingScore,
      contextHash,
      promptVersion,
      schemaVersion,
      resultSetId,
    });
  }

  private async replaceTrialMatches(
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

  private normalizeSearchTerms(
    parsed: Partial<TrialSearchTerms>,
    patientContext: string,
  ): TrialSearchTerms {
    const condition =
      this.cleanCondition(parsed.condition ?? "") ||
      this.deriveConditionFromContext(patientContext) ||
      "Cancer";

    const biomarkers = this.normalizeKeywords(parsed.biomarkers);
    const keywords = this.normalizeKeywords(parsed.keywords).filter(
      (keyword) => !this.isBroadConditionTerm(keyword),
    );
    const mutationKeywords = this.normalizeKeywords(parsed.mutationKeywords);
    const negativeKeywords = this.normalizeKeywords(parsed.negativeKeywords);
    const cancerSubtype =
      typeof parsed.cancerSubtype === "string"
        ? parsed.cancerSubtype.trim()
        : undefined;

    const demographics = {
      sex:
        parsed.demographics?.sex === "male" ||
        parsed.demographics?.sex === "female" ||
        parsed.demographics?.sex === "other"
          ? parsed.demographics.sex
          : undefined,
      minAge: this.normalizeAge(parsed.demographics?.minAge),
      maxAge: this.normalizeAge(parsed.demographics?.maxAge),
    };

    const location =
      parsed.location?.trim() ||
      this.deriveLocationFromContext(patientContext) ||
      DEFAULT_LOCATION_FALLBACK;

    const rawConditionKeywords =
      parsed.conditionKeywords && parsed.conditionKeywords.length > 0
        ? this.normalizeKeywords(parsed.conditionKeywords)
        : [];
    const conditionKeywordSet = new Set<string>();
    conditionKeywordSet.add(condition);
    for (const keyword of rawConditionKeywords) {
      if (!keyword) continue;
      if (this.isBroadConditionTerm(keyword)) continue;
      if (keyword.toLowerCase() === condition.toLowerCase()) continue;
      conditionKeywordSet.add(keyword);
    }

    const conditionLower = condition.toLowerCase();
    const looksLikeCholangio =
      conditionLower.includes("cholangiocarcinoma") ||
      conditionLower.includes("bile duct") ||
      conditionLower.includes("biliary");
    if (looksLikeCholangio) {
      for (const synonym of [
        "bile duct cancer",
        "biliary tract cancer",
        "intrahepatic cholangiocarcinoma",
        "extrahepatic cholangiocarcinoma",
      ]) {
        conditionKeywordSet.add(this.cleanCondition(synonym));
      }
    }

    return {
      condition,
      biomarkers,
      location,
      conditionKeywords: Array.from(conditionKeywordSet),
      keywords: keywords.length > 0 ? keywords : [condition],
      mutationKeywords,
      cancerSubtype,
      negativeKeywords,
      staging: parsed.staging ?? undefined,
      treatmentStatus: parsed.treatmentStatus ?? undefined,
      demographics,
    };
  }

  private cleanCondition(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
      return "";
    }
    return trimmed
      .toLowerCase()
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  private normalizeAge(value: unknown): number | undefined {
    if (typeof value !== "number") return undefined;
    if (!Number.isFinite(value) || value < 0 || value > 130) return undefined;
    return Math.round(value);
  }

  private normalizeKeywords(value: unknown): string[] {
    if (!value) return [];
    const list = Array.isArray(value)
      ? value
      : typeof value === "string"
        ? value.split(/[,;]/)
        : [];
    return Array.from(
      new Set(
        list
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      ),
    );
  }

  private applySearchOverrides(
    base: TrialSearchTerms,
    overrides?: MatchTrialsInput["searchOverrides"],
  ): TrialSearchTerms {
    if (!overrides) return base;
    const condition =
      typeof overrides.condition === "string" && overrides.condition.trim()
        ? this.cleanCondition(overrides.condition)
        : base.condition;

    const biomarkers =
      overrides.biomarkers && overrides.biomarkers.length > 0
        ? this.normalizeKeywords(overrides.biomarkers)
        : base.biomarkers;

    const mutationKeywords =
      overrides.mutationKeywords && overrides.mutationKeywords.length > 0
        ? this.normalizeKeywords(overrides.mutationKeywords)
        : base.mutationKeywords;

    const keywords =
      overrides.keywords && overrides.keywords.length > 0
        ? this.normalizeKeywords(overrides.keywords)
        : base.keywords;

    const negativeKeywords =
      overrides.negativeKeywords && overrides.negativeKeywords.length > 0
        ? this.normalizeKeywords(overrides.negativeKeywords)
        : base.negativeKeywords;

    const cancerSubtype =
      typeof overrides.cancerSubtype === "string" &&
      overrides.cancerSubtype.trim()
        ? overrides.cancerSubtype.trim()
        : base.cancerSubtype;

    const treatmentStatus =
      typeof overrides.treatmentStatus === "string" &&
      overrides.treatmentStatus.trim()
        ? overrides.treatmentStatus.trim()
        : base.treatmentStatus;

    const location =
      typeof overrides.location === "string" && overrides.location.trim()
        ? overrides.location.trim()
        : base.location;

    const conditionKeywords = base.conditionKeywords.includes(condition)
      ? base.conditionKeywords
      : [condition, ...base.conditionKeywords];

    return {
      ...base,
      condition,
      conditionKeywords: Array.from(new Set(conditionKeywords)),
      biomarkers,
      mutationKeywords,
      keywords,
      negativeKeywords,
      cancerSubtype,
      treatmentStatus,
      location,
    };
  }

  private hasLocationPreference(location: string | null | undefined): boolean {
    if (typeof location !== "string") {
      return false;
    }
    const normalized = this.normalizeLocationText(location);
    if (!normalized) {
      return false;
    }
    return !NO_LOCATION_PREFERENCE_TOKENS.has(normalized);
  }

  private resolveLocationMatchTier(
    preferredLocation: string | null | undefined,
    trialLocation: string | null | undefined,
  ): LocationMatchTier {
    const preferred = this.parseLocation(preferredLocation ?? "", "preferred");
    if (!preferred.hasPreference) {
      return "none";
    }

    let bestTier: LocationMatchTier = "none";
    for (const candidate of this.splitTrialLocationCandidates(
      trialLocation ?? "",
    )) {
      const trial = this.parseLocation(candidate, "trial");
      const tier = this.resolveParsedLocationMatchTier(preferred, trial);
      if (tier === "city") {
        return "city";
      }
      if (tier === "region") {
        bestTier = "region";
      } else if (tier === "country" && bestTier === "none") {
        bestTier = "country";
      }
    }

    return bestTier;
  }

  private resolveParsedLocationMatchTier(
    preferred: ParsedLocation,
    trial: ParsedLocation,
  ): LocationMatchTier {
    if (!trial.normalized || trial.normalized === "not specified") {
      return "none";
    }

    if (
      preferred.normalized &&
      (trial.normalized.includes(preferred.normalized) ||
        preferred.normalized.includes(trial.normalized))
    ) {
      if (preferred.nonCountryParts.size >= 2) {
        return "city";
      }
      if (preferred.nonCountryParts.size === 1) {
        return "region";
      }
      return "country";
    }

    const nonCountryMatches = this.countSetIntersection(
      preferred.nonCountryParts,
      trial.nonCountryParts,
    );
    if (nonCountryMatches >= 2) {
      return "city";
    }
    if (nonCountryMatches === 1) {
      return "region";
    }

    const countryMatches = this.countSetIntersection(
      preferred.countryParts,
      trial.countryParts,
    );
    if (
      countryMatches > 0 &&
      (preferred.nonCountryParts.size === 0 || preferred.parts.length === 1)
    ) {
      return "country";
    }

    return "none";
  }

  private splitTrialLocationCandidates(value: string): string[] {
    const trimmed = value.trim();
    if (!trimmed) {
      return [trimmed];
    }
    const candidates = trimmed
      .split(";")
      .map((part) => part.trim())
      .filter((part) => part && !/^\+\d+\s+more$/i.test(part));
    return candidates.length > 0 ? candidates : [trimmed];
  }

  private parseLocation(
    value: string,
    role: "preferred" | "trial",
  ): ParsedLocation {
    const normalized = this.normalizeLocationText(value);
    if (!normalized) {
      return {
        normalized: "",
        parts: [],
        countryParts: new Set<string>(),
        nonCountryParts: new Set<string>(),
        hasPreference: false,
      };
    }

    if (role === "preferred" && NO_LOCATION_PREFERENCE_TOKENS.has(normalized)) {
      return {
        normalized,
        parts: [],
        countryParts: new Set<string>(),
        nonCountryParts: new Set<string>(),
        hasPreference: false,
      };
    }

    const rawParts = normalized
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const coreParts = rawParts.length > 3 ? rawParts.slice(-3) : rawParts;
    const countryParts = new Set<string>();
    const nonCountryParts = new Set<string>();

    if (coreParts.length > 0) {
      const lastPart = coreParts.at(-1);
      if (lastPart) {
        const canonicalLast = this.canonicalizeCountry(lastPart);
        const lastIsCountry =
          role === "trial"
            ? coreParts.length >= 3 || Boolean(canonicalLast)
            : coreParts.length === 1 || Boolean(canonicalLast);
        if (lastIsCountry) {
          countryParts.add(canonicalLast ?? lastPart);
        } else {
          nonCountryParts.add(lastPart);
        }
      }

      for (let i = 0; i < coreParts.length - 1; i += 1) {
        const part = coreParts[i];
        if (!part) continue;
        nonCountryParts.add(part);
        const canonicalCountry = this.canonicalizeCountry(part);
        if (role === "preferred" && canonicalCountry) {
          countryParts.add(canonicalCountry);
        }
      }

      if (coreParts.length === 1) {
        const onlyPart = coreParts[0];
        if (onlyPart) {
          nonCountryParts.add(onlyPart);
          const canonicalOnly = this.canonicalizeCountry(onlyPart);
          if (canonicalOnly) {
            countryParts.add(canonicalOnly);
          }
        }
      }
    }

    return {
      normalized,
      parts: coreParts,
      countryParts,
      nonCountryParts,
      hasPreference: true,
    };
  }

  private canonicalizeCountry(value: string): string | null {
    const normalized = this.normalizeLocationText(value);
    if (!normalized) {
      return null;
    }
    const canonical = COUNTRY_ALIAS_TO_CANONICAL.get(normalized);
    return canonical ?? null;
  }

  private normalizeLocationText(value: string): string {
    return value.toLowerCase().replace(/[.]/g, " ").replace(/\s+/g, " ").trim();
  }

  private countSetIntersection(left: Set<string>, right: Set<string>): number {
    if (left.size === 0 || right.size === 0) {
      return 0;
    }
    let matches = 0;
    for (const value of left) {
      if (right.has(value)) {
        matches += 1;
      }
    }
    return matches;
  }

  private deriveConditionFromContext(context: string): string | null {
    const normalized = context.toLowerCase();
    if (
      normalized.includes("cholangiocarcinoma") ||
      normalized.includes("bile duct")
    ) {
      return "Cholangiocarcinoma";
    }
    if (normalized.includes("colorectal")) return "Colorectal Cancer";
    if (normalized.includes("lung cancer")) return "Lung Cancer";
    if (normalized.includes("breast cancer")) return "Breast Cancer";
    return null;
  }

  private deriveLocationFromContext(context: string): string | null {
    const countryMatch = context.match(
      /\b(United States|USA|Canada|United Kingdom|UK|France|Germany|Italy|Spain|Australia|Japan|China|India|Singapore|Brazil|Mexico)\b/i,
    );
    if (countryMatch?.[0]) {
      return countryMatch[0];
    }

    const match = context.match(
      /(New York|California|Texas|Florida|Illinois|Washington|Massachusetts)/i,
    );
    return match ? match[0] : null;
  }

  private buildSearchQueries(
    searchTerms: TrialSearchTerms,
    therapyFocus?: "targeted" | "immunotherapy" | "cell" | "any",
  ): QueryPlan[] {
    const plans: QueryPlan[] = [];
    const seen = new Set<string>();
    const addPlan = (url: string, originTag: string) => {
      if (seen.has(url) || plans.length >= MAX_QUERY_PLANS) {
        return;
      }
      seen.add(url);
      plans.push({ url, originTag });
    };

    const highSpecificityTerms = new Set(
      [...searchTerms.biomarkers, ...searchTerms.mutationKeywords]
        .map((term) => term.trim())
        .filter(Boolean),
    );
    let maxKeywordPlans = 3;
    if (highSpecificityTerms.size >= 4) {
      maxKeywordPlans = 0;
    } else if (highSpecificityTerms.size >= 2) {
      maxKeywordPlans = 1;
    }

    // Prioritize high-specificity plans first (condition + biomarker/mutation).
    for (const mutation of searchTerms.mutationKeywords.slice(0, 4)) {
      addPlan(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term: mutation,
          pageSize: 25,
        }),
        `mutation:${mutation}`,
      );
    }

    for (const biomarker of searchTerms.biomarkers.slice(0, 4)) {
      addPlan(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term: biomarker,
          pageSize: 25,
        }),
        `biomarker:${biomarker}`,
      );
    }

    if (searchTerms.staging) {
      addPlan(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term: searchTerms.staging,
          pageSize: 25,
        }),
        `stage:${searchTerms.staging}`,
      );
    }

    const allowedThemes =
      therapyFocus && therapyFocus !== "any"
        ? THERAPY_THEMES.filter((theme) => theme.key === therapyFocus)
        : THERAPY_THEMES;

    // Therapy-focused expansions to boost targeted/immuno/cell trial recall.
    for (const theme of allowedThemes) {
      const term = theme.terms.at(0);
      if (!term) continue;
      addPlan(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term,
          pageSize: 25,
        }),
        `${theme.label}:${term}`,
      );
    }
    for (const theme of allowedThemes) {
      const term = theme.terms.at(1);
      if (!term) continue;
      addPlan(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term,
          pageSize: 25,
        }),
        `${theme.label}:${term}`,
      );
    }

    // Use condition synonyms as primary search conditions (e.g. "GBM" instead of
    // "Glioblastoma").
    for (const synonym of (searchTerms.conditionKeywords ?? []).slice(0, 3)) {
      if (
        !synonym ||
        synonym.toLowerCase() === searchTerms.condition.toLowerCase()
      ) {
        continue;
      }
      addPlan(
        this.buildCtgovUrl({
          cond: synonym,
          pageSize: 25,
        }),
        `condition_synonym:${synonym}`,
      );
    }

    // Broad condition fallback.
    addPlan(
      this.buildCtgovUrl({
        cond: searchTerms.condition,
        pageSize: 25,
      }),
      "condition",
    );

    // Lower-signal keyword refinements (only if we don't already have plenty of
    // precision queries).
    for (const term of searchTerms.keywords.slice(0, maxKeywordPlans)) {
      if (!term) continue;
      addPlan(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term,
          pageSize: 25,
        }),
        `keyword:${term}`,
      );
    }

    return plans;
  }

  private buildCtgovUrl({
    cond,
    term,
    pageSize = 25,
  }: {
    cond?: string;
    term?: string;
    pageSize?: number;
  }): string {
    const url = new URL("https://clinicaltrials.gov/api/v2/studies");
    url.searchParams.set("format", "json");
    url.searchParams.set("pageSize", String(pageSize));
    url.searchParams.set(
      "fields",
      [
        "protocolSection.identificationModule",
        "protocolSection.statusModule",
        "protocolSection.designModule",
        "protocolSection.armsInterventionsModule",
        "protocolSection.sponsorCollaboratorsModule",
        "protocolSection.eligibilityModule",
        "protocolSection.contactsLocationsModule",
        "protocolSection.conditionsModule",
      ].join(","),
    );
    if (cond) {
      url.searchParams.set("query.cond", cond);
    }
    if (term) {
      url.searchParams.set("query.term", term);
    }
    if (STATUS_FILTER_PARAMS.length > 0) {
      url.searchParams.set(
        "filter.overallStatus",
        STATUS_FILTER_PARAMS.join(","),
      );
    }
    return url.toString();
  }

  // biome-ignore lint/suspicious/noExplicitAny: External API response structure
  private formatLocation(locations: any[] | undefined): string {
    if (!Array.isArray(locations) || locations.length === 0) {
      return "Not specified";
    }

    const summaries: string[] = [];
    const seen = new Set<string>();
    for (const entry of locations) {
      if (!entry) continue;
      const parts: string[] = [];
      if (typeof entry.city === "string" && entry.city.trim()) {
        parts.push(entry.city.trim());
      }
      if (typeof entry.state === "string" && entry.state.trim()) {
        parts.push(entry.state.trim());
      }
      if (typeof entry.country === "string" && entry.country.trim()) {
        parts.push(entry.country.trim());
      }
      if (
        parts.length === 0 &&
        typeof entry.facility === "string" &&
        entry.facility.trim()
      ) {
        parts.push(entry.facility.trim());
      }
      const summary = parts.join(", ");
      const key = summary.toLowerCase();
      if (summary && !seen.has(key)) {
        summaries.push(summary);
        seen.add(key);
      }
    }

    if (summaries.length === 0) {
      return "Not specified";
    }
    const visible = summaries.slice(0, MAX_LOCATION_SUMMARY_ITEMS);
    const remainder = summaries.length - visible.length;
    return remainder > 0
      ? `${visible.join("; ")}; +${remainder} more`
      : visible.join("; ");
  }

  private formatPhase(phases: unknown): string | undefined {
    if (!Array.isArray(phases)) {
      return undefined;
    }
    const normalized = phases
      .map((phase) => this.formatPhaseValue(phase))
      .filter((phase): phase is string => Boolean(phase));
    if (normalized.length === 0) {
      return undefined;
    }
    return Array.from(new Set(normalized)).join("/");
  }

  private formatPhaseValue(value: unknown): string | null {
    if (typeof value !== "string") {
      return null;
    }
    const normalized = value.trim().toUpperCase();
    const labels: Record<string, string> = {
      EARLY_PHASE1: "Early Phase 1",
      PHASE1: "Phase 1",
      PHASE1_PHASE2: "Phase 1/Phase 2",
      PHASE2: "Phase 2",
      PHASE2_PHASE3: "Phase 2/Phase 3",
      PHASE3: "Phase 3",
      PHASE4: "Phase 4",
      NA: "Not Applicable",
    };
    return labels[normalized] ?? null;
  }

  private formatSponsor(sponsorModule: unknown): string | undefined {
    if (!sponsorModule || typeof sponsorModule !== "object") {
      return undefined;
    }
    const leadSponsor = (sponsorModule as { leadSponsor?: unknown })
      .leadSponsor;
    if (!leadSponsor || typeof leadSponsor !== "object") {
      return undefined;
    }
    const name = (leadSponsor as { name?: unknown }).name;
    return typeof name === "string" && name.trim() ? name.trim() : undefined;
  }

  private normalizeTrialSex(
    value: unknown,
  ): "male" | "female" | "all" | "unknown" {
    if (typeof value !== "string") {
      return "unknown";
    }
    const normalized = value.trim().toLowerCase();
    if (normalized === "male") return "male";
    if (normalized === "female") return "female";
    if (normalized === "all" || normalized === "both") return "all";
    return "unknown";
  }

  private parseCtgovAge(value: string | null | undefined): number | null {
    if (!value || typeof value !== "string") {
      return null;
    }
    const normalized = value.trim().toLowerCase();
    if (normalized === "n/a" || normalized === "none") {
      return null;
    }
    const match = normalized.match(/(\d+)\s*(year|month|week|day)/);
    if (!match) {
      return null;
    }
    const amount = Number.parseInt(match[1] ?? "", 10);
    if (!Number.isFinite(amount)) {
      return null;
    }
    const unit = match[2];
    switch (unit) {
      case "year":
        return amount;
      case "month":
        return amount / 12;
      case "week":
        return amount / 52.1429;
      case "day":
        return amount / 365.2425;
      default:
        return amount;
    }
  }

  private normalizeStatusKey(value: string | null | undefined): string {
    if (!value || typeof value !== "string") {
      return "unknown";
    }
    return value
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  private formatStatusLabel(value: string | null | undefined): string {
    if (!value || typeof value !== "string") {
      return "Unknown";
    }
    const normalized = value.replace(/[_-]+/g, " ").toLowerCase();
    return normalized.replace(/\b\w/g, (char) => char.toUpperCase());
  }

  private mapStudyToTrial(
    // biome-ignore lint/suspicious/noExplicitAny: External API response structure
    study: any,
    originTag?: string,
  ): ClinicalTrial | null {
    const protocol = study.protocolSection;
    const identification = protocol?.identificationModule;
    const status = protocol?.statusModule;
    const design = protocol?.designModule;
    const armsInterventions = protocol?.armsInterventionsModule;
    const sponsorCollaborators = protocol?.sponsorCollaboratorsModule;
    const eligibility = protocol?.eligibilityModule;
    const locations = protocol?.contactsLocationsModule?.locations;
    const conditions = protocol?.conditionsModule?.conditions;

    const nctId = identification?.nctId;
    if (!nctId) {
      return null;
    }

    const title =
      identification?.officialTitle ||
      identification?.briefTitle ||
      "Untitled trial";

    const location = this.formatLocation(locations);
    const normalizedStatus = this.normalizeStatusKey(status?.overallStatus);
    const phase = this.formatPhase(design?.phases);
    const sponsor = this.formatSponsor(sponsorCollaborators);

    const studyType =
      typeof design?.studyType === "string" ? design.studyType.trim() : null;
    const primaryPurpose =
      typeof design?.designInfo?.primaryPurpose === "string"
        ? design.designInfo.primaryPurpose.trim()
        : null;
    const interventionTypes = Array.isArray(armsInterventions?.interventions)
      ? armsInterventions.interventions
          .map((entry: unknown) => {
            if (!entry || typeof entry !== "object") return "";
            const record = entry as { type?: unknown };
            return typeof record.type === "string" ? record.type.trim() : "";
          })
          .filter(Boolean)
      : null;

    return {
      nct_id: nctId,
      title,
      status: this.formatStatusLabel(status?.overallStatus),
      statusKey: normalizedStatus,
      phase,
      sponsor,
      location,
      eligibility_criteria:
        eligibility?.eligibilityCriteria ?? "No eligibility criteria provided.",
      conditions: Array.isArray(conditions) ? conditions : [],
      studyType: studyType || undefined,
      primaryPurpose: primaryPurpose || undefined,
      interventionTypes:
        interventionTypes && interventionTypes.length > 0
          ? interventionTypes
          : undefined,
      sex: this.normalizeTrialSex(eligibility?.sex),
      minAge: this.parseCtgovAge(eligibility?.minimumAge),
      maxAge: this.parseCtgovAge(eligibility?.maximumAge),
      originTag,
      registryUpdatedAt:
        typeof status?.studyFirstSubmitDate === "string" ||
        typeof status?.studyFirstSubmitDate === "object"
          ? (status?.lastUpdateSubmitDate ??
            status?.lastUpdatePostDateStruct?.date ??
            status?.studyFirstSubmitDate)
          : undefined,
    };
  }

  private dedupeTrials(trials: ClinicalTrial[]): ClinicalTrial[] {
    const map = new Map<string, ClinicalTrial>();
    for (const trial of trials) {
      if (!trial.nct_id) continue;
      const key = trial.nct_id.toUpperCase();
      const existing = map.get(key);
      const trialDisease = trial.diseaseMatchFactor ?? 1;
      const existingDisease = existing?.diseaseMatchFactor ?? 1;
      if (
        !existing ||
        trialDisease > existingDisease ||
        (trialDisease === existingDisease &&
          (trial.fitScore ?? 0) > (existing.fitScore ?? 0))
      ) {
        map.set(key, trial);
      }
    }
    return Array.from(map.values());
  }

  private compareTrials(a: ClinicalTrial, b: ClinicalTrial): number {
    const statusPriority =
      this.getStatusPriority(a.statusKey) - this.getStatusPriority(b.statusKey);
    if (statusPriority !== 0) {
      return statusPriority;
    }
    const diseasePriority =
      (b.diseaseMatchFactor ?? 1) - (a.diseaseMatchFactor ?? 1);
    if (diseasePriority !== 0) {
      return diseasePriority;
    }
    return (b.fitScore ?? 0) - (a.fitScore ?? 0);
  }

  private getStatusPriority(statusKey?: string): number {
    if (!statusKey) return 4;
    if (statusKey === "recruiting") return 0;
    if (statusKey === "not yet recruiting") return 1;
    if (statusKey === "enrolling by invitation") return 2;
    if (statusKey === "active not recruiting") return 3;
    return 4;
  }

  private normalizeDecision(
    decision: string | undefined,
  ): keyof typeof DECISION_ORDER {
    if (!decision) return "Unknown";
    const normalized = decision.trim().toLowerCase();
    if (normalized.includes("likely eligible")) return "Potential Fit";
    if (normalized.includes("potential")) return "Potential Fit";
    if (normalized.includes("more information"))
      return "More Information Needed";
    if (normalized.includes("ineligible")) return "Likely Ineligible";
    if (normalized.includes("not assessed")) return "Not Assessed";
    return "Unknown";
  }

  private toStringArray(value: unknown): string[] {
    if (!value) {
      return [];
    }
    if (Array.isArray(value)) {
      return value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter((item) => item.length > 0);
    }
    if (typeof value === "string") {
      return value
        .split(/[\n,]+/)
        .map((item) => item.trim())
        .filter((item) => item.length > 0);
    }
    return [];
  }

  private normalizeCriteriaAssessments(
    value: unknown,
    strict = false,
    allowedPatientReferences = new Set<string>(),
    registryCriteria = "",
    language?: string,
  ): NonNullable<TrialAssessment["criteria_assessments"]> {
    const copy = getMergedDictionary(
      resolveLanguagePreference(language ?? "en", "stored").effectiveLanguage,
    ).common.aiFallbacks;
    const registryCriterionRecords =
      indexExplicitRegistryCriteria(registryCriteria);
    if (!Array.isArray(value) || value.length === 0) {
      if (strict && registryCriterionRecords.length > 0) {
        return registryCriterionRecords.map((criterion) => ({
          criterion: criterion.text,
          ...(criterion.kind ? { criterion_kind: criterion.kind } : {}),
          result: "unclear" as const,
          patient_evidence_refs: [],
          missing_information: [
            formatTranslation(copy.trialSiteVerificationTemplate, {
              criterion: criterion.text,
            }),
          ],
        }));
      }
      if (strict) {
        throw new Error("Enhanced trial output requires criteria assessments");
      }
      return [];
    }
    const registryCriteriaById = new Map(
      registryCriterionRecords.map((criterion) => [criterion.id, criterion]),
    );
    const registryCriteriaByText = new Map(
      registryCriterionRecords.map((criterion) => [
        criterion.normalizedText,
        criterion,
      ]),
    );
    const assessedCriterionIds = new Set<string>();

    const normalized = value.flatMap((entry) => {
      if (!entry || typeof entry !== "object") {
        throw new Error("Trial criterion assessment must be an object");
      }
      const record = entry as Record<string, unknown>;
      const suppliedCriterion =
        typeof record.criterion === "string" ? record.criterion.trim() : "";
      const criterionId =
        typeof record.criterion_id === "string"
          ? record.criterion_id.trim()
          : "";
      const normalizedResult =
        typeof record.result === "string"
          ? record.result
              .trim()
              .toLowerCase()
              .replace(/[\s-]+/gu, "_")
          : "";
      let result =
        normalizedResult === "unknown" || normalizedResult === "uncertain"
          ? "unclear"
          : normalizedResult;
      if (result !== "met" && result !== "not_met" && result !== "unclear") {
        if (!strict) {
          throw new Error("Trial criterion assessment has an invalid result");
        }
        result = "unclear";
      }

      let criterion = suppliedCriterion;
      let criterionKind: "inclusion" | "exclusion" | undefined;
      if (strict && registryCriterionRecords.length > 0) {
        const resolvedCriterion = criterionId
          ? registryCriteriaById.get(criterionId)
          : registryCriteriaByText.get(
              normalizeRegistryCriterionText(suppliedCriterion),
            );
        if (!resolvedCriterion) {
          return [];
        }
        criterion = resolvedCriterion.text;
        criterionKind = resolvedCriterion.kind;
        assessedCriterionIds.add(resolvedCriterion.id);
      } else {
        if (!criterion) {
          throw new Error("Trial criterion assessment is missing a criterion");
        }
        if (
          strict &&
          !normalizeRegistryCriterionText(registryCriteria).includes(
            normalizeRegistryCriterionText(criterion),
          )
        ) {
          throw new Error(
            "Trial criterion is not present in registry evidence",
          );
        }
      }
      const evidenceRefs = this.toStringArray(record.patient_evidence_refs);
      if (
        evidenceRefs.some(
          (reference) => !allowedPatientReferences.has(reference),
        )
      ) {
        throw new Error("Trial criterion uses an unknown patient source ID");
      }
      const missingInformation = this.toStringArray(record.missing_information);
      if (strict && result !== "unclear" && evidenceRefs.length === 0) {
        result = "unclear";
        if (missingInformation.length === 0) {
          missingInformation.push(`Trial site must verify: ${criterion}`);
        }
      }
      if (strict && result === "unclear" && missingInformation.length === 0) {
        missingInformation.push(`Trial site must verify: ${criterion}`);
      }
      return [
        {
          criterion,
          ...(criterionKind ? { criterion_kind: criterionKind } : {}),
          result: result as "met" | "not_met" | "unclear",
          patient_evidence_refs: evidenceRefs,
          missing_information: missingInformation,
        },
      ];
    });
    if (
      strict &&
      (registryCriterionRecords.length > 0
        ? assessedCriterionIds.size
        : new Set(normalized.map((entry) => entry.criterion)).size) !==
        normalized.length
    ) {
      throw new Error("Trial criteria assessments contain duplicates");
    }
    if (strict) {
      const missingRegistryCriteria = registryCriterionRecords.filter(
        (criterion) => !assessedCriterionIds.has(criterion.id),
      );
      if (missingRegistryCriteria.length > 0) {
        normalized.push(
          ...missingRegistryCriteria.map((criterion) => ({
            criterion: criterion.text,
            ...(criterion.kind ? { criterion_kind: criterion.kind } : {}),
            result: "unclear" as const,
            patient_evidence_refs: [],
            missing_information: [
              formatTranslation(copy.trialSiteVerificationTemplate, {
                criterion: criterion.text,
              }),
            ],
          })),
        );
      }
    }
    return normalized;
  }

  private normalizeScoreBreakdown(
    value: unknown,
    strict = false,
    allowedReferences = new Set<string>(),
  ): NonNullable<TrialAssessment["score_breakdown"]> {
    if (!Array.isArray(value) || value.length === 0) return [];
    return value.map((entry) => {
      if (!entry || typeof entry !== "object") {
        throw new Error("Trial score factor must be an object");
      }
      const record = entry as Record<string, unknown>;
      const factor =
        typeof record.factor === "string" ? record.factor.trim() : "";
      const score = record.score;
      if (!factor || typeof score !== "number" || !Number.isFinite(score)) {
        throw new Error("Trial score factor is malformed");
      }
      const evidenceRefs = this.toStringArray(record.evidence_refs);
      if (
        evidenceRefs.length === 0 ||
        evidenceRefs.some((reference) => !allowedReferences.has(reference))
      ) {
        throw new Error("Trial score factor uses an unknown source ID");
      }
      if (strict && (score < 0 || score > 100)) {
        throw new Error("Trial score factor is outside the allowed range");
      }
      return {
        factor,
        score: Math.min(100, Math.max(0, score)),
        evidence_refs: evidenceRefs,
      };
    });
  }

  private async delay(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private isRecruitingStatus(statusKey?: string): boolean {
    if (!statusKey) return false;
    return RECRUITING_STATUS_SET.has(statusKey);
  }

  private async callModelWithFallback(
    prompt: string,
    config: {
      maxTokens: number;
      responseMimeType?: string;
      timeoutMs?: number;
      thinkingLevel?: ThinkingLevel;
      validateResponse?: (raw: string) => unknown;
    },
    cacheOptions?: {
      namespace: string;
      fingerprintParts: (string | Record<string, unknown>)[];
      ttlSeconds?: number;
    },
  ): Promise<string> {
    const fingerprint = cacheOptions
      ? await hashFingerprint(cacheOptions.fingerprintParts)
      : null;

    if (cacheOptions && this.cache && fingerprint) {
      try {
        const hit = await this.cache.read(cacheOptions.namespace, fingerprint);
        if (hit?.response) {
          config.validateResponse?.(hit.response);
          this.logger.debug("LLM cache hit", {
            namespace: cacheOptions.namespace,
            cacheKey: hit.cacheKey,
          });
          return hit.response;
        }
      } catch (error) {
        this.logger.warn("LLM cache read failed, proceeding without cache", {
          namespace: cacheOptions.namespace,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    const requestTimeoutMs = config.timeoutMs ?? TRIAL_MATCHER_MODEL_TIMEOUT_MS;
    const controller = new AbortController();
    const timeout = setTimeout(
      () =>
        controller.abort(
          new DOMException(
            `Trial matcher model request timed out after ${requestTimeoutMs}ms`,
            "TimeoutError",
          ),
        ),
      requestTimeoutMs,
    );
    let requestError: Error | null = null;

    try {
      const response = await this.client.models.generateContent({
        model: SEARCH_MODEL,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          abortSignal: controller.signal,
          httpOptions: { timeout: requestTimeoutMs },
          maxOutputTokens: config.maxTokens,
          ...(config.responseMimeType
            ? { responseMimeType: config.responseMimeType }
            : {}),
          thinkingConfig: {
            thinkingLevel: config.thinkingLevel ?? ThinkingLevel.MEDIUM,
          },
        },
      });
      const raw = getResponseText(response);
      if (raw && raw.trim().length > 0) {
        config.validateResponse?.(raw);
        if (cacheOptions && this.cache && fingerprint) {
          try {
            await this.cache.write({
              namespace: cacheOptions.namespace,
              fingerprint,
              response: raw,
              ttlSeconds: cacheOptions.ttlSeconds,
            });
          } catch (error) {
            this.logger.warn(
              "LLM cache write failed, continuing without cache",
              {
                namespace: cacheOptions.namespace,
                error: error instanceof Error ? error.message : String(error),
              },
            );
          }
        }
        return raw;
      }
    } catch (error) {
      this.logger.warn(
        "analysis_provider_failure",
        providerDiagnostics(error, SEARCH_MODEL, "generate_content"),
      );
      const failure = controller.signal.reason ?? error;
      requestError =
        failure instanceof Error
          ? failure
          : new Error(String(failure), { cause: failure });
    } finally {
      clearTimeout(timeout);
    }

    throw requestError ?? new Error("LLM response was empty");
  }
}
