import { GROUNDED_EVIDENCE_FAILURE_CODES } from "./grounded-evidence-error";

// Provider error text can contain arbitrary excerpts. No pattern-based
// redaction or truncation is a safe fallback for this metric.
const allowed = new Set<string>([
  ...GROUNDED_EVIDENCE_FAILURE_CODES,
  "grounding_unavailable",
  "evidence_validation_failed",
  "search_failed",
  "provider_timeout",
  "translation_failed",
]);

export function deepSearchFailureCode(code: string | null | undefined) {
  return code && allowed.has(code) ? code : "search_failed";
}

export class DeepSearchProviderError extends Error {
  readonly retryable: boolean;
  constructor(error: unknown) {
    super("provider_request_failed");
    this.name = "DeepSearchProviderError";
    const status =
      error && typeof error === "object" && "status" in error
        ? error.status
        : undefined;
    const numeric =
      typeof status === "number"
        ? status
        : Number(
            error instanceof Error
              ? error.message.match(/(?:\(|\s)([1-5]\d{2})(?:\)|\s)/)?.[1]
              : undefined,
          );
    this.retryable =
      error instanceof TypeError ||
      (numeric >= 500 && numeric < 600) ||
      [408, 429, 499].includes(numeric);
  }
}
