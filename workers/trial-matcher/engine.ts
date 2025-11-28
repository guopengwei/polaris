import type { GoogleGenAI } from "@google/genai";
import type { WorkerLogger } from "@workers/shared/logger";
import type { RateLimiter } from "@workers/shared/rate-limit";
import { and, eq, notInArray } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { clinicalTrialMatches } from "~/lib/database/schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import { getLanguageName } from "~/lib/i18n/language-names";
import { clampTrialAssessmentLimit } from "~/lib/services/trial-matching/constants";

const SEARCH_MODEL = "gemini-2.0-flash";
const DEFAULT_CONTEXT_HASH = "unknown";
const MAX_STORED_TRIALS = 40;
const CTGOV_BATCH_SIZE = 3;
const DECISION_SCORE_WEIGHT = 0.7;
const FIT_SCORE_WEIGHT = 0.3;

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
  ["recruiting", 15],
  ["enrolling by invitation", 12],
  ["not yet recruiting", 8],
  ["active, not recruiting", 6],
  ["available", 5],
  ["suspended", -15],
  ["terminated", -25],
  ["withdrawn", -30],
  ["completed", -10],
  ["not recruiting", -8],
  ["unknown", -5],
]);

const MIN_POSITIVE_FIT_SCORE = 4;

const WEIGHTS = {
  condition: 6,
  biomarker: 8,
  mutation: 12,
  related: 3,
  location: 4,
  status: 5,
  exactVariantBonus: 8,
  targetedTherapyContext: 4,
} as const;

export interface TrialSearchTerms {
  condition: string;
  biomarkers: string[];
  location: string;
  conditionKeywords: string[];
  keywords: string[];
  mutationKeywords: string[];
  staging?: string;
  demographics: {
    sex?: "male" | "female" | "other";
    minAge?: number;
    maxAge?: number;
  };
}

interface TrialAssessment {
  decision: keyof typeof DECISION_ORDER;
  rationale: string;
  matched_criteria: string[];
  missing_information: string[];
}

export interface ClinicalTrial {
  nct_id: string;
  title: string;
  status: string;
  location: string;
  eligibility_criteria: string;
  conditions?: string[];
  fitScore?: number;
  matchSignals?: string[];
  warningSignals?: string[];
}

export type MatchTrialsInput = {
  patientId: string;
  contextSummary: string;
  contextHash?: string;
  assessmentLimit: number;
  language?: string;
};

type InsertClinicalTrialMatch = typeof clinicalTrialMatches.$inferInsert;

export class TrialMatcherEngine {
  private readonly maxRetries = 3;
  private readonly requestTimeout = 30000;

  constructor(
    private readonly client: GoogleGenAI,
    private readonly db: DrizzleD1Database<typeof schema>,
    private readonly logger: WorkerLogger,
    private readonly globalRateLimiter?: RateLimiter,
  ) {}

  async matchTrials(input: MatchTrialsInput): Promise<number> {
    const contextHash = input.contextHash ?? DEFAULT_CONTEXT_HASH;
    const assessmentLimit = clampTrialAssessmentLimit(input.assessmentLimit);
    const searchTerms = await this.extractSearchTerms(
      input.contextSummary,
      input.language,
    );
    const trials = await this.searchClinicalTrials(searchTerms);
    if (trials.length === 0) {
      await this.replaceTrialMatches(input.patientId, []);
      this.logger.warn("Trial search returned no studies", {
        patientId: input.patientId,
      });
      return 0;
    }

    const pendingRecords: InsertClinicalTrialMatch[] = [];
    const limitedTrials = trials.slice(0, MAX_STORED_TRIALS);

    for (let index = 0; index < limitedTrials.length; index += 1) {
      const trial = limitedTrials[index];
      if (!trial) {
        continue;
      }

      let assessment: TrialAssessment;
      if (index < assessmentLimit) {
        assessment = await this.assessEligibility(
          input.contextSummary,
          trial.title,
          trial.nct_id,
          trial.eligibility_criteria,
          searchTerms,
          input.language,
        );
      } else {
        assessment = {
          decision: "Not Assessed",
          rationale: "Trial not in top assessed trials",
          matched_criteria: trial.matchSignals ?? [],
          missing_information: trial.warningSignals ?? [],
        };
      }

      const enriched = this.enrichAssessmentWithSignals(assessment, trial);
      const rankingScore = this.computeRankingScore(
        enriched.decision,
        trial.fitScore,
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
    });

    return pendingRecords.length;
  }

