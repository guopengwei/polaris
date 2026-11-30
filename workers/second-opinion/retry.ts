import type { SecondOpinionPayloadFailureCode } from "~/lib/second-opinion/contract";
import { getGovernedRetryDelaySeconds } from "../shared/retry-policy";

export type SecondOpinionOutputFailureCode = SecondOpinionPayloadFailureCode;

export class SecondOpinionOutputValidationError extends Error {
  override readonly name = "SecondOpinionOutputValidationError";

  constructor(readonly code: SecondOpinionOutputFailureCode) {
    super(
      "Second-opinion generation returned malformed or incomplete output " +
        `(second_opinion_output_invalid:${code})`,
    );
  }
}

export const MAX_JOB_LATENCY_MS = 600_000; // 10 minutes to cover queue delays
export const RETRY_SCHEDULE_SECONDS = [15, 60] as const;
export const SECOND_OPINION_MAX_ATTEMPTS = 3;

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

  return {
    retry: true,
    delaySeconds: getGovernedRetryDelaySeconds(effectiveAttempts, input.error),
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
