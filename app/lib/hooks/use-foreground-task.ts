import { useEffect, useRef } from "react";

type ForegroundTask = {
  scope: string | null;
  intervalMs: number | (() => number);
  runImmediately?: boolean;
  run: () => void | Promise<void>;
};

export function useForegroundTask({
  scope,
  intervalMs,
  runImmediately = false,
  run,
}: ForegroundTask) {
  const task = useRef(run);
  task.current = run;
  useEffect(() => {
    if (scope === null) return;
    let timer: ReturnType<typeof setTimeout>;
    let running = false;

    const tick = async () => {
      if (document.hidden || running) return;
      running = true;
      try {
        await task.current();
      } finally {
        running = false;
      }
    };

    const schedule = () => {
      timer = setTimeout(
        () => {
          schedule();
          void tick();
        },
        typeof intervalMs === "number" ? intervalMs : intervalMs(),
      );
    };
    const visibilityChanged = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      schedule();
      if (runImmediately) void tick();
    };

    if (!document.hidden) {
      schedule();
      if (runImmediately) void tick();
    }
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, [scope, intervalMs, runImmediately]);
}
