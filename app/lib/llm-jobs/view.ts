import { isActiveLlmJobState, isTerminalLlmJobState } from "~/lib/llm-jobs/fsm";

export function isActiveOrPendingLlmJobStatus(
  status: string | null | undefined,
): boolean {
  return status === "pending" || isActiveLlmJobState(status);
}

export function isTerminalLlmJobViewStatus(
  status: string | null | undefined,
): boolean {
  return isTerminalLlmJobState(status);
}
