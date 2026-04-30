import type { GoogleGenAI } from "@google/genai";
import { ThinkingLevel } from "@google/genai";
import {
  type EncryptedLlmCache,
  hashFingerprint,
} from "@workers/shared/llm-cache";
import type { WorkerLogger } from "@workers/shared/logger";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import type { RateLimiter } from "@workers/shared/rate-limit";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { clinicalTrialMatches } from "~/lib/database/schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import { getLanguageName } from "~/lib/i18n/language-names";
import {
  clampTrialAssessmentLimit,
  DEFAULT_TRIAL_ASSESSMENT_LIMIT,
  MAX_TRIAL_ASSESSMENT_LIMIT,
} from "~/lib/services/trial-matching/constants";

const SEARCH_MODEL = "gemini-3-flash-preview";
const DEFAULT_CONTEXT_HASH = "unknown";
const MAX_STORED_TRIALS = MAX_TRIAL_ASSESSMENT_LIMIT;
const MAX_CONTEXT_CHARS = 50_000;
const MAX_CRITERIA_CHARS = 25_000;
const MAX_EXTENDED_RESULTS = MAX_STORED_TRIALS * 2;
const MAX_PAGINATED_PAGES = 5;
const CTGOV_BATCH_SIZE = 5;
const ASSESSMENT_BATCH_SIZE = 20;
const ASSESSMENT_BATCH_CONCURRENCY = 5;
const TARGET_BATCH_CONTEXT_CHARS = 120_000;
const MAX_QUERY_PLANS = 12;
const DECISION_SCORE_WEIGHT = 0.7;
const FIT_SCORE_WEIGHT = 0.3;
const DEFAULT_LOCATION_FALLBACK = "Any location";
const DEFAULT_LOCATION_KEY = DEFAULT_LOCATION_FALLBACK.toLowerCase();
const MAX_LOCATION_SUMMARY_ITEMS = 5;
const NO_LOCATION_PREFERENCE_TOKENS = new Set(
  [
    DEFAULT_LOCATION_KEY,
    "any",
    "global",
    "worldwide",
    "anywhere",
    "all",
    "not specified",
  ].map((value) => value.toLowerCase()),
);
const COUNTRY_ALIAS_TO_CANONICAL = new Map<string, string>([
  ["united states", "united states"],
  ["us", "united states"],
  ["u.s.", "united states"],
  ["u.s.a.", "united states"],
  ["usa", "united states"],
  ["united states of america", "united states"],
  ["america", "united states"],
  ["canada", "canada"],
  ["mexico", "mexico"],
  ["brazil", "brazil"],
  ["argentina", "argentina"],
  ["united kingdom", "united kingdom"],
  ["uk", "united kingdom"],
  ["u.k.", "united kingdom"],
  ["great britain", "united kingdom"],
  ["england", "united kingdom"],
  ["ireland", "ireland"],
  ["france", "france"],
  ["germany", "germany"],
  ["italy", "italy"],
  ["spain", "spain"],
  ["portugal", "portugal"],
  ["netherlands", "netherlands"],
  ["belgium", "belgium"],
  ["switzerland", "switzerland"],
  ["austria", "austria"],
  ["poland", "poland"],
  ["sweden", "sweden"],
  ["norway", "norway"],
  ["denmark", "denmark"],
  ["finland", "finland"],
  ["japan", "japan"],
  ["china", "china"],
  ["india", "india"],
  ["singapore", "singapore"],
  ["south korea", "south korea"],
  ["korea", "south korea"],
  ["taiwan", "taiwan"],
  ["hong kong", "hong kong"],
  ["australia", "australia"],
  ["new zealand", "new zealand"],
]);
const STATUS_FILTER_PARAMS = [
  "RECRUITING",
  "ENROLLING_BY_INVITATION",
  "NOT_YET_RECRUITING",
] as const;
const RECRUITING_STATUS_SET = new Set(
  ["recruiting", "enrolling by invitation", "not yet recruiting"].map((value) =>
    value.toLowerCase(),
  ),
);

const DECISION_ORDER = {
  "Likely Eligible": 0,
  "Potential Fit": 1,
  "More Information Needed": 2,
  "Likely Ineligible": 3,
  "Not Assessed": 4,
  Unknown: 5,
  Error: 6,
} as const;
const MAX_DECISION_ORDER_VALUE = Math.max(...Object.values(DECISION_ORDER));

