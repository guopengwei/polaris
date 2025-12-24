export const DEFAULT_TRIAL_ASSESSMENT_LIMIT = 100;
export const MAX_TRIAL_ASSESSMENT_LIMIT = 100;

export function clampTrialAssessmentLimit(value?: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return DEFAULT_TRIAL_ASSESSMENT_LIMIT;
  }

  const normalized = Math.floor(value);
  if (normalized < 1) return 1;
  if (normalized > MAX_TRIAL_ASSESSMENT_LIMIT) {
    return MAX_TRIAL_ASSESSMENT_LIMIT;
  }
  return normalized;
}
