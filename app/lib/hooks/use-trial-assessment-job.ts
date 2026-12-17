import { useCallback, useEffect, useRef, useState } from "react";
import { useForegroundTask } from "./use-foreground-task";

type AssessmentStatus = "queued" | "processing" | "completed" | "failed";

type AssessmentStatusResponse = {
  assessmentId: string;
  status: AssessmentStatus;
  updatedAt: string;
  errorCode: string | null;
  destination: string | null;
};

const POLL_DELAYS_MS = [1_500, 3_000, 5_000, 10_000] as const;

export function useTrialAssessmentJob(input: {
  patientId: string | null;
  singleTrial?: boolean;
  assessmentId: string | null;
  onCompleted: (assessmentId: string) => void;
  onFailed?: (errorCode: string | null) => void;
}) {
  const url =
    input.patientId && input.assessmentId
      ? `/api/patients/${encodeURIComponent(input.patientId)}/trial-candidate-assessments/${encodeURIComponent(input.assessmentId)}/status${input.singleTrial ? "?single=1" : ""}`
      : null;
  const [observed, setObserved] = useState<{
    url: string;
    status: AssessmentStatus;
  } | null>(null);
  const status = observed && observed.url === url ? observed.status : null;
  const attempt = useRef(0);
  const lifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    setObserved(null);
    attempt.current = 0;
    if (!url) return;
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, [url]);
  const nextDelay = useCallback(
    () =>
      POLL_DELAYS_MS[
        Math.min(Math.max(attempt.current - 1, 0), POLL_DELAYS_MS.length - 1)
      ] ?? 10_000,
    [],
  );
  useForegroundTask({
    scope: status === "completed" || status === "failed" ? null : url,
    runImmediately: true,
    intervalFrom: "finish",
    intervalMs: nextDelay,
    run: async () => {
      const signal = lifetime.current?.signal;
      if (!url || !signal || signal.aborted) return;
      attempt.current++;
      try {
        const response = await fetch(url, {
          credentials: "same-origin",
          headers: { Accept: "application/json" },
          signal,
        });
        if (signal.aborted) return;
        if (!response.ok) {
          if ([400, 401, 403, 404, 410].includes(response.status)) {
            setObserved({ url, status: "failed" });
            input.onFailed?.(null);
          }
          return;
        }
        const result = (await response.json()) as AssessmentStatusResponse;
        if (signal.aborted || result.assessmentId !== input.assessmentId)
          return;
        setObserved({ url, status: result.status });
        if (result.status === "completed")
          input.onCompleted(result.assessmentId);
        if (result.status === "failed") input.onFailed?.(result.errorCode);
      } catch {
        // Status errors are transient and never expose provider details.
      }
    },
  });
  return status;
}
