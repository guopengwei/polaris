export type ProviderDiagnostics = {
  httpStatus: number | null;
  providerErrorCode: string | null;
  timeoutStage: string | null;
  model: string;
  requestId: string | null;
  retryAfterMs: number | null;
};
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}
function safeIdentifier(value: unknown) {
  return typeof value === "string" && /^[a-zA-Z0-9_.:/-]{1,150}$/u.test(value)
    ? value
    : null;
}
/** Deliberately excludes provider messages, prompts, responses and headers. */
export function providerDiagnostics(
  error: unknown,
  model: string,
  stage: string,
): ProviderDiagnostics {
  let value = record(error);
  for (let depth = 0; depth < 4 && value.cause; depth++)
    value = record(value.cause);
  let provider: Record<string, unknown> = record(value.error);
  if (typeof value.message === "string") {
    try {
      provider = record(record(JSON.parse(value.message)).error);
    } catch {
      /* No raw message is retained. */
    }
  }
  const status = value.status ?? value.statusCode ?? provider.code;
  const headers = value.headers instanceof Headers ? value.headers : null;
  const retryHeader = headers?.get("retry-after");
  let retryAfterMs = retryHeader
    ? /^\d+$/u.test(retryHeader)
      ? Number(retryHeader) * 1000
      : Math.max(0, new Date(retryHeader).getTime() - Date.now())
    : null;
  const details = Array.isArray(provider.details) ? provider.details : [];
  for (const detail of details) {
    const delay = record(detail).retryDelay;
    if (typeof delay === "string" && /^\d+(?:\.\d+)?s$/u.test(delay))
      retryAfterMs = Math.max(
        retryAfterMs ?? 0,
        Number(delay.slice(0, -1)) * 1000,
      );
  }
  return {
    httpStatus:
      typeof status === "number" && status >= 100 && status <= 599
        ? status
        : null,
    providerErrorCode: safeIdentifier(provider.status ?? value.code),
    timeoutStage:
      value.name === "AbortError" || value.name === "TimeoutError"
        ? stage
        : null,
    model,
    requestId: safeIdentifier(
      value.requestId ??
        headers?.get("x-request-id") ??
        headers?.get("x-goog-request-id"),
    ),
    retryAfterMs:
      retryAfterMs !== null && Number.isFinite(retryAfterMs)
        ? Math.ceil(retryAfterMs)
        : null,
  };
}
