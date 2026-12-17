import { normalizeQueueLanguage } from "@workers/shared/queues";
import type { RateLimiter } from "@workers/shared/rate-limit";
import { sha256Hex } from "~/lib/crypto/hash";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { isUsableTrialCondition } from "~/lib/services/trial-matching/condition";
import {
  clampTrialAssessmentLimit,
  DEFAULT_TRIAL_ASSESSMENT_LIMIT,
} from "~/lib/services/trial-matching/constants";
import type { TrialAssessmentBatcher } from "./assessment-batching";
import {
  CTGOV_BATCH_SIZE,
  DEFAULT_LOCATION_FALLBACK,
  MAX_CONTEXT_CHARS,
  MAX_ENHANCED_EVIDENCE_SOURCE_CHARS,
  MAX_EXTENDED_RESULTS,
  MAX_PAGINATED_PAGES,
  MAX_QUERY_PLANS,
  MAX_STORED_TRIALS,
  STATUS_FILTER_PARAMS,
  THERAPY_THEMES,
} from "./constants";
import { trialSearchTermsResponseSchema } from "./gemini-schemas";
import { generateTrialModelContent } from "./model-request";
import {
  buildSearchTermsPrompt,
  formatSearchSignals,
  truncateWithWarning,
} from "./prompts";
import type { TrialRankingPublication } from "./ranking-publication";
import type { TrialRegistrySource } from "./registry-source";
import {
  buildConditionMatchers,
  buildHighSpecificityTerms,
  compareTrials,
  dedupeTrials,
  evaluatePreAssessment,
  evaluateTrialInclusion,
  incrementDeferredReasonCounts,
  isBroadConditionTerm,
  matchesRequiredLocation,
  normalizeAge,
  scoreTrial,
} from "./search-criteria";
import { stableStringify } from "./stable-json";
import type {
  ClinicalTrial,
  MatchTrialsInput,
  PendingTrialAssessment,
  QueryPlan,
  TrialAssessmentRequest,
  TrialSearchTerms,
} from "./types";

