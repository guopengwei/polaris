import {
  assertGeneratedLanguage,
  shouldApplyLanguageGuardrail,
} from "@workers/shared/language-guardrail";
import { COMPACT_TRIAL_SCREENING_PROMPT_VERSION } from "~/lib/analysis-report/versioning";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import { assessWithCandidateCache } from "./assessment-cache";
import { assessmentPartition } from "./assessment-partitions";
import * as assessmentRecovery from "./assessment-timeout";
import {
  normalizeBatchCriteria,
  normalizeDecision,
  normalizeScoreBreakdown,
  parseAssessmentBatchResponse,
  toStringArray,
} from "./batch-response";
import {
  ASSESSMENT_BATCH_CONCURRENCY,
  ASSESSMENT_BATCH_SIZE,
  MAX_COMPACT_BATCH_CRITERIA,
  MAX_COMPACT_BATCH_TRIALS,
  MAX_CONTEXT_CHARS,
  MAX_CRITERIA_CHARS,
  MAX_ENHANCED_EVIDENCE_SOURCE_CHARS,
  TARGET_BATCH_CONTEXT_CHARS,
} from "./constants";
import {
  indexExplicitRegistryCriteria,
  TRIAL_CRITERION_REFERENCE_CONTRACT,
} from "./criteria";
import { assessmentResponseSchema } from "./gemini-schemas";
import { generateTrialModelContent } from "./model-request";
import {
  assessmentBatchFitsEvidencePacket,
  buildAssessmentBatchPrompt,
  buildBatchLanguageInstruction,
  buildEligibilityPrompt,
  formatSearchSignals,
  truncateText,
  truncateWithWarning,
} from "./prompts";
import type {
  PreparedTrialAssessment,
  TrialAssessment,
  TrialAssessmentRequest,
  TrialSearchTerms,
} from "./types";
import { guardCompactTrialDecision } from "./verified-criteria";
export class TrialAssessmentBatcher {
  constructor(
    private readonly model: Parameters<typeof generateTrialModelContent>[0],
  ) {}
  async run(input: {
    batch: TrialAssessmentRequest[];
    contextSummary: string;
    searchTerms: TrialSearchTerms;
    language?: string;
    guidelineSeed?: string | null;
    promptVersion?: number;
    deadlineAt?: number;
  }) {
    const requestedKeys = new Set(input.batch.map((item) => item.trialKey));
    if (requestedKeys.size !== input.batch.length) {
      throw new Error("trial-assessment-batch-duplicate-key");
    }
    const {
      batch,
      contextSummary,
      searchTerms,
      language,
      guidelineSeed,
      promptVersion,
      deadlineAt,
    } = input;
    const results = await assessWithCandidateCache({
      cache: this.model.cache,
      scope: this.model.cacheScope,
      batch,
      context: [
        contextSummary,
        JSON.stringify(searchTerms),
        language ?? "en",
        guidelineSeed ?? "",
        `prompt-${promptVersion ?? 1}`,
        TRIAL_CRITERION_REFERENCE_CONTRACT,
      ],
      assess: (candidates) =>
        this.assessTrialsWithLlm(
          contextSummary,
          candidates,
          searchTerms,
          language,
          guidelineSeed,
          promptVersion,
          deadlineAt,
        ),
    });
    if (Object.keys(results).some((key) => !requestedKeys.has(key))) {
      throw new Error("trial-assessment-batch-output-key-invalid");
    }
    return results;
  }

