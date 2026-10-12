import {
  type EncryptedLlmCache,
  hashFingerprint,
} from "@workers/shared/llm-cache";
import { trialAssessmentSchema } from "./checkpoint";
import { SEARCH_MODEL } from "./constants";
import type { TrialAssessment, TrialAssessmentRequest } from "./types";

// Cache validated findings with stable evidence references, never batch positions.
const namespace = "trial-matcher:validated-candidate-v1";
function inBatch(value: TrialAssessment, index: number): TrialAssessment {
  return {
    ...value,
    score_breakdown: value.score_breakdown?.map((factor) => ({
      ...factor,
      evidence_refs: factor.evidence_refs.map((ref) =>
        ref === "trial:1" ? `trial:${index + 1}` : ref,
      ),
    })),
  };
}

export async function assessWithCandidateCache(input: {
  cache?: Pick<EncryptedLlmCache, "read" | "write">;
  scope?: string;
  batch: TrialAssessmentRequest[];
  context: string[];
  assess: (
    batch: TrialAssessmentRequest[],
  ) => Promise<Map<string, TrialAssessment>>;
}): Promise<Record<string, TrialAssessment>> {
  if (!input.cache || !input.scope)
    return Object.fromEntries(await input.assess(input.batch));
  const cache = input.cache;
  const output: Record<string, TrialAssessment> = {};
  const missing: TrialAssessmentRequest[] = [];
  const fingerprints = new Map<string, string>();
  for (const trial of input.batch) {
    const fingerprint = await hashFingerprint([
      input.scope,
      SEARCH_MODEL,
      ...input.context,
      trial.nctId,
      trial.trialTitle,
      trial.eligibilityCriteria,
      trial.registryVersion ?? "",
    ]);
    fingerprints.set(trial.trialKey, fingerprint);
    try {
      const hit = await cache.read(namespace, fingerprint);
      if (hit) {
        const parsed = trialAssessmentSchema.parse(JSON.parse(hit.response));
        const refs =
          parsed.score_breakdown?.flatMap((factor) => factor.evidence_refs) ??
          [];
        if (refs.some((ref) => ref !== "patient:1" && ref !== "trial:1"))
          throw new Error("invalid-cache-reference");
        if (
          parsed.criteria_assessments?.some((finding) =>
            finding.patient_evidence_refs.some((ref) => ref !== "patient:1"),
          )
        )
          throw new Error("invalid-cache-reference");
        output[trial.trialKey] = inBatch(parsed, input.batch.indexOf(trial));
        continue;
      }
    } catch {
      /* Invalid/unavailable cache is a miss, never an assessment. */
    }
    missing.push(trial);
  }
  if (missing.length) {
    const assessed = await input.assess(missing);
    for (const trial of missing) {
      const value = assessed.get(trial.trialKey);
      if (!value) throw new Error("trial-candidate-cache-incomplete");
      // Each criterion belongs to this candidate. Its registry reference is
      // normalized before storage; request-local trial:N IDs must not escape.
      const normalized = trialAssessmentSchema.parse({
        ...value,
        score_breakdown: value.score_breakdown?.map((factor) => ({
          ...factor,
          evidence_refs: factor.evidence_refs.map((ref) =>
            /^trial:\d+$/u.test(ref) ? "trial:1" : ref,
          ),
        })),
      });
      output[trial.trialKey] = inBatch(normalized, input.batch.indexOf(trial));
      try {
        await cache.write({
          namespace,
          fingerprint: fingerprints.get(trial.trialKey)!,
          response: JSON.stringify(normalized),
          ttlSeconds: 6 * 60 * 60,
        });
      } catch {
        /* Caching is optional; validated output remains usable. */
      }
    }
  }
  return output;
}
