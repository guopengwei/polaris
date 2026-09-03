export function sanitizeTransitionError(error: string | null): string | null {
  if (!error) return null;
  const value = error.toLowerCase();
  if (value.includes("attempt_budget_exhausted")) {
    return "attempt_budget_exhausted";
  }
  if (value.includes("sweeper") || value.includes("sweep retry cap")) {
    return "stuck_job_exhausted";
  }
  if (value.includes("current-trial-assessment-contract")) {
    return "trial_assessment_contract_failed";
  }
  if (value.includes("current-trial-assessment-retry")) {
    return "trial_assessment_retry_exhausted";
  }
  const secondOpinionCategory = value.match(
    /second_opinion_output_invalid:([a-z0-9_]+)/u,
  )?.[1];
  if (secondOpinionCategory) {
    return `second_opinion_output_invalid_${secondOpinionCategory}`.slice(
      0,
      80,
    );
  }
  if (value.includes("timeout") || value.includes("timed out")) {
    return "provider_timeout";
  }
  if (value.includes("rate") || value.includes("429")) {
    return "provider_rate_limited";
  }
  if (value.includes("snapshot")) return "snapshot_missing";
  if (value.includes("authoriz") || value.includes("forbidden")) {
    return "authorization_failed";
  }
  if (value.includes("config") || value.includes("binding")) {
    return "configuration_missing";
  }
  if (value.includes("schema") || value.includes("structured")) {
    return "structured_output_invalid";
  }
  if (/(?:^|\D)5\d\d(?:\D|$)/u.test(value) || value.includes("network")) {
    return "provider_transient";
  }
  return "analysis_failed";
}
