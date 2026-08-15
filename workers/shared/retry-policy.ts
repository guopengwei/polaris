const GOVERNED_RETRY_SCHEDULE_SECONDS = [15, 60] as const;
const MAX_PROVIDER_RETRY_HINT_SECONDS = 5 * 60;

function parseProviderRetryHintSeconds(
  error: Error | undefined,
): number | null {
  if (!error) return null;
  const match = error.message.match(
    /retry(?:[-_ ]?(?:after|delay)|\s+in)?[^0-9]{0,12}(\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|secs?|seconds?|m|mins?|minutes?)?/iu,
  );
  if (!match?.[1]) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  const unit = match[2]?.toLowerCase() ?? "s";
  const seconds = unit.startsWith("ms")
    ? value / 1000
    : unit.startsWith("m")
      ? value * 60
      : value;
  return Math.min(MAX_PROVIDER_RETRY_HINT_SECONDS, Math.ceil(seconds));
}

export function getGovernedRetryDelaySeconds(
  attempts: number,
  error?: Error,
): number {
  const baseDelay =
    GOVERNED_RETRY_SCHEDULE_SECONDS[
      Math.min(
        Math.max(attempts - 1, 0),
        GOVERNED_RETRY_SCHEDULE_SECONDS.length - 1,
      )
    ] ?? 60;
  return Math.max(baseDelay, parseProviderRetryHintSeconds(error) ?? 0);
}
