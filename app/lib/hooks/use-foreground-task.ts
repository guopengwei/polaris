import { useEffect, useRef } from "react";

type ForegroundTask = {
  scope: string | null;
  intervalMs: number | (() => number) | null;
  runImmediately?: boolean;
  runOnResume?: boolean;
  pauseWhenHidden?: boolean;
  requireOnline?: boolean;
  intervalFrom?: "start" | "finish";
  run: () => unknown;
};

// Some queue-backed routes have no work to poll until a queued time is known.
export function queuedJobInterval(
  jobs: readonly { queuedAt?: string | number | Date | null }[],
) {
  let oldest = Number.POSITIVE_INFINITY;
  for (const { queuedAt } of jobs) {
    if (!queuedAt) continue;
    const time = new Date(queuedAt).getTime();
    if (Number.isFinite(time)) oldest = Math.min(oldest, time);
  }
  if (!Number.isFinite(oldest)) return null;
  const age = Date.now() - oldest;
  if (age < 30_000) return 2_000;
  if (age < 90_000) return 4_000;
  return 8_000;
}

export function useForegroundTask({
  scope,
  intervalMs,
  runImmediately = false,
  runOnResume = runImmediately,
  pauseWhenHidden = true,
  requireOnline = false,
  intervalFrom = "start",
  run,
}: ForegroundTask) {
  const task = useRef(run);
  task.current = run;
  useEffect(() => {
    if (scope === null || intervalMs === null) return;
    let timer: ReturnType<typeof setTimeout>;
    let running = false;
    let disposed = false;
    const available = () =>
      !disposed &&
      (!pauseWhenHidden || !document.hidden) &&
      (!requireOnline || navigator.onLine);

    const schedule = () => {
      clearTimeout(timer);
      if (available())
        timer = setTimeout(
          tick,
          typeof intervalMs === "number" ? intervalMs : intervalMs(),
        );
    };
    async function tick() {
      if (!available()) return;
      if (intervalFrom === "start") schedule();
      if (running) return;
      running = true;
      try {
        await task.current();
      } finally {
        running = false;
        if (intervalFrom === "finish") schedule();
      }
    }
    const resume = (immediate: boolean) => {
      clearTimeout(timer);
      if (!available()) return;
      if (immediate) void tick();
      else schedule();
    };
    const availabilityChanged = () => resume(runOnResume);
    resume(runImmediately);
    if (pauseWhenHidden)
      document.addEventListener("visibilitychange", availabilityChanged);
    if (requireOnline) {
      window.addEventListener("online", availabilityChanged);
      window.addEventListener("offline", availabilityChanged);
    }
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", availabilityChanged);
      window.removeEventListener("online", availabilityChanged);
      window.removeEventListener("offline", availabilityChanged);
    };
  }, [
    scope,
    intervalMs,
    runImmediately,
    runOnResume,
    pauseWhenHidden,
    requireOnline,
    intervalFrom,
  ]);
}
