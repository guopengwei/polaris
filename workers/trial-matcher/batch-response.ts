import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { batchAssessmentResponseSchema } from "./gemini-schemas";
import type { PreparedTrialAssessment } from "./types";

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
