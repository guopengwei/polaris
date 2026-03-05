/**
 * Retry utility for transient D1 database errors
 * Cloudflare basic plan doesn't support transactions, so we use retry logic
 * to handle transient failures.
 */

type RetryOptions = {
  maxAttempts?: number;
  delayMs?: number;
  backoffMultiplier?: number;
  maxDelayMs?: number;
};

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  delayMs: 100,
  backoffMultiplier: 2,
  maxDelayMs: 2000,
};

/**
 * Check if an error is a transient D1 error that should be retried
 */
function isTransientD1Error(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  const cause = getCauseMessage(error)?.toLowerCase() ?? "";

  // Common transient D1 errors
  const transientPatterns = [
    "timeout",
    "timed out",
    "connection",
    "network",
    "unavailable",
    "overloaded",
    "rate limit",
    "too many requests",
    "database is locked",
    "database locked",
    "busy",
  ];

  return transientPatterns.some(
    (pattern) => message.includes(pattern) || cause.includes(pattern),
  );
}

/**
 * Extract cause message from error chain
 */
function getCauseMessage(error: Error): string | undefined {
  if (error.cause instanceof Error) {
    return error.cause.message;
  }
  if (typeof error.cause === "string") {
    return error.cause;
  }
  return undefined;
}

/**
 * Get full error details including cause chain
 */
export function getFullErrorDetails(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }

  const parts = [error.message];
  let current: Error | undefined = error;

  while (current?.cause) {
    if (current.cause instanceof Error) {
      parts.push(`Caused by: ${current.cause.message}`);
      current = current.cause;
    } else if (typeof current.cause === "string") {
      parts.push(`Caused by: ${current.cause}`);
      break;
    } else {
      parts.push(`Caused by: ${String(current.cause)}`);
      break;
    }
  }

  if (error.stack) {
    parts.push(`Stack: ${error.stack}`);
  }

  return parts.join("\n");
}

/**
 * Retry a database operation with exponential backoff
 */
export async function retryDbOperation<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: unknown;
  let delay = opts.delayMs;

  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      // Don't retry if it's not a transient error
      if (!isTransientD1Error(error)) {
        throw error;
      }

      // Don't retry on last attempt
      if (attempt === opts.maxAttempts) {
        break;
      }

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, delay));

      // Exponential backoff
      delay = Math.min(delay * opts.backoffMultiplier, opts.maxDelayMs);
    }
  }

  // All retries exhausted
  throw lastError;
}
