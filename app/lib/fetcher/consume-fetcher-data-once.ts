type FetcherState = "idle" | "loading" | "submitting";

export function consumeFetcherDataOnce<T>(
  state: FetcherState,
  data: T | undefined,
  lastDataRef: { current: T | undefined },
): T | null {
  if (state !== "idle" || data === undefined) {
    return null;
  }
  if (data === lastDataRef.current) {
    return null;
  }
  lastDataRef.current = data;
  return data;
}
