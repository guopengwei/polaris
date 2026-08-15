import { getGovernedRetryDelaySeconds } from "../shared/retry-policy";

export const GUIDELINE_MAX_JOB_LATENCY_MS = 600_000;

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
