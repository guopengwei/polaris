export const GUIDELINE_MAX_JOB_LATENCY_MS = 600_000;

const GUIDELINE_RETRY_SCHEDULE_SECONDS = [1, 5, 15, 45, 120];

export type GuidelineRetryPlanInput = {
  queuedAt: Date;
  attempts: number;
  maxAttempts: number;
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
  const index = Math.min(
    Math.max(input.attempts - 1, 0),
    GUIDELINE_RETRY_SCHEDULE_SECONDS.length - 1,
  );
  return {
    retry: true,
    delaySeconds: GUIDELINE_RETRY_SCHEDULE_SECONDS[index],
  };
}