const STATUS_SCORE_MAP = new Map<string, number>([
  ["recruiting", 25],
  ["enrolling by invitation", 18],
  ["not yet recruiting", 12],
  ["active not recruiting", 4],
  ["available", 6],
  ["suspended", -20],
  ["terminated", -30],
  ["withdrawn", -35],
  ["completed", -15],
  ["not recruiting", -10],
  ["unknown", -2],
]);

const MIN_POSITIVE_FIT_SCORE = 4;
const INTERVENTIONAL_STUDY_TYPE = "INTERVENTIONAL";
const TREATMENT_PRIMARY_PURPOSE = "TREATMENT";
const BASKET_TRIAL_DISEASE_MATCH_FACTOR = 0.7;
const SUBTYPE_MISSING_MATCH_FACTOR = 0.92;
const BROAD_CONDITION_TERMS = new Set(
  [
    "cancer",
    "cancers",
    "carcinoma",
    "carcinomas",
    "tumor",
    "tumors",
    "tumour",
    "tumours",
    "neoplasm",
    "neoplasms",
    "malignancy",
    "malignancies",
    "metastatic cancer",
    "advanced cancer",
    "metastatic carcinoma",
    "advanced malignancy",
    "advanced malignancies",
    "solid tumor",
    "solid tumors",
    "solid tumour",
    "solid tumours",
    "advanced solid tumor",
    "advanced solid tumors",
    "advanced solid tumour",
    "advanced solid tumours",
    "advanced solid cancer",
    "advanced solid cancers",
    "advanced solid malignancy",
    "advanced solid malignancies",
  ].map((term) => term.toLowerCase()),
);

const BASKET_TRIAL_TERMS = [
  "solid tumor",
  "solid tumour",
  "solid tumors",
  "solid tumours",
  "advanced solid tumor",
  "advanced solid tumour",
  "advanced solid tumors",
  "advanced solid tumours",
  "advanced solid cancers",
  "advanced solid malignancy",
  "advanced solid malignancies",
  "advanced malignancy",
  "advanced malignancies",
  "advanced cancer",
  "advanced cancers",
  "metastatic solid tumor",
  "metastatic solid tumour",
] as const;

const WEIGHTS = {
  condition: 40,
  subtype: 30,
  biomarker: 12,
  mutation: 18,
  related: 3,
  location: 4,
  status: 5,
  exactVariantBonus: 8,
  targetedTherapyContext: 4,
} as const;

const LOCATION_TIER_SCORE = {
  city: WEIGHTS.location,
  region: Math.max(WEIGHTS.location - 1, 1),
  country: Math.max(WEIGHTS.location - 2, 1),
} as const;

const THERAPY_THEMES: {
  key: "targeted" | "immunotherapy" | "cell";
  label: string;
  terms: string[];
}[] = [
  {
    key: "targeted",
    label: "targeted therapy",
    terms: ["targeted therapy", "tyrosine kinase inhibitor", "TKI"],
  },
  {
    key: "immunotherapy",
    label: "immunotherapy",
    terms: ["immunotherapy", "checkpoint inhibitor", "PD-1", "PD-L1", "CTLA-4"],
  },
  {
    key: "cell",
    label: "cell therapy",
    terms: ["cell therapy", "CAR T", "CAR-T", "TIL", "adoptive cell"],
  },
];

type ClinicalTrialsApiResponse = {
  studies?: Array<Record<string, unknown>>;
  nextPageToken?: string;
};

export interface TrialSearchTerms {
  condition: string;
  biomarkers: string[];
  location: string;
  conditionKeywords: string[];
  keywords: string[];
  mutationKeywords: string[];
  cancerSubtype?: string;
  negativeKeywords: string[];
  staging?: string;
  treatmentStatus?: string;
  demographics: {
    sex?: "male" | "female" | "other";
    minAge?: number;
    maxAge?: number;
  };
}

export interface TrialAssessment {
  decision: keyof typeof DECISION_ORDER;
  rationale: string;
  matched_criteria: string[];
  missing_information: string[];
  relevanceScore?: number;
}

export interface ClinicalTrial {
  nct_id: string;
  title: string;
  status: string;
  statusKey: string;
  phase?: string;
  sponsor?: string;
  location: string;
  eligibility_criteria: string;
  conditions?: string[];
  studyType?: string;
  primaryPurpose?: string;
  interventionTypes?: string[];
  diseaseMatchFactor?: number;
  sex?: "male" | "female" | "all" | "unknown";
  minAge?: number | null;
  maxAge?: number | null;
  fitScore?: number;
  matchSignals?: string[];
  warningSignals?: string[];
  originTag?: string;
}

