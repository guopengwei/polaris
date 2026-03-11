type FlagLike = string | boolean | null | undefined;

export function isFeatureFlagEnabled(value: FlagLike): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value !== "string") {
    return false;
  }
  return value.trim().toLowerCase() === "true";
}

export function isLlmJobRuntimeV2AiEnabled(env: {
  readonly LLM_JOB_RUNTIME_V2_AI?: FlagLike;
}): boolean {
  return isFeatureFlagEnabled(env.LLM_JOB_RUNTIME_V2_AI);
}

export function isLlmJobRuntimeV2MtbEnabled(env: {
  readonly LLM_JOB_RUNTIME_V2_MTB?: FlagLike;
}): boolean {
  return isFeatureFlagEnabled(env.LLM_JOB_RUNTIME_V2_MTB);
}

export function isLlmJobRuntimeV2GuidelineEnabled(env: {
  readonly LLM_JOB_RUNTIME_V2_GUIDELINE?: FlagLike;
}): boolean {
  return isFeatureFlagEnabled(env.LLM_JOB_RUNTIME_V2_GUIDELINE);
}

export function isLlmJobRuntimeV2SecondOpinionEnabled(env: {
  readonly LLM_JOB_RUNTIME_V2_SECOND_OPINION?: FlagLike;
}): boolean {
  return isFeatureFlagEnabled(env.LLM_JOB_RUNTIME_V2_SECOND_OPINION);
}

export function isLlmJobRuntimeV2TrialMatcherEnabled(env: {
  readonly LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: FlagLike;
}): boolean {
  return isFeatureFlagEnabled(env.LLM_JOB_RUNTIME_V2_TRIAL_MATCHER);
}
