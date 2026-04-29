import { describe, expect, it } from "vitest";
import {
  isActiveOrPendingLlmJobStatus,
  isTerminalLlmJobViewStatus,
} from "~/lib/llm-jobs/view";

describe("LLM job view status helpers", () => {
  it("treats canonical active states and legacy pending as active", () => {
    expect(isActiveOrPendingLlmJobStatus("pending")).toBe(true);
    expect(isActiveOrPendingLlmJobStatus("queued")).toBe(true);
    expect(isActiveOrPendingLlmJobStatus("processing")).toBe(true);
    expect(isActiveOrPendingLlmJobStatus("completed")).toBe(false);
    expect(isActiveOrPendingLlmJobStatus(null)).toBe(false);
  });

  it("keeps terminal status classification aligned with the FSM", () => {
    expect(isTerminalLlmJobViewStatus("completed")).toBe(true);
    expect(isTerminalLlmJobViewStatus("failed")).toBe(true);
    expect(isTerminalLlmJobViewStatus("canceled")).toBe(true);
    expect(isTerminalLlmJobViewStatus("processing")).toBe(false);
    expect(isTerminalLlmJobViewStatus(undefined)).toBe(false);
  });
});
