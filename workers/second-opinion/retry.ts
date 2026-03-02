export const MAX_JOB_LATENCY_MS = 600_000; // 10 minutes to cover queue delays
export const RETRY_SCHEDULE_SECONDS = [1, 5, 15, 45, 120] as const;
export const SECOND_OPINION_MAX_ATTEMPTS = 5;

export type SecondOpinionRetryPlanInput = {
  queuedAt: Date;
  attempts: number;
  messageAttempts?: number;
  maxAttempts: number;
  error?: Error;
  nowMs?: number;
};

export function computeSecondOpinionRetryPlan(
  input: SecondOpinionRetryPlanInput,
): {
  retry: boolean;
  delaySeconds?: number;
} {
  if (input.error && isPermanentSecondOpinionError(input.error)) {
    return { retry: false };
  }

  const nowMs = input.nowMs ?? Date.now();
  const ageMs = nowMs - input.queuedAt.getTime();
  if (ageMs >= MAX_JOB_LATENCY_MS) {
    return { retry: false };
  }

  const effectiveAttempts = Math.max(
    input.attempts,
    input.messageAttempts ?? 0,
  );
  if (effectiveAttempts >= input.maxAttempts) {
    return { retry: false };
  }

  const index = Math.min(
    Math.max(effectiveAttempts - 1, 0),
    RETRY_SCHEDULE_SECONDS.length - 1,
  );

  return {
    retry: true,
    delaySeconds: RETRY_SCHEDULE_SECONDS[index],
  };
}

export function isPermanentSecondOpinionError(error: Error): boolean {
  const message = (error?.message ?? "").toLowerCase();
  return (
    message.includes("invalid_argument") ||
    message.includes("tool use with a response mime type") ||
    message.includes("response mime type") ||
    message.includes("responsemimetype")
  );
}