export type MatchTrialsInput = {
  patientId: string;
  contextSummary: string;
  contextHash?: string;
  language?: string;
  searchOverrides?: Partial<TrialSearchTerms> & {
    therapyFocus?: "targeted" | "immunotherapy" | "cell" | "any";
  };
  strictLocation?: boolean;
  assessmentLimit?: number;
};

type InsertClinicalTrialMatch = typeof clinicalTrialMatches.$inferInsert;
type PreAssessmentOutcome = {
  allowAssessment: boolean;
  reasons: string[];
};
type TrialInclusionOutcome = {
  include: boolean;
  reasons: string[];
};

type QueryPlan = {
  url: string;
  originTag: string;
};

type LocationMatchTier = "none" | "country" | "region" | "city";

type ParsedLocation = {
  normalized: string;
  parts: string[];
  countryParts: Set<string>;
  nonCountryParts: Set<string>;
  hasPreference: boolean;
};

type PendingTrialAssessment = {
  index: number;
  trial: ClinicalTrial;
  trialKey: string;
};

export type TrialAssessmentRequest = {
  trialKey: string;
  trialTitle: string;
  nctId: string;
  eligibilityCriteria: string;
};

type PreparedTrialAssessment = TrialAssessmentRequest & {
  safeCriteria: string;
};

