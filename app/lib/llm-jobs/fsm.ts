export const LLM_JOB_ACTIVE_STATUSES = ["queued", "processing"] as const;

export const LLM_JOB_TERMINAL_STATUSES = [
  "completed",
  "failed",
  "canceled",
] as const;

export const LLM_JOB_STATUSES = [
  ...LLM_JOB_ACTIVE_STATUSES,
  ...LLM_JOB_TERMINAL_STATUSES,
] as const;

export type LlmJobMachineStatus = (typeof LLM_JOB_STATUSES)[number];

type NullableDate = Date | null;

export type LlmJobMachineSnapshot = {
  readonly status: LlmJobMachineStatus;
  readonly phase: string;
  readonly attempt: number;
  readonly maxAttempts: number;
  readonly sweepAttempts: number;
  readonly traceId: string | null;
  readonly availableAt: NullableDate;
  readonly queuedAt: NullableDate;
  readonly claimedAt: NullableDate;
  readonly leaseExpiresAt: NullableDate;
  readonly completedAt: NullableDate;
  readonly resultRef: string | null;
  readonly lastError: string | null;
  readonly updatedAt?: NullableDate;
};

export type LlmJobMachineNextSnapshot = LlmJobMachineSnapshot & {
  readonly updatedAt: Date;
};

export type LlmJobTransitionEvent =
  | {
      readonly type: "claim";
      readonly traceId: string;
      readonly now: Date;
      readonly leaseExpiresAt: Date;
    }
  | {
      readonly type: "advance_phase";
      readonly phase: string;
      readonly now: Date;
    }
  | {
      readonly type: "complete";
      readonly resultRef?: string | null;
      readonly now: Date;
    }
  | {
      readonly type: "fail";
      readonly error: string;
      readonly now: Date;
    }
  | {
      readonly type: "reschedule";
      readonly availableAt: Date;
      readonly error?: string | null;
      readonly now: Date;
    }
  | {
      readonly type: "cancel";
      readonly reason?: string | null;
      readonly now: Date;
    }
  | {
      readonly type: "sweep_requeue";
      readonly now: Date;
      readonly sweepAttempts: number;
    }
  | {
      readonly type: "sweep_fail";
      readonly error: string;
      readonly now: Date;
    };

export class LlmJobTransitionError extends Error {
  constructor(
    readonly fromStatus: LlmJobMachineStatus,
    readonly eventType: LlmJobTransitionEvent["type"],
  ) {
    super(
      `Invalid LLM job transition: ${fromStatus} cannot handle ${eventType}`,
    );
    this.name = "LlmJobTransitionError";
  }
}

export function isActiveLlmJobState(
  status: string | null | undefined,
): status is (typeof LLM_JOB_ACTIVE_STATUSES)[number] {
  return status === "queued" || status === "processing";
}

export function isTerminalLlmJobState(
  status: string | null | undefined,
): status is (typeof LLM_JOB_TERMINAL_STATUSES)[number] {
  return status === "completed" || status === "failed" || status === "canceled";
}

export function applyLlmJobTransition(
  current: LlmJobMachineSnapshot,
  event: LlmJobTransitionEvent,
): LlmJobMachineNextSnapshot {
  if (isTerminalLlmJobState(current.status)) {
    throw new LlmJobTransitionError(current.status, event.type);
  }

  switch (event.type) {
    case "claim": {
      assertFrom(current, event, "queued");
      return {
        ...current,
        status: "processing",
        attempt: current.attempt + 1,
        traceId: event.traceId,
        claimedAt: event.now,
        leaseExpiresAt: event.leaseExpiresAt,
        completedAt: null,
        lastError: null,
        updatedAt: event.now,
      };
    }
    case "advance_phase": {
      assertFrom(current, event, "processing");
      return {
        ...current,
        phase: event.phase,
        updatedAt: event.now,
      };
    }
    case "complete": {
      assertFrom(current, event, "processing");
      return {
        ...current,
        status: "completed",
        resultRef: event.resultRef ?? null,
        completedAt: event.now,
        leaseExpiresAt: null,
        lastError: null,
        updatedAt: event.now,
      };
    }
    case "fail": {
      assertFrom(current, event, "processing");
      return {
        ...current,
        status: "failed",
        lastError: event.error,
        completedAt: event.now,
        leaseExpiresAt: null,
        updatedAt: event.now,
      };
    }
    case "reschedule": {
      assertFrom(current, event, "processing");
      return {
        ...current,
        status: "queued",
        availableAt: event.availableAt,
        queuedAt: event.now,
        traceId: null,
        claimedAt: null,
        leaseExpiresAt: null,
        completedAt: null,
        lastError: event.error ?? null,
        resultRef: null,
        updatedAt: event.now,
      };
    }
    case "cancel": {
      assertFrom(current, event, "processing");
      return {
        ...current,
        status: "canceled",
        lastError: event.reason ?? null,
        completedAt: event.now,
        traceId: null,
        claimedAt: null,
        leaseExpiresAt: null,
        updatedAt: event.now,
      };
    }
    case "sweep_requeue": {
      assertFrom(current, event, "queued", "processing");
      return {
        ...current,
        status: "queued",
        sweepAttempts: event.sweepAttempts,
        traceId: null,
        claimedAt: null,
        leaseExpiresAt: null,
        completedAt: null,
        lastError: null,
        updatedAt: event.now,
      };
    }
    case "sweep_fail": {
      assertFrom(current, event, "queued", "processing");
      return {
        ...current,
        status: "failed",
        lastError: event.error,
        completedAt: event.now,
        traceId: null,
        claimedAt: null,
        leaseExpiresAt: null,
        updatedAt: event.now,
      };
    }
  }
}

function assertFrom(
  current: LlmJobMachineSnapshot,
  event: LlmJobTransitionEvent,
  ...allowed: LlmJobMachineStatus[]
) {
  if (!allowed.includes(current.status)) {
    throw new LlmJobTransitionError(current.status, event.type);
  }
}