  private async extractSearchTerms(
    patientContext: string,
    language?: string,
  ): Promise<TrialSearchTerms> {
    const languageNote =
      language && language !== "en"
        ? `Note: The patient summary may be in ${getLanguageName(language)}, but extract all medical terms in English.\n\n`
        : "";

    const prompt = `${languageNote}Extract clinical trial search terms from this patient's medical summary.

Patient Summary:
${patientContext.substring(0, 4000)}

Return ONLY a JSON object with:
{
  "condition": "primary cancer type or condition",
  "biomarkers": ["biomarker1", "biomarker2"],
  "location": "city or state for proximity",
  "keywords": ["additional disease keywords", "..."],
  "mutationKeywords": ["KRAS", "EGFR"],
  "staging": "TNM or stage (e.g., Stage III)",
  "demographics": {
    "sex": "male" | "female" | "other" | null,
    "minAge": number | null,
    "maxAge": number | null
  }
}`;

    try {
      const response = await this.client.models.generateContent({
        model: SEARCH_MODEL,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          temperature: 0.1,
          maxOutputTokens: 2048,
          responseMimeType: "application/json",
        },
      });

      const raw = getResponseText(response);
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
  ): Promise<ClinicalTrial[]> {
    const queries = this.buildSearchQueries(searchTerms);
    const aggregate: ClinicalTrial[] = [];

    for (let index = 0; index < queries.length; index += CTGOV_BATCH_SIZE) {
      const batch = queries.slice(index, index + CTGOV_BATCH_SIZE);
      if (batch.length === 0) continue;

      if (this.globalRateLimiter) {
        await this.globalRateLimiter.acquire();
      }

      const batchResults = await Promise.allSettled(
        batch.map(async (url) => {
          const trials = await this.fetchTrialsForQuery(url, searchTerms);
          return { url, trials };
        }),
      );

      for (const result of batchResults) {
        if (result.status === "fulfilled") {
          aggregate.push(...result.value.trials);
        } else {
          const reason = result.reason as {
            url?: string;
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
            url: reason?.url,
            error,
          });
        }
      }
    }

