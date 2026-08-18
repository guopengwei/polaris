export type TrialResultsExecutionState =
  | "waiting"
  | "running"
  | "retrying"
  | "complete"
  | "needs-attention";

export function resolveTrialResultsExecution(input: {
  status?: string | null;
  attempt?: number | null;
}): { state: TrialResultsExecutionState; attempt: number | null } {
  if (input.status === "pending" || input.status === "queued") {
    return { state: "waiting", attempt: null };
  }
  if (input.status === "processing") {
    return input.attempt && input.attempt > 0
      ? { state: "retrying", attempt: input.attempt + 1 }
      : { state: "running", attempt: null };
  }
  if (input.status === "failed") {
    return { state: "needs-attention", attempt: null };
  }
  return { state: "complete", attempt: null };
}