export class TrialSearchDiscovery {
  private readonly searchTermsCache = new Map<string, TrialSearchTerms>();
  private readonly searchTermsCacheLimit = 32;
  constructor(
    private readonly model: Parameters<typeof generateTrialModelContent>[0],
    private readonly registry: TrialRegistrySource,
    private readonly assessment: TrialAssessmentBatcher,
    private readonly publication: TrialRankingPublication,
    private readonly globalRateLimiter?: RateLimiter,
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

  async run(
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
    const contextHash =
      input.contextHash ??
      (await sha256Hex(
        stableStringify([input.patientId, input.contextSummary]),
      ));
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
    if (
      !isUsableTrialCondition(searchTerms.condition) ||
      isBroadConditionTerm(searchTerms.condition)
    )
      throw new Error("trial-condition-required");
    if (!cachedTerms) {
      this.setSearchTermsCache(searchCacheKey, searchTerms);
    }

    const trials = await this.searchClinicalTrials(
      searchTerms,
      input.searchOverrides?.therapyFocus,
      Boolean(input.strictLocation),
    );
    if (trials.length === 0) {
      await beforePersist?.();
      await this.publication.replaceMatches(input.patientId, [], input);
      this.model.logger.warn("Trial search returned no studies", {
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
    const candidates = trials.map((trial) => ({
      trial,
      check: evaluatePreAssessment(
        trial,
        searchTerms,
        Boolean(input.strictLocation),
      ),
    }));
    candidates.sort(
      (a, b) =>
        Number(b.check.allowAssessment) - Number(a.check.allowAssessment),
    );
    const limitedTrials = candidates
      .slice(0, assessmentLimit)
      .map((item) => item.trial);
    const pendingAssessments: PendingTrialAssessment[] = [];
    const preAssessmentReasons = new Map<number, string[]>();

    for (let index = 0; index < limitedTrials.length; index += 1) {
      const trial = limitedTrials[index];
      if (!trial) continue;

      const preAssessment = candidates[index]?.check;
      if (!preAssessment) continue;
      preAssessmentReasons.set(index, preAssessment.reasons);

      if (preAssessment.allowAssessment) {
        const trialKey = `${trial.nct_id || "unknown"}-${index}`;
        pendingAssessments.push({ index, trial, trialKey });
      }
    }

    const provisionalCount = limitedTrials.length
      ? await this.publication.publishProvisional(
          { ...input, searchTerms },
          limitedTrials,
          preAssessmentReasons,
          beforePersist,
        )
      : 0;
    // Build assessment batches for pending trials
    const batchRequests: TrialAssessmentRequest[] = pendingAssessments.map(
      (pending) => ({
        trialKey: pending.trialKey,
        trialTitle: pending.trial.title,
        nctId: pending.trial.nct_id,
        eligibilityCriteria: pending.trial.eligibility_criteria,
        registryVersion: pending.trial.registryUpdatedAt,
      }),
    );

    const enhanced = (input.promptVersion ?? 1) >= 2;
    const safeContext = truncateWithWarning(
      this.model.logger,
      input.contextSummary,
      enhanced ? MAX_ENHANCED_EVIDENCE_SOURCE_CHARS : MAX_CONTEXT_CHARS,
      "Patient context for batch assessments",
    );
    const searchSignalText = formatSearchSignals(searchTerms);
    const assessmentBatches = this.assessment.buildAssessmentBatches(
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

    return validateDiscoveryResult({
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
          registryVersion: item.registryVersion,
        })),
      ),
      provisionalCount,
      preAssessmentReasons: reasonsObj,
    });
  }

  async extractSearchTerms(
    patientContext: string,
    language?: string,
    guidelineSeed?: string | null,
    promptVersion?: number,
  ): Promise<TrialSearchTerms> {
    const validate = (raw: string) => {
      const parsed = trialSearchTermsResponseSchema.safeParse(
        parseGeminiJson(raw),
      );
      if (
        !parsed.success ||
        !isUsableTrialCondition(parsed.data.condition) ||
        isBroadConditionTerm(parsed.data.condition)
      )
        throw new Error("trial-search-criteria-invalid");
      const terms = this.normalizeSearchTerms(parsed.data, patientContext);
      if (
        terms.demographics.minAge !== undefined &&
        terms.demographics.maxAge !== undefined &&
        terms.demographics.minAge > terms.demographics.maxAge
      )
        throw new Error("trial-search-criteria-invalid");
      return terms;
    };
    const safeContext = truncateWithWarning(
      this.model.logger,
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
      const raw = await generateTrialModelContent(
        this.model,
        prompt,
        {
          maxTokens: 65536,
          validateResponse: validate,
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
      return validate(raw);
    } catch (error) {
      this.model.logger.warn("Trial search criteria unavailable");
      throw error;
    }
  }

  private async searchClinicalTrials(
    searchTerms: TrialSearchTerms,
    therapyFocus?: "targeted" | "immunotherapy" | "cell" | "any",
    strictLocation = false,
  ): Promise<ClinicalTrial[]> {
    const basePlans = this.buildSearchQueries(searchTerms, therapyFocus);
    const aggregate = new Map<string, ClinicalTrial>();
    let fetched = 0;
    let failed = 0;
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
            const originTag =
              plan.pageDepth === 0
                ? plan.originTag
                : `${plan.originTag} (page ${plan.pageDepth + 1})`;
            const { trials: rawTrials, nextPageToken } =
              await this.registry.fetchPage(plan.url, {
                pageToken: plan.pageToken,
                originTag,
              });
            const trials: ClinicalTrial[] = [];
            const filterCounts = new Map<string, number>();
            const conditionMatchers = buildConditionMatchers(searchTerms);
            const highSpecificityTerms = buildHighSpecificityTerms(searchTerms);
            for (const trial of rawTrials) {
              if (!trial) continue;
              const inclusion = evaluateTrialInclusion(
                trial,
                conditionMatchers,
                highSpecificityTerms,
              );
              if (!inclusion.include) {
                incrementDeferredReasonCounts(filterCounts, inclusion.reasons);
                continue;
              }
              // A remote or unverified site must not consume the registry
              // collection cap when the search requires a local opening.
              if (
                strictLocation &&
                !matchesRequiredLocation(searchTerms.location, trial)
              )
                continue;
              const scored = scoreTrial(trial, searchTerms, {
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
              this.model.logger.debug("Filtered ClinicalTrials.gov results", {
                originTag,
                filtered: Object.fromEntries(filterCounts),
                kept: trials.length,
              });
            }
            return { plan, trials, nextPageToken };
          } catch (error) {
            throw { plan, error };
          }
        }),
      );

      for (const result of batchResults) {
        if (result.status === "fulfilled") {
          fetched++;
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
          failed++;
          this.model.logger.warn("Trial registry query failed", {
            failed,
            fetched,
          });
        }
      }
    }

    // Do not mutate publications or finalize charges for an outage.
    // An incomplete search is retryable even if some pages had hits.
    if (!fetched) throw new Error("trial-registry-unavailable");
    if (failed) throw new Error("trial-registry-partial");
    const deduped = dedupeTrials(Array.from(aggregate.values()));
    deduped.sort((a, b) => compareTrials(a, b));
    return deduped;
  }

  private normalizeSearchTerms(
    parsed: Partial<TrialSearchTerms>,
    patientContext: string,
  ): TrialSearchTerms {
    const condition = this.cleanCondition(parsed.condition ?? "");

    const biomarkers = this.normalizeKeywords(parsed.biomarkers);
    const keywords = this.normalizeKeywords(parsed.keywords).filter(
      (keyword) => !isBroadConditionTerm(keyword),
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
      minAge: normalizeAge(parsed.demographics?.minAge),
      maxAge: normalizeAge(parsed.demographics?.maxAge),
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
      if (isBroadConditionTerm(keyword)) continue;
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

    const changed = condition.toLowerCase() !== base.condition.toLowerCase();
    const conditionKeywords = changed ? [condition] : base.conditionKeywords;

    return {
      ...base,
      condition,
      conditionKeywords: Array.from(new Set(conditionKeywords)),
      biomarkers,
      mutationKeywords,
      keywords: changed && !overrides.keywords?.length ? [condition] : keywords,
      negativeKeywords,
      cancerSubtype:
        changed && !overrides.cancerSubtype ? undefined : cancerSubtype,
      treatmentStatus,
      location,
    };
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
}

export function validateDiscoveryResult(
  result: Awaited<ReturnType<TrialSearchDiscovery["run"]>>,
) {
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