    const deduped = this.dedupeTrials(aggregate);
    deduped.sort((a, b) => (b.fitScore ?? 0) - (a.fitScore ?? 0));
    return deduped;
  }

  private async fetchTrialsForQuery(
    url: string,
    searchTerms: TrialSearchTerms,
  ): Promise<ClinicalTrial[]> {
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < this.maxRetries; attempt += 1) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(
          () => controller.abort(),
          this.requestTimeout,
        );
        const response = await fetch(url, {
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

        // biome-ignore lint/suspicious/noExplicitAny: External API response structure
        const data = (await response.json()) as { studies?: any[] };
        const trials: ClinicalTrial[] = [];
        for (const study of data.studies ?? []) {
          const trial = this.mapStudyToTrial(study);
          if (!trial) continue;
          const scored = this.scoreTrial(trial, searchTerms);
          trials.push({
            ...trial,
            fitScore: scored.fitScore,
            matchSignals: scored.matchSignals,
            warningSignals: scored.warningSignals,
          });
        }
        return trials;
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
  ): {
    fitScore: number;
    matchSignals: string[];
    warningSignals: string[];
  } {
    let score = 0;
    const matches = new Set<string>();
    const warnings = new Set<string>();

    const title = trial.title.toLowerCase();
    const criteria = trial.eligibility_criteria.toLowerCase();
    const combinedText = `${title}\n${criteria}`;

    if (
      combinedText.includes(searchTerms.condition.toLowerCase()) ||
      trial.conditions?.some((cond) =>
        cond.toLowerCase().includes(searchTerms.condition.toLowerCase()),
      )
    ) {
      score += WEIGHTS.condition;
      matches.add(`Matches condition ${searchTerms.condition}`);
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

    for (const keyword of searchTerms.keywords) {
      if (title.includes(keyword.toLowerCase())) {
        score += WEIGHTS.related;
      }
    }

    const statusScore = STATUS_SCORE_MAP.get(
      trial.status.toLowerCase() || "unknown",
    );
    if (typeof statusScore === "number") {
      score += WEIGHTS.status + statusScore / 5;
    }

    if (
      searchTerms.location &&
      trial.location.toLowerCase().includes(searchTerms.location.toLowerCase())
    ) {
      score += WEIGHTS.location;
      matches.add(`Location near ${searchTerms.location}`);
    }

    if (score < MIN_POSITIVE_FIT_SCORE) {
      warnings.add("Limited signal overlap with patient summary");
    }

    return {
      fitScore: Math.max(score, 0),
      matchSignals: Array.from(matches),
      warningSignals: Array.from(warnings),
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
    const languageInstruction =
      language && language !== "en"
        ? `LANGUAGE: Provide the rationale in ${getLanguageName(language)}. Keep medical terminology and trial criteria in English for clinical accuracy.\n\n`
        : "";

    const prompt = `${languageInstruction}You are assessing if a patient is eligible for a clinical trial. Be CONSERVATIVE - prefer "Potential Fit" or "More Information Needed" over "Likely Ineligible".

Patient Summary:
${patientContext.substring(0, 3000)}

Trial: ${trialTitle}
NCT ID: ${nctId}
Eligibility Criteria:
${eligibilityCriteria.substring(0, 2000)}

Patient Matching Signals:
${this.formatSearchSignals(searchSignals)}

Assess eligibility and return ONLY a JSON object:
{
  "decision": "Likely Eligible" | "Potential Fit" | "More Information Needed" | "Likely Ineligible",
  "rationale": "brief explanation",
  "matched_criteria": ["criterion1", "criterion2"],
  "missing_information": ["what info is needed"]
}`;

    try {
      const response = await this.client.models.generateContent({
        model: SEARCH_MODEL,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          temperature: 0.3,
          maxOutputTokens: 3072,
          responseMimeType: "application/json",
        },
      });

      const raw = getResponseText(response);
      type AssessmentResponse = Partial<TrialAssessment> & {
        matchedCriteria?: string[];
        missingInformation?: string[];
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

        return {
          decision,
          rationale,
          matched_criteria: matchedCriteria,
          missing_information: missing,
        };
      }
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

  private enrichAssessmentWithSignals(
    assessment: TrialAssessment,
    trial: ClinicalTrial,
  ): TrialAssessment {
    const matches = new Set([
      ...(assessment.matched_criteria ?? []),
      ...(trial.matchSignals ?? []),
    ]);

    const warnings = new Set([
      ...(assessment.missing_information ?? []),
      ...(trial.warningSignals ?? []),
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
  ): number {
    const decisionScore = DECISION_ORDER[decision] ?? DECISION_ORDER.Unknown;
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
    return Math.round(compositeScore * 100);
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
      nctId: trial.nct_id,
      trialTitle: trial.title,
      trialStatus: trial.status,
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
    const D1_BATCH_SIZE = 2;

    if (records.length > 0) {
      const idsToKeep = records.map((record) => record.id);

      for (let i = 0; i < records.length; i += D1_BATCH_SIZE) {
        const batch = records.slice(i, i + D1_BATCH_SIZE);
        await this.db.insert(clinicalTrialMatches).values(batch);
      }

      await this.db
        .delete(clinicalTrialMatches)
        .where(
          and(
            eq(clinicalTrialMatches.patientId, patientId),
            notInArray(clinicalTrialMatches.id, idsToKeep),
          ),
        );
    } else {
      await this.db
        .delete(clinicalTrialMatches)
        .where(eq(clinicalTrialMatches.patientId, patientId));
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
    const keywords = this.normalizeKeywords(parsed.keywords);
    const mutationKeywords = this.normalizeKeywords(parsed.mutationKeywords);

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
      "United States";

    return {
      condition,
      biomarkers,
      location,
      conditionKeywords:
        parsed.conditionKeywords && parsed.conditionKeywords.length > 0
          ? this.normalizeKeywords(parsed.conditionKeywords)
          : [condition],
      keywords: keywords.length > 0 ? keywords : [condition],
      mutationKeywords,
      staging: parsed.staging ?? undefined,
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

  private deriveConditionFromContext(context: string): string | null {
    const normalized = context.toLowerCase();
    if (normalized.includes("colorectal")) return "Colorectal Cancer";
    if (normalized.includes("lung cancer")) return "Lung Cancer";
    if (normalized.includes("breast cancer")) return "Breast Cancer";
    return null;
  }

  private deriveLocationFromContext(context: string): string | null {
    const match = context.match(
      /(New York|California|Texas|Florida|Illinois|Washington|Massachusetts)/i,
    );
    return match ? match[0] : null;
  }

  private buildSearchQueries(searchTerms: TrialSearchTerms): string[] {
    const urls = new Set<string>();
    const base = this.buildCtgovUrl({
      cond: searchTerms.condition,
      pageSize: 25,
    });
    urls.add(base);

    for (const biomarker of searchTerms.biomarkers.slice(0, 4)) {
      urls.add(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term: biomarker,
          pageSize: 25,
        }),
      );
    }

    for (const mutation of searchTerms.mutationKeywords.slice(0, 4)) {
      urls.add(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term: mutation,
          pageSize: 25,
        }),
      );
    }

    for (const keyword of searchTerms.keywords.slice(0, 4)) {
      urls.add(
        this.buildCtgovUrl({
          cond: searchTerms.condition,
          term: keyword,
          pageSize: 25,
        }),
      );
    }

    return Array.from(urls).slice(0, 10);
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
    return url.toString();
  }

  // biome-ignore lint/suspicious/noExplicitAny: External API response structure
  private mapStudyToTrial(study: any): ClinicalTrial | null {
    const protocol = study.protocolSection;
    const identification = protocol?.identificationModule;
    const status = protocol?.statusModule;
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

    const location =
      // biome-ignore lint/suspicious/noExplicitAny: External API response structure
      locations?.find((entry: any) => entry.facility)?.facility?.trim() ??
      "Not specified";

    return {
      nct_id: nctId,
      title,
      status: status?.overallStatus ?? "unknown",
      location,
      eligibility_criteria:
        eligibility?.eligibilityCriteria ?? "No eligibility criteria provided.",
      conditions: Array.isArray(conditions) ? conditions : [],
    };
  }

  private dedupeTrials(trials: ClinicalTrial[]): ClinicalTrial[] {
    const map = new Map<string, ClinicalTrial>();
    for (const trial of trials) {
      if (!trial.nct_id) continue;
      if (!map.has(trial.nct_id)) {
        map.set(trial.nct_id, trial);
      }
    }
    return Array.from(map.values());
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

    const stagingText = searchSignals.staging || "Not specified";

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
      `Biomarkers of interest: ${biomarkerText}`,
      `Mutation keywords: ${mutationText}`,
      `Additional keywords: ${keywordsText}`,
      `Staging: ${stagingText}`,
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
}
