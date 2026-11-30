import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type { DECISION_ORDER } from "./constants";
import {
  indexExplicitRegistryCriteria,
  normalizeRegistryCriterionText,
} from "./criteria";
import { batchAssessmentResponseSchema } from "./gemini-schemas";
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
  batch: Pick<PreparedTrialAssessment, "trialKey" | "nctId">[],
  enhanced: boolean,
): Record<string, unknown>[] {
  const parsed = batchAssessmentResponseSchema.safeParse(parseGeminiJson(raw));
  if (!parsed.success) {
    if (enhanced)
      throw new TrialAssessmentOutputError("assessment_invalid_json");
    return [];
  }
  const entries = Array.isArray(parsed.data) ? parsed.data : [parsed.data];
  if (!enhanced) return entries;

  const expected = new Map(
    batch.map((trial) => [trial.trialKey, trial.nctId.toUpperCase()]),
  );
  const seen = new Set<string>();
  for (const entry of entries) {
    const key =
      typeof entry.trialKey === "string" && entry.trialKey.trim()
        ? entry.trialKey.trim()
        : typeof entry.key === "string"
          ? entry.key.trim()
          : "";
    const nctId = expected.get(key);
    if (
      !nctId ||
      seen.has(key) ||
      (typeof entry.nctId === "string" && entry.nctId.toUpperCase() !== nctId)
    ) {
      throw new TrialAssessmentOutputError("assessment_missing_trials");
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
