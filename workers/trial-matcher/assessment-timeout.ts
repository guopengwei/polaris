import type { WorkerLogger } from "@workers/shared/logger";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import { TrialAssessmentOutputError } from "./batch-response";
import { SEARCH_MODEL } from "./constants";

export const assessmentRequestConfig = {
  maxTokens: 65536,
  responseMimeType: "application/json",
  timeoutMs: 45_000,
};

/** Reduce work per request only for timeouts; preserve all evidence and validation. */
export async function recoverTimedOutAssessment<T, R>(
  error: unknown,
  batch: T[],
  assess: (subset: T[]) => Promise<Map<string, R>>,
): Promise<Map<string, R>> {
  const diagnostic = providerDiagnostics(error, SEARCH_MODEL, "assess");
  const timedOut =
    diagnostic.timeoutStage !== null ||
    [408, 504, 524].includes(diagnostic.httpStatus ?? 0);
  if (!timedOut || batch.length < 2) throw error;

  // Sequential halves avoid increasing provider pressure. Each successful half
  // uses the normal validated cache, so a later queue attempt can reuse it.
  const midpoint = Math.ceil(batch.length / 2);
  const left = await assess(batch.slice(0, midpoint));
  const right = await assess(batch.slice(midpoint));
  return new Map([...left, ...right]);
}

export function logAssessmentFailure(
  logger: WorkerLogger,
  error: unknown,
  batchSize: number,
) {
  logger.error("Failed to assess trial batch with LLM", {
    ...providerDiagnostics(error, SEARCH_MODEL, "assess"),
    batchSize,
    failureCode:
      error instanceof TrialAssessmentOutputError
        ? error.failureCode
        : "assessment_model_failed",
  });
}
