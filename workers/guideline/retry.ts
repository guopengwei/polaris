import { getGovernedRetryDelaySeconds } from "../shared/retry-policy";

export const GUIDELINE_MAX_JOB_LATENCY_MS = 600_000;

export class GuidelineStructuredOutputError extends Error {
  override readonly name = "GuidelineStructuredOutputError";
}

export type GuidelineRecommendationFailureCode =
  | "guideline_recommendation_provider_error"
  | "guideline_recommendation_incomplete"
  | "guideline_recommendation_unparseable"
  | "guideline_recommendation_invalid_output"
  | "guideline_recommendation_not_applicable";

export class GuidelineRecommendationError extends Error {
  override readonly name = "GuidelineRecommendationError";

  constructor(
    readonly code: GuidelineRecommendationFailureCode,
    readonly retryable: boolean,
    options?: ErrorOptions,
  ) {
    super(code, options);
  }
}

export function isGuidelineRecommendationNoResult(
  error: Error,
): error is GuidelineRecommendationError {
  return (
    error instanceof GuidelineRecommendationError &&
    error.code === "guideline_recommendation_not_applicable"
  );
}

export type GuidelineRetryPlanInput = {
  queuedAt: Date;
  attempts: number;
  maxAttempts: number;
  error?: Error;
  nowMs?: number;
};

export function computeGuidelineRetryPlan(input: GuidelineRetryPlanInput): {
  retry: boolean;
  delaySeconds?: number;
} {
  if (input.error instanceof GuidelineStructuredOutputError) {
    return { retry: false };
  }
  if (
    input.error instanceof GuidelineRecommendationError &&
    !input.error.retryable
  ) {
    return { retry: false };
  }
  const nowMs = input.nowMs ?? Date.now();
  const ageMs = nowMs - input.queuedAt.getTime();
  if (ageMs >= GUIDELINE_MAX_JOB_LATENCY_MS) {
    return { retry: false };
  }
  if (input.attempts >= input.maxAttempts) {
    return { retry: false };
  }
  return {
    retry: true,
    delaySeconds: getGovernedRetryDelaySeconds(input.attempts, input.error),
  };
}
