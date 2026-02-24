import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFetcher } from "react-router";

type TimeLike = string | number | Date | null | undefined;

type PollingOptions<TData, TPending> = {
  url: string | null;
  isEnabled?: boolean;
  onData?: (data: TData) => void;
  pendingItems?: readonly TPending[];
  getQueuedAt?: (item: TPending) => TimeLike;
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

export function useTargetedPolling<TData, TPending = unknown>({
  url,
  isEnabled = true,
  onData,
  pendingItems = [],
  getQueuedAt,
  thresholds,
  intervals,
}: PollingOptions<TData, TPending>) {
  const fetcher = useFetcher<TData>();
  const onDataRef = useRef(onData);
  onDataRef.current = onData;
  const shortThresholdMs = thresholds?.shortMs ?? 30_000;
  const mediumThresholdMs = thresholds?.mediumMs ?? 90_000;
  const shortIntervalMs = intervals?.shortMs ?? 2_000;
  const mediumIntervalMs = intervals?.mediumMs ?? 4_000;
  const longIntervalMs = intervals?.longMs ?? 8_000;

  const intervalMs = useMemo(() => {
    if (pendingItems.length === 0) {
      return longIntervalMs;
    }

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

    if (durations.length === 0) {
      return mediumIntervalMs;
    }

    const longestRunningMs = Math.max(...durations);
    if (longestRunningMs < shortThresholdMs) {
      return shortIntervalMs;
    }
    if (longestRunningMs < mediumThresholdMs) {
      return mediumIntervalMs;
    }
    return longIntervalMs;
  }, [
    getQueuedAt,
    longIntervalMs,
    mediumIntervalMs,
    mediumThresholdMs,
    pendingItems,
    shortIntervalMs,
    shortThresholdMs,
  ]);

  const poll = useCallback(() => {
    if (!url || !isEnabled || document.hidden) {
      return;
    }
    if (fetcher.state !== "idle") {
      return;
    }
    fetcher.load(url);
  }, [fetcher, isEnabled, url]);

  useEffect(() => {
    if (!isEnabled || !url) return;

    let timer: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (timer || document.hidden) {
        return;
      }
      timer = setInterval(() => {
        poll();
      }, intervalMs);
    };

    const stop = () => {
      if (!timer) return;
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

    poll();
    start();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [intervalMs, isEnabled, poll, url]);

  useEffect(() => {
    if (fetcher.state !== "idle" || fetcher.data === undefined) {
      return;
    }
    onDataRef.current?.(fetcher.data as TData);
  }, [fetcher.data, fetcher.state]);

  return fetcher;
}
