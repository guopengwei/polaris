import { COMPACT_TRIAL_SCREENING_PROMPT_VERSION } from "~/lib/analysis-report/versioning";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type { DECISION_ORDER } from "./constants";
import {
  indexExplicitRegistryCriteria,
  normalizeRegistryCriterionText,
} from "./criteria";
import {
  batchAssessmentResponseSchema,
  compactTrialReviewSchema,
} from "./gemini-schemas";
import type { PreparedTrialAssessment, TrialAssessment } from "./types";

export class TrialAssessmentOutputError extends Error {
  constructor(
    readonly failureCode:
      | "assessment_invalid_json"
      | "assessment_missing_trials",
  ) {
    super(
      failureCode === "assessment_missing_trials"
        ? "Enhanced trial output omitted one or more requested trials"
        : "Enhanced trial output is not a valid assessment response",
    );
    this.name = "TrialAssessmentOutputError";
  }
}

/** Check the complete response before it can be reused by another attempt. */
export function parseAssessmentBatchResponse(
  raw: string,
  batch: Pick<
    PreparedTrialAssessment,
    "trialKey" | "nctId" | "criterionCount"
  >[],
  promptVersion = 1,
): Record<string, unknown>[] {
  const enhanced = promptVersion >= 2;
  const parsed = batchAssessmentResponseSchema.safeParse(parseGeminiJson(raw));
  if (!parsed.success) {
    if (enhanced)
      throw new TrialAssessmentOutputError("assessment_invalid_json");
    return [];
  }
  const entries = Array.isArray(parsed.data) ? parsed.data : [parsed.data];
  if (!enhanced) return entries;

  const expected = new Map(batch.map((trial) => [trial.trialKey, trial]));
  const seen = new Set<string>();
  for (const entry of entries) {
    const key =
      typeof entry.trialKey === "string" && entry.trialKey.trim()
        ? entry.trialKey.trim()
        : typeof entry.key === "string"
          ? entry.key.trim()
          : "";
    const trial = expected.get(key);
    if (
      !trial ||
      seen.has(key) ||
      (typeof entry.nctId === "string" &&
        entry.nctId.toUpperCase() !== trial.nctId.toUpperCase())
    ) {
      throw new TrialAssessmentOutputError("assessment_missing_trials");
    }
    if (promptVersion >= COMPACT_TRIAL_SCREENING_PROMPT_VERSION) {
      const review = compactTrialReviewSchema.safeParse(entry);
      if (
        !review.success ||
        review.data.reviewed_criteria_count !== trial.criterionCount
      )
        throw new TrialAssessmentOutputError("assessment_invalid_json");
      const ids = review.data.criteria_assessments.map((f) =>
        Number(f.criterion_id.slice("criterion:".length)),
      );
      if (
        new Set(ids).size !== ids.length ||
        ids.some((id) => id > review.data.reviewed_criteria_count)
      )
        throw new TrialAssessmentOutputError("assessment_invalid_json");
    }
    seen.add(key);
  }
  if (seen.size !== batch.length) {
    throw new TrialAssessmentOutputError("assessment_missing_trials");
  }
  return entries;
}

export function normalizeDecision(
  decision: string | undefined,
): keyof typeof DECISION_ORDER {
  if (!decision) return "Unknown";
  const normalized = decision.trim().toLowerCase();
  if (normalized.includes("likely eligible")) return "Potential Fit";
  if (normalized.includes("potential")) return "Potential Fit";
  if (normalized.includes("more information")) return "More Information Needed";
  if (normalized.includes("ineligible")) return "Likely Ineligible";
  if (normalized.includes("not assessed")) return "Not Assessed";
  return "Unknown";
}

