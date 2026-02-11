import { useCallback, useEffect, useRef } from "react";
import { useRevalidator } from "react-router";

const DEFAULT_INTERVAL = 20_000;

/**
 * Polls `/api/messages?poll=true&since=<ts>` at a fixed interval.
 * Triggers a full revalidation only when the server reports updated threads.
 * Pauses automatically when the tab is hidden.
 */
export function useMessagePolling(interval = DEFAULT_INTERVAL): {
  hasUpdates: boolean;
} {
  const revalidator = useRevalidator();
  const lastKnownRef = useRef<string>(new Date().toISOString());
  const hasUpdatesRef = useRef(false);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/messages?poll=true&since=${encodeURIComponent(lastKnownRef.current)}`,
      );
      if (!res.ok) return;

      const body = (await res.json()) as {
        updatedThreadIds?: string[];
        totalUnread?: number;
      };

      if (body.updatedThreadIds && body.updatedThreadIds.length > 0) {
        hasUpdatesRef.current = true;
        lastKnownRef.current = new Date().toISOString();
        revalidator.revalidate();
      }
    } catch {
      // Silently ignore network errors during polling
    }
  }, [revalidator]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (!timer) {
        timer = setInterval(poll, interval);
      }
    };

    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Poll immediately when tab becomes visible, then resume interval
        poll();
        start();
      } else {
        stop();
      }
    };

    start();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [poll, interval]);

  return { hasUpdates: hasUpdatesRef.current };
}
