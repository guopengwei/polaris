import { useCallback } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { useI18n } from "~/lib/i18n/context";
import { cachedTrialResultsLabel } from "~/lib/i18n/trial-result-copy";
import { useTrialAssessmentJob } from "./use-trial-assessment-job";

// A receipt is a pointer, never authorization. Keep the last valid publication
// visible while waiting and carry the operation through list/detail navigation.
export function useTrialRunSelection(patientId: string) {
  const [params, setParams] = useSearchParams();
  const { dictionary, language } = useI18n();
  const copy = dictionary.dashboard.trials;
  const pending = params.get("reassessment");
  const replace = useCallback(
    (change: (next: URLSearchParams) => void) => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.delete("reassessment");
          next.delete("reassessing");
          change(next);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setParams],
  );
  const selectRun = useCallback(
    (jobId: string, cached = false) => {
      replace((next) => {
        next.set("trialRun", jobId);
        if (cached) next.set("cached", "1");
        else next.delete("cached");
      });
    },
    [replace],
  );
  const observeTrial = useCallback(
    (jobId: string, trialId: string, previousRun?: string | null) => {
      replace((next) => {
        if (previousRun) next.set("trialRun", previousRun);
        next.set("reassessment", jobId);
        next.set("reassessing", trialId);
      });
    },
    [replace],
  );
  useTrialAssessmentJob({
    patientId,
    assessmentId: pending,
    singleTrial: true,
    onCompleted: selectRun,
    onFailed: () => {
      replace(() => {});
      toast.error(copy.actions.assessError);
    },
  });
  const suffix = params.toString();
  return {
    suffix: suffix ? `?${suffix}` : "",
    selectRun,
    observeTrial,
    pendingTrialId: pending ? params.get("reassessing") : null,
    cachedLabel:
      params.has("trialRun") && params.get("cached") === "1"
        ? cachedTrialResultsLabel[language]
        : null,
  };
}
