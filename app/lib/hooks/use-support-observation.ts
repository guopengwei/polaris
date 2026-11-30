import { useEffect, useRef } from "react";
import { useForegroundTask } from "./use-foreground-task";

export function useSupportObservation(
  url: string,
  signature: string,
  intervalMs: number,
  onChange: () => Promise<void>,
) {
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), [url, signature]);
  useForegroundTask({
    scope: url,
    intervalMs,
    requireOnline: true,
    runOnResume: true,
    intervalFrom: "finish",
    run: async () => {
      const controller = new AbortController();
      request.current = controller;
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (controller.signal.aborted) return;
        if (
          response.status === 403 ||
          response.status === 404 ||
          response.status === 401 ||
          response.redirected
        ) {
          await onChange();
          return;
        }
        if (!response.ok) return;
        const observed = (await response.json()) as { signature?: unknown };
        if (
          !controller.signal.aborted &&
          typeof observed.signature === "string" &&
          observed.signature !== signature
        )
          await onChange();
      } catch {
        // A disconnected tab retries when the foreground scheduler resumes.
      }
    },
  });
}
