type FetcherState = "idle" | "loading" | "submitting";

export function consumeFetcherDataOnce<T>(
  state: FetcherState,
  data: T | undefined,
  lastDataRef: { current: T | undefined; scope?: string },
  scope?: string,
): T | null {
  if (scope !== undefined && lastDataRef.scope !== scope) {
    lastDataRef.scope = scope;
    lastDataRef.current = data;
    return null;
  }
  if (state !== "idle" || data === undefined) {
    return null;
  }
  if (data === lastDataRef.current) {
    return null;
  }
  lastDataRef.current = data;
  return data;
}
