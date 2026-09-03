import { useEffect, useState } from "react";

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
  assessmentId: string | null;
  onCompleted: (assessmentId: string) => void;
  onFailed?: (errorCode: string | null) => void;
}) {
  const [status, setStatus] = useState<AssessmentStatus | null>(null);

  useEffect(() => {
    if (!input.patientId || !input.assessmentId) {
      setStatus(null);
      return;
    }
    let canceled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pollIndex = 0;
    const url = `/api/patients/${encodeURIComponent(input.patientId)}/trial-candidate-assessments/${encodeURIComponent(input.assessmentId)}/status`;

    const poll = async () => {
      if (canceled) return;
      if (document.visibilityState === "hidden") {
        timer = setTimeout(poll, POLL_DELAYS_MS.at(-1));
        return;
      }
      try {
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
          credentials: "same-origin",
        });
        if (!response.ok) throw new Error("assessment_status_unavailable");
        const result = (await response.json()) as AssessmentStatusResponse;
        if (canceled) return;
        setStatus(result.status);
        if (result.status === "completed") {
          input.onCompleted(result.assessmentId);
          return;
        }
        if (result.status === "failed") {
          input.onFailed?.(result.errorCode);
          return;
        }
      } catch {
        // Status errors are transient and never expose provider details.
      }
      const delay =
        POLL_DELAYS_MS[Math.min(pollIndex, POLL_DELAYS_MS.length - 1)];
      pollIndex += 1;
      timer = setTimeout(poll, delay);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && timer) {
        clearTimeout(timer);
        timer = setTimeout(poll, 0);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    timer = setTimeout(poll, 0);
    return () => {
      canceled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [input.assessmentId, input.onCompleted, input.onFailed, input.patientId]);

  return status;
}
