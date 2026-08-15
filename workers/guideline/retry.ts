import { getGovernedRetryDelaySeconds } from "../shared/retry-policy";

export const GUIDELINE_MAX_JOB_LATENCY_MS = 600_000;

export class GuidelineStructuredOutputError extends Error {
  override readonly name = "GuidelineStructuredOutputError";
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
