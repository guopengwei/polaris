import { describe, expect, it } from "vitest";
import {
  applyLlmJobTransition,
  isActiveLlmJobState,
  isTerminalLlmJobState,
  type LlmJobMachineSnapshot,
} from "~/lib/llm-jobs/fsm";

function snapshot(
  override: Partial<LlmJobMachineSnapshot> = {},
): LlmJobMachineSnapshot {
  return {
    status: "queued",
    phase: "default",
    attempt: 0,
    maxAttempts: 5,
    sweepAttempts: 0,
    traceId: null,
    availableAt: null,
    queuedAt: null,
    claimedAt: null,
    leaseExpiresAt: null,
    completedAt: null,
    resultRef: null,
    lastError: null,
    ...override,
  };
}

describe("LLM job finite state machine", () => {
  it("claims a queued job into processing with a lease and attempt increment", () => {
    const now = new Date("2026-04-28T10:00:00.000Z");
    const leaseExpiresAt = new Date("2026-04-28T10:10:00.000Z");

    const result = applyLlmJobTransition(snapshot(), {
      type: "claim",
      traceId: "trace-claim",
      now,
      leaseExpiresAt,
    });

    expect(result).toMatchObject({
      status: "processing",
      phase: "default",
      attempt: 1,
      traceId: "trace-claim",
      claimedAt: now,
      leaseExpiresAt,
      completedAt: null,
      lastError: null,
    });
  });

  it("advances phase while keeping the lifecycle status stable", () => {
    const now = new Date("2026-04-28T10:01:00.000Z");

    const result = applyLlmJobTransition(
      snapshot({ status: "processing", phase: "default", traceId: "trace" }),
      {
        type: "advance_phase",
        phase: "gemini_extraction",
        now,
      },
    );

    expect(result.status).toBe("processing");
    expect(result.phase).toBe("gemini_extraction");
    expect(result.updatedAt).toBe(now);
  });

  it("reschedules a processing job back to queued without losing attempt count", () => {
    const availableAt = new Date("2026-04-28T10:03:00.000Z");
    const now = new Date("2026-04-28T10:02:00.000Z");

    const result = applyLlmJobTransition(
      snapshot({
        status: "processing",
        attempt: 2,
        traceId: "trace-retry",
        resultRef: "stale-result",
      }),
      {
        type: "reschedule",
        availableAt,
        error: "provider overloaded",
        now,
      },
    );

    expect(result).toMatchObject({
      status: "queued",
      attempt: 2,
      traceId: null,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      resultRef: null,
      lastError: "provider overloaded",
      availableAt,
      queuedAt: now,
    });
  });

  it("rejects invalid transitions from terminal states", () => {
    expect(() =>
      applyLlmJobTransition(
        snapshot({ status: "completed", completedAt: new Date() }),
        {
          type: "claim",
          traceId: "trace-after-complete",
          now: new Date(),
          leaseExpiresAt: new Date(),
        },
      ),
    ).toThrow(/Invalid LLM job transition/);
  });

  it("classifies active and terminal states consistently for workers and UI", () => {
    expect(isActiveLlmJobState("queued")).toBe(true);
    expect(isActiveLlmJobState("processing")).toBe(true);
    expect(isActiveLlmJobState("completed")).toBe(false);
    expect(isTerminalLlmJobState("completed")).toBe(true);
    expect(isTerminalLlmJobState("failed")).toBe(true);
    expect(isTerminalLlmJobState("canceled")).toBe(true);
    expect(isTerminalLlmJobState("queued")).toBe(false);
  });
});
