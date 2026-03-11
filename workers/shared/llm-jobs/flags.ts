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
