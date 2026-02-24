import { useEffect } from "react";

type TimeLike = string | number | Date | null | undefined;

type Options<T> = {
  pendingItems: readonly T[];
  poll: () => void;
  isEnabled?: boolean;
  getQueuedAt?: (item: T) => TimeLike;
  thresholds?: {
    shortMs?: number;
    mediumMs?: number;
  };
  intervals?: {
    shortMs?: number;
    mediumMs?: number;
    longMs?: number;
  };
};

// Shared adaptive polling helper used by dashboard pages with queue-backed jobs.
export function useAdaptivePolling<T>({
  pendingItems,
  poll,
  isEnabled = true,
  getQueuedAt,
  thresholds,
  intervals,
}: Options<T>) {
  const shortThresholdMs = thresholds?.shortMs ?? 30_000;
  const mediumThresholdMs = thresholds?.mediumMs ?? 90_000;
  const shortIntervalMs = intervals?.shortMs ?? 2_000;
  const mediumIntervalMs = intervals?.mediumMs ?? 4_000;
  const longIntervalMs = intervals?.longMs ?? 8_000;

  useEffect(() => {
    if (!isEnabled || pendingItems.length === 0) return;

    const now = Date.now();
    const durations = pendingItems
      .map((item) => {
        const queuedAt = (
          getQueuedAt ??
          ((value: unknown) =>
            (value as { queuedAt?: TimeLike } | null)?.queuedAt)
        )(item);
        if (!queuedAt) return null;
        const timestamp = new Date(queuedAt).getTime();
        return Number.isFinite(timestamp) ? now - timestamp : null;
      })
      .filter((value): value is number => value !== null);

    if (durations.length === 0) return;

    const longestRunningMs = Math.max(...durations);
    const interval =
      longestRunningMs < shortThresholdMs
        ? shortIntervalMs
        : longestRunningMs < mediumThresholdMs
          ? mediumIntervalMs
          : longIntervalMs;

    let timer: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (timer || document.hidden) {
        return;
      }

      timer = setInterval(() => {
        if (!isEnabled || document.hidden) return;
        poll();
      }, interval);
    };

    const stop = () => {
      if (!timer) {
        return;
      }
      clearInterval(timer);
      timer = null;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
        return;
      }
      poll();
      start();
    };

    start();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [
    getQueuedAt,
    isEnabled,
    longIntervalMs,
    mediumIntervalMs,
    mediumThresholdMs,
    pendingItems,
    poll,
    shortIntervalMs,
    shortThresholdMs,
  ]);
}