type BatchAssessmentResponseItem = Partial<TrialAssessment> & {
  trialKey?: string;
  key?: string;
  nctId?: string;
  matchedCriteria?: string[];
  missingInformation?: string[];
  relevance_score?: number;
  relevanceScore?: number;
};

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
  ): string {
    const normalizedLanguage = normalizeQueueLanguage(language);
    const overrideSignature =
      overrides && Object.keys(overrides).length > 0
        ? JSON.stringify({
            condition: overrides.condition,
            biomarkers: overrides.biomarkers,
            mutationKeywords: overrides.mutationKeywords,
            keywords: overrides.keywords,
            location: overrides.location,
            therapyFocus: overrides.therapyFocus,
          })
        : "";

    return `${contextHash}:${normalizedLanguage}:${overrideSignature}`;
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
    return text.substring(0, maxLength);
  }

  async matchTrials(input: MatchTrialsInput): Promise<number> {
    const contextHash = input.contextHash ?? DEFAULT_CONTEXT_HASH;
    const searchCacheKey = this.buildSearchTermsCacheKey(
      contextHash,
      input.language,
      input.searchOverrides,
    );
    const cachedTerms = this.searchTermsCache.get(searchCacheKey);
    const searchTerms =
      cachedTerms ??
      this.applySearchOverrides(
        await this.extractSearchTerms(input.contextSummary, input.language),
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
      await this.replaceTrialMatches(input.patientId, []);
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
        });
      },
    );
    if (provisionalRecords.length > 0) {
      await this.replaceTrialMatches(input.patientId, provisionalRecords);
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
      );
      for (const pending of pendingAssessments) {
        const assessment =
          batchResults.get(pending.trialKey) ?? this.createAssessmentFallback();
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
        assessmentsByIndex.get(index) ?? this.createAssessmentFallback();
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
        }),
      );
    }

    await this.replaceTrialMatches(input.patientId, pendingRecords);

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
  async runSearchPhase(input: MatchTrialsInput): Promise<{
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
    );
    const cachedTerms = this.searchTermsCache.get(searchCacheKey);
    const searchTerms =
      cachedTerms ??
      this.applySearchOverrides(
        await this.extractSearchTerms(input.contextSummary, input.language),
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
      await this.replaceTrialMatches(input.patientId, []);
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
        });
      },
    );
    if (provisionalRecords.length > 0) {
      await this.replaceTrialMatches(input.patientId, provisionalRecords);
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

    const safeContext = this.truncateWithWarning(
      input.contextSummary,
      MAX_CONTEXT_CHARS,
      "Patient context for batch assessments",
    );
    const searchSignalText = this.formatSearchSignals(searchTerms);
    const assessmentBatches = this.buildAssessmentBatches(batchRequests, {
      safeContext,
      searchSignalText,
    });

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
  ): Promise<Record<string, TrialAssessment>> {
    const results = await this.assessTrialsWithLlm(
      contextSummary,
      batch,
      searchTerms,
      language,
    );
    // Convert Map to plain object for KV serialization
    const obj: Record<string, TrialAssessment> = {};
    for (const [key, value] of results) {
      obj[key] = value;
    }
    return obj;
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
          ),
        );
      }
    }

    // Map LLM assessments for pending trials
    let fallbackAssessments = 0;
    for (const pending of pendingAssessments) {
      const assessment =
        allAssessments[pending.trialKey] ?? this.createAssessmentFallback();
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
        assessmentsByIndex.get(index) ?? this.createAssessmentFallback();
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
        }),
      );
    }

    await this.replaceTrialMatches(input.patientId, pendingRecords);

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
  }): Promise<{
    decision: string;
    rationale: string;
    matchedCriteria: string[];
    missingInformation: string[];
    rankingScore: number;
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
  ): Promise<TrialSearchTerms> {
    let raw: string | null = null;
    const languageNote =
      language && language !== "en"
        ? `Note: The patient summary may be in ${getLanguageName(language)}, but extract all medical terms in English.\n\n`
        : "";

    const safeContext = this.truncateWithWarning(
      patientContext,
      MAX_CONTEXT_CHARS,
      "Patient context (extractSearchTerms)",
    );

    const prompt = `${languageNote}Extract clinical trial search terms from this patient's medical summary.

Rules:
- Prefer precise biomarkers and gene variants when present (e.g. "BRAF V600E", "KRAS G12C", "EGFR exon 19 deletion", "ALK fusion").
- If you find a specific variant, include both the gene symbol (e.g. "BRAF") and the variant token (e.g. "V600E") in mutationKeywords when possible.
- Avoid generic, low-signal terms like "mutation", "positive", "abnormal", or drug names unless they are central eligibility markers.
- DISTINGUISH SUBTYPES: If the patient has a specific cancer subtype (e.g., "Extrahepatic Cholangiocarcinoma" vs "Intrahepatic"), extract it in "cancerSubtype".
- EXCLUSION TERMS: Identify terms that would make a trial irrelevant. For example, if patient has "Extrahepatic", "Intrahepatic" is a negative keyword. If patient has "High Bilirubin", "Normal Organ Function" might be a conflict, but focus on clear keyword mismatches like wrong subtype.

Patient Summary:
${safeContext}

Return ONLY a JSON object with:
{
  "condition": "primary cancer type or condition",
  "conditionKeywords": ["synonyms", "medical variations", "MeSH terms"],
  "biomarkers": ["biomarker1", "biomarker2"],
  "location": "city or state for proximity",
  "keywords": ["additional disease keywords", "specific symptoms", "comorbidities"],
  "mutationKeywords": ["KRAS", "EGFR", "BRAF", "V600E", "gene variants"],
  "cancerSubtype": "specific subtype (e.g. Intrahepatic vs Extrahepatic) or null",
  "negativeKeywords": ["terms that should NOT be in the trial title", "Intrahepatic", "Hepatocellular"],
  "staging": "TNM or stage (e.g., Stage III)",
  "treatmentStatus": "e.g. 'treatment naive', 'refractory', 'progression on first-line', 'second-line'",
  "demographics": {
    "sex": "male" | "female" | "other" | null,
    "minAge": number | null,
    "maxAge": number | null
  }
}`;

    try {
      raw = await this.callModelWithFallback(
        prompt,
        {
          maxTokens: 65536,
          responseMimeType: "application/json",
        },
        {
          namespace: "trial-matcher:extract-terms",
          fingerprintParts: [patientContext, language ?? "en"],
          ttlSeconds: 60 * 60 * 6, // 6h
        },
      );
      const parsed = parseGeminiJson<Partial<TrialSearchTerms>>(raw);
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
    const aggregate: ClinicalTrial[] = [];
    const queue: (QueryPlan & { pageToken?: string; pageDepth: number })[] =
      basePlans.map((plan) => ({ ...plan, pageDepth: 0 }));

    while (queue.length > 0 && aggregate.length < MAX_EXTENDED_RESULTS) {
      const batch = queue.splice(0, CTGOV_BATCH_SIZE);
      if (batch.length === 0) {
        break;
      }

      if (this.globalRateLimiter) {
        await this.globalRateLimiter.acquire();
      }

      const batchResults = await Promise.allSettled(
        batch.map(async (plan) => {
          try {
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
          aggregate.push(...result.value.trials);
          const { plan, nextPageToken } = result.value;
          if (
            nextPageToken &&
            plan.pageDepth < MAX_PAGINATED_PAGES &&
            aggregate.length < MAX_EXTENDED_RESULTS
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

    const deduped = this.dedupeTrials(aggregate);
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
        if (combinedText.includes(neg.toLowerCase())) {
          score -= 50;
          warnings.add(`Possible exclusion: ${neg}`);
        }
      }
    }

    for (const biomarker of searchTerms.biomarkers) {
      if (combinedText.includes(biomarker.toLowerCase())) {
        score += WEIGHTS.biomarker;
        matches.add(`Biomarker: ${biomarker}`);
      }
    }

    for (const mutation of searchTerms.mutationKeywords) {
      if (combinedText.includes(mutation.toLowerCase())) {
        score += WEIGHTS.mutation;
        matches.add(`Mutation: ${mutation}`);
      }
    }

    for (const variantToken of patientVariantTokens) {
      if (!variantToken) continue;
      if (combinedText.includes(variantToken.toLowerCase())) {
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
  ): TrialAssessment {
    const missing = new Set([
      ...(trial.warningSignals ?? []),
      ...reasons.filter(Boolean),
    ]);

    return {
      decision: "More Information Needed",
      rationale:
        reasons.length > 0
          ? `Manual review required: ${reasons.join("; ")}`
          : "Manual review required.",
      matched_criteria: trial.matchSignals ?? [],
      missing_information: Array.from(missing),
    };
  }

  private createAssessmentFallback(): TrialAssessment {
    return {
      decision: "More Information Needed",
      rationale: "Unable to assess eligibility automatically",
      matched_criteria: [],
      missing_information: ["Manual review required"],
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
      if (combined.includes(normalizedTerm)) {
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

  private async assessEligibility(
    patientContext: string,
    trialTitle: string,
    nctId: string,
    eligibilityCriteria: string,
    searchSignals: TrialSearchTerms,
    language?: string,
  ): Promise<TrialAssessment> {
    let raw: string | null = null;
    const languageInstruction =
      language && language !== "en"
        ? `LANGUAGE: Provide the rationale in ${getLanguageName(language)}. Keep medical terminology and trial criteria in English for clinical accuracy.\n\n`
        : "";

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

    const prompt = `${languageInstruction}You are an expert clinical research associate assessing patient eligibility for a clinical trial.
Perform a rigorous step-by-step analysis comparing the Patient Summary against the Eligibility Criteria.

Patient Summary:
${safeContext}

Trial: ${trialTitle}
NCT ID: ${nctId}
Eligibility Criteria:
${safeCriteria}

Patient Matching Signals:
${this.formatSearchSignals(searchSignals)}

Task:
1. Analyze Inclusion Criteria: Check if the patient meets each key inclusion criterion.
2. Analyze Exclusion Criteria: Check if the patient triggers any exclusion criterion.
3. Determine Eligibility:
   - "Likely Eligible": Meets main inclusion criteria AND no exclusions found.
   - "Potential Fit": Meets condition but some criteria are unclear/missing in patient summary.
   - "More Information Needed": Critical criteria (like biomarkers or prior lines of therapy) are missing.
   - "Likely Ineligible": Clearly fails an inclusion criterion OR meets an exclusion criterion.
4. Calculate Relevance Score (0-100):
   - 90-100: Perfect fit (Exact condition, exact biomarker, correct line of therapy).
   - 70-89: Good fit (Matches condition & main criteria, minor unknowns).
   - 50-69: Potential fit (Matches condition, but some criteria are ambiguous).
   - <50: Poor fit or Ineligible.

Return ONLY a JSON object:
{
  "decision": "Likely Eligible" | "Potential Fit" | "More Information Needed" | "Likely Ineligible",
  "rationale": "Concise reasoning based on inclusion/exclusion analysis",
  "matched_criteria": ["criterion1", "criterion2"],
  "missing_information": ["specific info needed to confirm eligibility"],
  "relevance_score": 0-100
}`;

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
            language ?? "en",
          ],
          ttlSeconds: 60 * 60 * 12, // 12h
        },
      );
      type AssessmentResponse = Partial<TrialAssessment> & {
        matchedCriteria?: string[];
        missingInformation?: string[];
        relevance_score?: number;
        relevanceScore?: number;
      };
      const parsed = parseGeminiJson<AssessmentResponse>(raw);

      if (parsed) {
        const decision = this.normalizeDecision(parsed.decision);
        const rationale =
          typeof parsed.rationale === "string" && parsed.rationale.trim()
            ? parsed.rationale.trim()
            : "No rationale provided.";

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

        return {
          decision,
          rationale,
          matched_criteria: matchedCriteria,
          missing_information: missing,
          relevanceScore,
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
    }

    return {
      decision: "More Information Needed",
      rationale: "Unable to assess eligibility automatically",
      matched_criteria: [],
      missing_information: ["Manual review required"],
    };
  }

  private async assessTrialsWithLlm(
    patientContext: string,
    trials: TrialAssessmentRequest[],
    searchSignals: TrialSearchTerms,
    language?: string,
  ): Promise<Map<string, TrialAssessment>> {
    const results = new Map<string, TrialAssessment>();
    if (trials.length === 0) {
      return results;
    }

    const safeContext = this.truncateWithWarning(
      patientContext,
      MAX_CONTEXT_CHARS,
      "Patient context for batch assessments",
    );
    const searchSignalText = this.formatSearchSignals(searchSignals);
    const languageInstruction =
      language && language !== "en"
        ? `LANGUAGE: Provide the rationale in ${getLanguageName(language)}. Keep medical terminology and trial criteria in English for clinical accuracy.

`
        : "";

    const batches = this.buildAssessmentBatches(trials, {
      safeContext,
      searchSignalText,
    });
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
        const batchResults = await this.runAssessmentBatch(
          batch,
          safeContext,
          searchSignalText,
          languageInstruction,
          searchSignals,
          language,
        );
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
  ): PreparedTrialAssessment[][] {
    const batches: PreparedTrialAssessment[][] = [];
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
        const estimatedChars = (trial.eligibilityCriteria?.length ?? 0) + 500;
        if (
          batch.length > 0 &&
          accumulatedChars + estimatedChars > TARGET_BATCH_CONTEXT_CHARS
        ) {
          break;
        }
        batch.push({
          ...trial,
          safeCriteria: this.truncateWithWarning(
            trial.eligibilityCriteria,
            MAX_CRITERIA_CHARS,
            `Eligibility criteria for ${trial.nctId}`,
          ),
        });
        accumulatedChars += estimatedChars;
        offset += 1;
      }

      if (batch.length === 0) {
        const fallbackTrial = trials[offset];
        if (fallbackTrial) {
          batch.push({
            ...fallbackTrial,
            safeCriteria: this.truncateWithWarning(
              fallbackTrial.eligibilityCriteria,
              MAX_CRITERIA_CHARS,
              `Eligibility criteria for ${fallbackTrial.nctId}`,
            ),
          });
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
  ): Promise<Map<string, TrialAssessment>> {
    const results = new Map<string, TrialAssessment>();
    const skippedReasons: { notObject: number; missingTrialKey: number } = {
      notObject: 0,
      missingTrialKey: 0,
    };
    const trialsSection = batch
      .map((trial) =>
        [
          `Trial Key: ${trial.trialKey}`,
          `Trial: ${trial.trialTitle}`,
          `NCT ID: ${trial.nctId}`,
          "Eligibility Criteria:",
          trial.safeCriteria,
        ].join("\n"),
      )
      .join("\n\n");

    const prompt =
      `${languageInstruction}You are an expert clinical research associate assessing patient eligibility for multiple clinical trials.\n` +
      "Compare the patient summary against each trial and reason carefully about inclusion and exclusion criteria.\n\n" +
      `Patient Summary:\n${safeContext}\n\nPatient Matching Signals:\n${searchSignalText}\n\nTrials:\n${trialsSection}\n\n` +
      "Return ONLY a JSON array. Each entry must include trialKey, nctId, decision, rationale, matched_criteria, missing_information, and relevance_score (0-100).";

    try {
      const raw = await this.callModelWithFallback(
        prompt,
        {
          maxTokens: 65536,
          responseMimeType: "application/json",
        },
        {
          namespace: "trial-matcher:eligibility-batch",
          fingerprintParts: [
            safeContext,
            trialsSection,
            JSON.stringify(searchSignals),
            language ?? "en",
          ],
          ttlSeconds: 60 * 60 * 6, // 6h
        },
      );
      const parsed = parseGeminiJson<
        BatchAssessmentResponseItem | BatchAssessmentResponseItem[]
      >(raw);
      const entries = Array.isArray(parsed) ? parsed : parsed ? [parsed] : [];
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

        const mapped: TrialAssessment = {
          decision: this.normalizeDecision(
            typeof entry.decision === "string" && entry.decision
              ? entry.decision
              : "More Information Needed",
          ),
          rationale:
            typeof entry.rationale === "string" && entry.rationale
              ? entry.rationale
              : "LLM did not provide a rationale",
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
        };
        results.set(trialKeyValue, mapped);
      }
    } catch (error) {
      this.logger.error("Failed to assess trial batch with LLM", {
        error: error instanceof Error ? error.message : String(error),
      });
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
    trial: ClinicalTrial,
    additionalWarnings: string[] = [],
  ): TrialAssessment {
    const matches = new Set([
      ...(assessment.matched_criteria ?? []),
      ...(trial.matchSignals ?? []),
    ]);

    const warnings = new Set([
      ...(assessment.missing_information ?? []),
      ...(trial.warningSignals ?? []),
      ...additionalWarnings,
    ]);

    return {
      ...assessment,
      matched_criteria: Array.from(matches).filter(Boolean),
      missing_information: Array.from(warnings).filter(Boolean),
    };
  }

  private computeRankingScore(
    decision: keyof typeof DECISION_ORDER,
    fitScore?: number,
    relevanceScore?: number,
    diseaseMatchFactor?: number,
  ): number {
    const diseaseFactor =
      typeof diseaseMatchFactor === "number" &&
      Number.isFinite(diseaseMatchFactor)
        ? Math.min(Math.max(diseaseMatchFactor, 0), 1)
        : 1;

    // If the LLM provides a specific relevance score (0-100), prefer that as the base signal.
    if (typeof relevanceScore === "number" && Number.isFinite(relevanceScore)) {
      // Still penalize "Likely Ineligible" heavily even if relevance score is high (unlikely, but safe).
      if (decision === "Likely Ineligible") {
        return Math.round(relevanceScore * 0.1 * diseaseFactor);
      }
      return Math.round(Math.round(relevanceScore) * diseaseFactor);
    }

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
  }: {
    patientId: string;
    trial: ClinicalTrial;
    assessment: TrialAssessment;
    rankingScore: number;
    contextHash: string;
  }): InsertClinicalTrialMatch {
    const now = new Date();
    return {
      id: crypto.randomUUID(),
      patientId,
      nctId: trial.nct_id.trim().toUpperCase(),
      trialTitle: trial.title,
      phase: trial.phase,
      trialStatus: trial.status,
      sponsor: trial.sponsor,
      location: trial.location,
      decision: assessment.decision,
      rankingScore,
      rationale: assessment.rationale,
      matchedCriteria: JSON.stringify(assessment.matched_criteria),
      missingInformation: JSON.stringify(assessment.missing_information),
      contextHash,
      matchedAt: now,
      createdAt: now,
    };
  }

  private async replaceTrialMatches(
    patientId: string,
    records: InsertClinicalTrialMatch[],
  ): Promise<void> {
    const D1_BATCH_SIZE = 5;
    const dedupedByNct = new Map<string, InsertClinicalTrialMatch>();

    for (const record of records) {
      const normalizedNctId = record.nctId.trim().toUpperCase();
      const normalizedRecord = {
        ...record,
        nctId: normalizedNctId,
      };
      const existing = dedupedByNct.get(normalizedNctId);
      if (
        !existing ||
        normalizedRecord.rankingScore > existing.rankingScore ||
        (normalizedRecord.rankingScore === existing.rankingScore &&
          normalizedRecord.matchedAt > existing.matchedAt)
      ) {
        dedupedByNct.set(normalizedNctId, normalizedRecord);
      }
    }

    const dedupedRecords = Array.from(dedupedByNct.values());

    if (dedupedRecords.length === 0) {
      await this.db
        .delete(clinicalTrialMatches)
        .where(eq(clinicalTrialMatches.patientId, patientId));
      return;
    }

    // Upsert first. Stale cleanup happens only after every insert succeeds so
    // a partial write cannot wipe the patient's previous result set.
    for (let i = 0; i < dedupedRecords.length; i += D1_BATCH_SIZE) {
      const batch = dedupedRecords.slice(i, i + D1_BATCH_SIZE);
      await this.db
        .insert(clinicalTrialMatches)
        .values(batch)
        .onConflictDoUpdate({
          target: [clinicalTrialMatches.patientId, clinicalTrialMatches.nctId],
          set: {
            id: sql`excluded.id`,
            trialTitle: sql`excluded.trial_title`,
            phase: sql`excluded.phase`,
            trialStatus: sql`excluded.trial_status`,
            sponsor: sql`excluded.sponsor`,
            location: sql`excluded.location`,
            decision: sql`excluded.decision`,
            rankingScore: sql`excluded.ranking_score`,
            rationale: sql`excluded.rationale`,
            matchedCriteria: sql`excluded.matched_criteria`,
            missingInformation: sql`excluded.missing_information`,
            contextHash: sql`excluded.context_hash`,
            matchedAt: sql`excluded.matched_at`,
            createdAt: sql`excluded.created_at`,
          },
        });
    }

    const incomingNctIds = new Set(
      dedupedRecords.map((record) => record.nctId.trim().toUpperCase()),
    );
    const existingRows = await this.db
      .select({
        id: clinicalTrialMatches.id,
        nctId: clinicalTrialMatches.nctId,
      })
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));
    const staleIds = existingRows
      .filter((row) => !incomingNctIds.has(row.nctId.trim().toUpperCase()))
      .map((row) => row.id);

    for (let i = 0; i < staleIds.length; i += D1_BATCH_SIZE) {
      const batch = staleIds.slice(i, i + D1_BATCH_SIZE);
      await this.db
        .delete(clinicalTrialMatches)
        .where(
          and(
            eq(clinicalTrialMatches.patientId, patientId),
            inArray(clinicalTrialMatches.id, batch),
          ),
        );
    }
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
    if (Number.isNaN(value) || value < 0) return undefined;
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
        return Math.max(1, Math.round(amount / 12));
      case "week":
        return Math.max(1, Math.round(amount / 52));
      case "day":
        return Math.max(1, Math.round(amount / 365));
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
    if (!statusKey) return 2;
    return this.isRecruitingStatus(statusKey) ? 0 : 1;
  }

  private normalizeDecision(
    decision: string | undefined,
  ): keyof typeof DECISION_ORDER {
    if (!decision) return "Unknown";
    const normalized = decision.trim().toLowerCase();
    if (normalized.includes("likely eligible")) return "Likely Eligible";
    if (normalized.includes("potential")) return "Potential Fit";
    if (normalized.includes("more information"))
      return "More Information Needed";
    if (normalized.includes("ineligible")) return "Likely Ineligible";
    if (normalized.includes("not assessed")) return "Not Assessed";
    return "Unknown";
  }

  private formatSearchSignals(searchSignals: TrialSearchTerms): string {
    const biomarkerText =
      searchSignals.biomarkers.length > 0
        ? searchSignals.biomarkers.join(", ")
        : "None specified";

    const mutationText =
      searchSignals.mutationKeywords.length > 0
        ? searchSignals.mutationKeywords.join(", ")
        : "None specified";

    const keywordsText =
      searchSignals.keywords.length > 0
        ? searchSignals.keywords.join(", ")
        : "None specified";

    const negativeKeywordsText =
      searchSignals.negativeKeywords.length > 0
        ? searchSignals.negativeKeywords.join(", ")
        : "None specified";

    const stagingText = searchSignals.staging || "Not specified";
    const treatmentStatusText =
      searchSignals.treatmentStatus || "Not specified";

    const demographicsParts: string[] = [];
    if (searchSignals.demographics.sex) {
      demographicsParts.push(
        `Sex: ${searchSignals.demographics.sex.toUpperCase()}`,
      );
    }
    const { minAge, maxAge } = searchSignals.demographics;
    if (minAge !== undefined || maxAge !== undefined) {
      if (minAge !== undefined && maxAge !== undefined && maxAge !== minAge) {
        demographicsParts.push(`Age: ${minAge}-${maxAge}`);
      } else if (minAge !== undefined) {
        demographicsParts.push(`Age: ${minAge}+`);
      } else if (maxAge !== undefined) {
        demographicsParts.push(`Age: ≤${maxAge}`);
      }
    }
    const demographicsText =
      demographicsParts.length > 0
        ? demographicsParts.join(", ")
        : "Not specified";

    return [
      `Condition focus: ${searchSignals.condition}`,
      `Subtype focus: ${searchSignals.cancerSubtype || "None specified"}`,
      `Biomarkers of interest: ${biomarkerText}`,
      `Mutation keywords: ${mutationText}`,
      `Additional keywords: ${keywordsText}`,
      `Negative keywords: ${negativeKeywordsText}`,
      `Staging: ${stagingText}`,
      `Treatment status: ${treatmentStatusText}`,
      `Location preference: ${searchSignals.location}`,
      `Patient demographics: ${demographicsText}`,
    ].join("\n");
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

    try {
      const response = await this.client.models.generateContent({
        model: SEARCH_MODEL,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          maxOutputTokens: config.maxTokens,
          ...(config.responseMimeType
            ? { responseMimeType: config.responseMimeType }
            : {}),
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });
      const raw = getResponseText(response);
      if (raw && raw.trim().length > 0) {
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
      this.logger.warn("Gemini (GenAI) request failed", {
        error: error instanceof Error ? error.message : String(error),
      });
    }

    throw new Error("LLM response was empty");
  }
}
