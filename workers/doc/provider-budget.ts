export function requestBudget(stages?: { deadline: number }) {
  if (!stages) return {};
  const timeout = stages.deadline - Date.now();
  if (timeout < 1000) throw new Error("document_deadline_exhausted");
  return {
    abortSignal: AbortSignal.timeout(timeout),
    httpOptions: { timeout, retryOptions: { attempts: 1 } },
  };
}

export function isRetryable(error: unknown) {
  const status = extractStatus(error);
  if (status === 429 || status === 408) {
    return true;
  }
  if (typeof status === "number" && status >= 500) {
    return true;
  }
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (message.includes("timeout") || message.includes("network")) {
      return true;
    }
  }
  return false;
}

export function extractStatus(error: unknown): number | undefined {
  if (typeof error === "object" && error && "status" in error) {
    const value = (error as { status?: number }).status;
    if (typeof value === "number") return value;
  }
  if (
    typeof error === "object" &&
    error &&
    "cause" in error &&
    typeof (error as { cause?: { status?: number } }).cause === "object"
  ) {
    const cause = (error as { cause?: { status?: number } }).cause;
    if (cause && typeof cause.status === "number") {
      return cause.status;
    }
  }
  return undefined;
}

export function computeRetryDelay(
  baseMs: number,
  attempt: number,
  maxMs: number,
) {
  const jitter = Math.random() * 400;
  return Math.min(maxMs, baseMs * 2 ** (attempt - 1) + jitter);
}

export function createAbortController(timeoutMs: number) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const cancel = () => clearTimeout(timeoutId);
  return { controller, cancel };
}

export function isAbortError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === "object" && "name" in (error as { name?: unknown })) {
    return (error as { name?: unknown }).name === "AbortError";
  }
  return false;
}