  private prepareTrialAssessment(
    trial: TrialAssessmentRequest,
    safeContext: string,
    criteriaLimit: number,
    enhanced: boolean,
    compact: boolean,
  ): PreparedTrialAssessment {
    const label = `Eligibility criteria for ${trial.nctId}`;
    if (!enhanced) {
      return {
        ...trial,
        safeCriteria: truncateWithWarning(
          this.model.logger,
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
    const prepare = (safeCriteria: string): PreparedTrialAssessment => ({
      ...trial,
      safeCriteria,
      ...(compact && {
        criterionCount: indexExplicitRegistryCriteria(safeCriteria).length,
      }),
    });
    const fits = (limit: number) =>
      assessmentBatchFitsEvidencePacket({
        safeContext,
        trials: [prepare(truncateText(trial.eligibilityCriteria, limit))],
      });
    let safeLimit = upperBound;
    if (!fits(upperBound)) {
      let lower = 0;
      let upper = upperBound - 1;
      safeLimit = 0;
      while (lower <= upper) {
        const mid = Math.floor((lower + upper) / 2);
        if (fits(mid)) {
          safeLimit = mid;
          lower = mid + 1;
        } else {
          upper = mid - 1;
        }
      }
    }
    return prepare(
      truncateWithWarning(
        this.model.logger,
        trial.eligibilityCriteria,
        safeLimit,
        label,
      ),
    );
  }

  async assessEligibility(
    patientContext: string,
    trialTitle: string,
    nctId: string,
    eligibilityCriteria: string,
    searchSignals: TrialSearchTerms,
    language?: string,
    guidelineSeed?: string | null,
    promptVersion?: number,
  ): Promise<TrialAssessment> {
    if ((promptVersion ?? 1) >= COMPACT_TRIAL_SCREENING_PROMPT_VERSION) {
      const results = await this.run({
        batch: [{ trialKey: nctId, nctId, trialTitle, eligibilityCriteria }],
        contextSummary: patientContext,
        searchTerms: searchSignals,
        language,
        guidelineSeed,
        promptVersion,
      });
      const result = results[nctId];
      if (!result) throw new Error("trial-assessment-incomplete");
      return result;
    }
    let raw: string | null = null;
    const safeContext = truncateWithWarning(
      this.model.logger,
      patientContext,
      MAX_CONTEXT_CHARS,
      "Patient context (assessEligibility)",
    );
    const safeCriteria = truncateWithWarning(
      this.model.logger,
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
      raw = await generateTrialModelContent(
        this.model,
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
        const decision = normalizeDecision(
          typeof parsed.decision === "string" ? parsed.decision : undefined,
        );
        const rationale =
          typeof parsed.rationale === "string" && parsed.rationale.trim()
            ? parsed.rationale.trim()
            : getMergedDictionary(
                resolveLanguagePreference(language ?? "en", "stored")
                  .effectiveLanguage,
              ).common.aiFallbacks.rationaleUnavailable;

        const matchedCriteria = toStringArray(
          parsed.matched_criteria ?? parsed.matchedCriteria,
        );

        const missing = toStringArray(
          parsed.missing_information ?? parsed.missingInformation,
        );

        const relevanceScore =
          typeof parsed.relevance_score === "number"
            ? parsed.relevance_score
            : typeof parsed.relevanceScore === "number"
              ? parsed.relevanceScore
              : undefined;

        const strictEvidence = (promptVersion ?? 1) >= 2;
        const assessment: TrialAssessment = {
          decision,
          rationale,
          matched_criteria: matchedCriteria,
          missing_information: missing,
          relevanceScore,
          criteria_assessments: normalizeBatchCriteria(
            parsed.criteria_assessments,
            {
              trialKey: nctId,
              nctId,
              trialTitle,
              safeCriteria,
              eligibilityCriteria,
            },
            strictEvidence,
            language,
          ),
          score_breakdown: normalizeScoreBreakdown(
            parsed.score_breakdown,
            strictEvidence,
            new Set(["patient:1", "trial:1"]),
          ),
        };
        return strictEvidence
          ? guardCompactTrialDecision(
              assessment,
              language,
              safeContext,
              eligibilityCriteria,
            )
          : assessment;
      }

      this.model.logger.warn(
        "Eligibility assessment returned no parseable JSON",
        {
          trial: nctId,
          rawLength: raw?.length ?? 0,
        },
      );
    } catch (error) {
      this.model.logger.warn("Eligibility assessment failed", {
        trial: nctId,
        error: error instanceof Error ? error.message : String(error),
      });
      if ((promptVersion ?? 1) >= 2) {
        throw error;
      }
    }

    return {
      decision: "Not Assessed",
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
    deadlineAt?: number,
  ): Promise<Map<string, TrialAssessment>> {
    const results = new Map<string, TrialAssessment>();
    if (trials.length === 0) {
      return results;
    }

    const enhanced = (promptVersion ?? 1) >= 2;
    const safeContext = truncateWithWarning(
      this.model.logger,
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
          deadlineAt,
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
            deadlineAt,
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
    const outcomes = await Promise.allSettled(
      Array.from({ length: concurrency }, () => worker()),
    );
    const rejected = outcomes.find((outcome) => outcome.status === "rejected");
    if (rejected?.status === "rejected") throw rejected.reason;

    return results;
  }

  buildAssessmentBatches(
    trials: TrialAssessmentRequest[],
    context: { safeContext: string; searchSignalText: string },
    promptVersion?: number,
  ): PreparedTrialAssessment[][] {
    const batches: PreparedTrialAssessment[][] = [];
    const enhanced = (promptVersion ?? 1) >= 2;
    const compact =
      (promptVersion ?? 1) >= COMPACT_TRIAL_SCREENING_PROMPT_VERSION;
    const maxTrials = compact
      ? MAX_COMPACT_BATCH_TRIALS
      : ASSESSMENT_BATCH_SIZE;
    const criteriaLimit = enhanced
      ? MAX_ENHANCED_EVIDENCE_SOURCE_CHARS
      : MAX_CRITERIA_CHARS;
    let offset = 0;

    while (offset < trials.length) {
      const batch: PreparedTrialAssessment[] = [];
      let criterionCount = 0;
      let accumulatedChars =
        context.safeContext.length + context.searchSignalText.length;

      while (offset < trials.length && batch.length < maxTrials) {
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
          compact,
        );
        const estimatedChars = (trial.eligibilityCriteria?.length ?? 0) + 500;
        if (
          batch.length > 0 &&
          (enhanced
            ? criterionCount + (preparedTrial.criterionCount ?? 0) >
                MAX_COMPACT_BATCH_CRITERIA ||
              !assessmentBatchFitsEvidencePacket({
                safeContext: context.safeContext,
                trials: [...batch, preparedTrial],
              })
            : accumulatedChars + estimatedChars > TARGET_BATCH_CONTEXT_CHARS)
        ) {
          break;
        }
        batch.push(preparedTrial);
        criterionCount += preparedTrial.criterionCount ?? 0;
        accumulatedChars += estimatedChars;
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
    deadlineAt?: number,
  ): Promise<Map<string, TrialAssessment>> {
    const assertWithinWindow = () => {
      if (deadlineAt !== undefined && Date.now() >= deadlineAt)
        throw new DOMException("Assessment window expired", "TimeoutError");
    };
    assertWithinWindow();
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

    const partition = await assessmentPartition(
      this.model.cache,
      this.model.cacheScope,
      prompt,
    );
    try {
      if (
        batch.length > 1 &&
        (promptVersion ?? 1) >= 2 &&
        (await partition.wasSplit())
      ) {
        throw new DOMException(
          "Resume saved assessment partitions",
          "TimeoutError",
        );
      }
      const raw = await generateTrialModelContent(
        this.model,
        prompt,
        {
          ...assessmentRecovery.assessmentRequestConfig,
          deadlineAt,
          validateResponse: (raw) =>
            parseAssessmentBatchResponse(raw, batch, promptVersion),
        },
        {
          namespace: "trial-matcher:eligibility-batch",
          fingerprintParts: [
            safeContext,
            trialsSection,
            JSON.stringify(batch.map((item) => item.registryVersion ?? "")),
            JSON.stringify(searchSignals),
            guidelineSeed ?? "",
            language ?? "en",
            `prompt-${promptVersion ?? 1}`,
            `schema-${(promptVersion ?? 1) >= 2 ? 2 : 1}`,
            ...(languageInstruction === buildBatchLanguageInstruction(language)
              ? []
              : [languageInstruction]),
            TRIAL_CRITERION_REFERENCE_CONTRACT,
          ],
          ttlSeconds: 60 * 60 * 6, // 6h
        },
      );
      const entries = parseAssessmentBatchResponse(raw, batch, promptVersion);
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
        const trial = batch[trialIndex];
        if (!trial) throw new Error("trial-assessment-incomplete");
        const strictEvidence = (promptVersion ?? 1) >= 2;
        const mapped: TrialAssessment = {
          decision: normalizeDecision(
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
          criteria_assessments: normalizeBatchCriteria(
            entry.criteria_assessments,
            trial,
            strictEvidence,
            language,
          ),
          score_breakdown: normalizeScoreBreakdown(
            entry.score_breakdown,
            strictEvidence,
            new Set(["patient:1", `trial:${trialIndex + 1}`]),
          ),
        };
        results.set(
          trialKeyValue,
          strictEvidence
            ? guardCompactTrialDecision(
                mapped,
                language,
                safeContext,
                trial.eligibilityCriteria,
              )
            : mapped,
        );
      }
    } catch (error) {
      assessmentRecovery.logAssessmentFailure(
        this.model.logger,
        error,
        batch.length,
      );
      if ((promptVersion ?? 1) >= 2) {
        if (batch.length > 1) await partition.remember(error);
        assertWithinWindow();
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
              deadlineAt,
            ),
        );
      }
    }

    const missingEntries = batch.length - results.size;
    if (missingEntries > 0) {
      const filteredSkipped = Object.fromEntries(
        Object.entries(skippedReasons).filter(([, count]) => count > 0),
      );
      this.model.logger.warn(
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
}