/** Require a verified criterion with the right polarity for a directional screening result. */
export function guardCompactTrialDecision(
  assessment: TrialAssessment,
  language?: string,
): TrialAssessment {
  const findings = assessment.criteria_assessments ?? [];
  const hasConflict = findings.some(
    (f) =>
      (f.criterion_kind === "inclusion" && f.result === "not_met") ||
      (f.criterion_kind === "exclusion" && f.result === "met"),
  );
  const incomplete = findings.some(
    (f) => !f.criterion_kind || f.result === "unclear",
  );
  const hasSupport = findings.some(
    (f) => f.criterion_kind === "inclusion" && f.result === "met",
  );
  if (
    (assessment.decision === "Potential Fit" &&
      (incomplete || !hasSupport || hasConflict)) ||
    (assessment.decision === "Likely Ineligible" && !hasConflict)
  ) {
    const copy = getMergedDictionary(
      resolveLanguagePreference(language ?? "en", "stored").effectiveLanguage,
    ).common.aiFallbacks;
    return {
      ...assessment,
      decision: "More Information Needed",
      rationale: copy.manualReviewRequired,
      matched_criteria: [],
      relevanceScore: undefined,
      score_breakdown: [],
    };
  }
  return assessment;
}

export function toStringArray(value: unknown): string[] {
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

export function normalizeCriteriaAssessments(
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
  // Text-only findings cannot identify a repeated line. Require an ID.
  for (const criterion of registryCriterionRecords) {
    if (
      registryCriteriaByText.get(criterion.normalizedText)?.id !== criterion.id
    )
      registryCriteriaByText.delete(criterion.normalizedText);
  }
  const assessedCriterionIds = new Set<string>();

  const normalized = value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") {
      throw new Error("Trial criterion assessment must be an object");
    }
    const record = entry as Record<string, unknown>;
    const suppliedCriterion =
      typeof record.criterion === "string" ? record.criterion.trim() : "";
    const criterionId =
      typeof record.criterion_id === "string" ? record.criterion_id.trim() : "";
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
        throw new Error("Trial criterion is not present in registry evidence");
      }
    }
    const evidenceRefs = toStringArray(record.patient_evidence_refs);
    if (
      evidenceRefs.some((reference) => !allowedPatientReferences.has(reference))
    ) {
      throw new Error("Trial criterion uses an unknown patient source ID");
    }
    const missingInformation = toStringArray(record.missing_information);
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

export function normalizeBatchCriteria(
  value: unknown,
  trial: PreparedTrialAssessment,
  strict: boolean,
  language?: string,
) {
  const refs = new Set(["patient:1"]);
  if (!strict || trial.safeCriteria === trial.eligibilityCriteria) {
    return trial.criterionCount === 0
      ? []
      : normalizeCriteriaAssessments(
          value,
          strict,
          refs,
          trial.safeCriteria,
          language,
        );
  }
  // A bounded packet can omit the middle of a long registry entry. Only an exact
  // criterion with the same inclusion/exclusion meaning can transfer to the full checklist.
  const visible =
    trial.criterionCount === 0
      ? []
      : normalizeCriteriaAssessments(
          value,
          true,
          refs,
          trial.safeCriteria,
          language,
        );
  const full = indexExplicitRegistryCriteria(trial.eligibilityCriteria);
  if (!full.length) return [];
  const originals = new Map(
    full.map((criterion) => [criterion.normalizedText, criterion]),
  );
  for (const criterion of full) {
    if (originals.get(criterion.normalizedText)?.id !== criterion.id)
      originals.delete(criterion.normalizedText);
  }
  const supported = visible.flatMap((finding) => {
    const original = originals.get(
      normalizeRegistryCriterionText(finding.criterion),
    );
    return original &&
      original.kind === finding.criterion_kind &&
      finding.result !== "unclear"
      ? [{ ...finding, criterion_id: original.id }]
      : [];
  });
  return normalizeCriteriaAssessments(
    supported,
    true,
    refs,
    trial.eligibilityCriteria,
    language,
  );
}

export function normalizeScoreBreakdown(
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
    const evidenceRefs = toStringArray(record.evidence_refs);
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
