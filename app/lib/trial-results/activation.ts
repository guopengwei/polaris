export const CLINICAL_TRIAL_RESULTS_EXPERIENCE_FLAG =
  "CLINICAL_TRIAL_RESULTS_EXPERIENCE" as const;

export function isClinicalTrialResultsExperienceEnabled(env: object): boolean {
  return (
    (env as Record<string, unknown>)[CLINICAL_TRIAL_RESULTS_EXPERIENCE_FLAG] ===
    "true"
  );
}
