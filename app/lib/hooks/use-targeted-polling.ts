import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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

type PollingState = "idle" | "loading";

type TargetedPollingResult<TData> = {
  data: TData | undefined;
  state: PollingState;
  load: (href?: string) => void;
};

export function useTargetedPolling<TData, TPending = unknown>({
  url,
  isEnabled = true,
  onData,
  pendingItems = [],
  getQueuedAt,
  thresholds,
  intervals,
}: PollingOptions<TData, TPending>): TargetedPollingResult<TData> {
  const [data, setData] = useState<TData | undefined>();
  const [state, setState] = useState<PollingState>("idle");
  const onDataRef = useRef(onData);
  onDataRef.current = onData;
  const stateRef = useRef<PollingState>("idle");
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const requestUrlRef = useRef<string | null>(null);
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

  const poll = useCallback(
    (href?: string) => {
      const requestUrl = href ?? url;
      if (
        !requestUrl ||
        !isEnabled ||
        (typeof document !== "undefined" && document.hidden)
      ) {
        return;
      }
      if (stateRef.current !== "idle") {
        if (requestUrlRef.current === requestUrl) return;
        abortRef.current?.abort();
      }
      requestUrlRef.current = requestUrl;

      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      const controller = new AbortController();
      abortRef.current = controller;
      stateRef.current = "loading";
      setState("loading");

      fetch(requestUrl, {
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            return undefined;
          }
          return (await response.json()) as TData;
        })
        .then((payload) => {
          if (
            requestIdRef.current !== requestId ||
            controller.signal.aborted ||
            payload === undefined
          ) {
            return;
          }
          setData(payload);
          onDataRef.current?.(payload);
        })
        .catch(() => {
          // Polling is advisory UI state. A transient failure should not
          // replace the page with a route error boundary.
        })
        .finally(() => {
          if (requestIdRef.current !== requestId) {
            return;
          }
          stateRef.current = "idle";
          setState("idle");
          if (abortRef.current === controller) {
            abortRef.current = null;
          }
        });
    },
    [isEnabled, url],
  );

  useEffect(() => {
    setData(undefined);
    setState("idle");
    stateRef.current = "idle";
    return () => {
      requestIdRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      requestUrlRef.current = null;
      stateRef.current = "idle";
    };
  }, [url, isEnabled]);

  useEffect(() => {
    if (!isEnabled || !url) {
      return;
    }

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

  return useMemo(
    () => ({
      data,
      state,
      load: poll,
    }),
    [data, poll, state],
  );
}
