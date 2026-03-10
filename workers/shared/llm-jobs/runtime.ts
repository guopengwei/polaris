import { and, eq, lte, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { llmJobs } from "~/lib/database/schema";

import {
  invokeLlmJobMirrorHook,
  type LlmJobMirror,
  type LlmJobMirrorErrorMode,
  type LlmJobRow,
} from "./mirror";
import type {
  LlmJobPriority,
  LlmJobStatus,
  LlmJobWorker,
  LlmJobWriteGuard,
} from "./types";

type RuntimeOptions = {
  readonly mirror?: LlmJobMirror;
  readonly mirrorErrorMode?: LlmJobMirrorErrorMode;
  readonly logger?: Pick<Console, "error">;
};

export type CreateLlmJobInput = {
  readonly id: string;
  readonly worker: LlmJobWorker;
  readonly jobType: string;
  readonly patientId: string;
  readonly requestedBy?: string | null;
  readonly status?: LlmJobStatus;
  readonly phase?: string;
  readonly priority?: LlmJobPriority;
  readonly attempt?: number;
  readonly maxAttempts?: number;
  readonly sweepAttempts?: number;
  readonly traceId?: string | null;
  readonly idempotencyKey?: string | null;
  readonly payload?: unknown;
  readonly resultRef?: string | null;
  readonly lastError?: string | null;
  readonly availableAt?: Date;
  readonly queuedAt?: Date;
  readonly claimedAt?: Date | null;
  readonly leaseExpiresAt?: Date | null;
  readonly completedAt?: Date | null;
  readonly legacyTable?: string | null;
  readonly legacyJobId?: string | null;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;
};

export type ClaimLlmJobInput = {
  readonly jobId: string;
  readonly worker: LlmJobWorker;
  readonly traceId: string;
  readonly leaseMs: number;
  readonly nowMs?: number;
};

export type CompleteLlmJobInput = LlmJobWriteGuard & {
  readonly resultRef?: string | null;
  readonly nowMs?: number;
};

export type FailLlmJobInput = LlmJobWriteGuard & {
  readonly error: string;
  readonly nowMs?: number;
};

export type RescheduleLlmJobInput = LlmJobWriteGuard & {
  readonly availableAt: Date;
  readonly error?: string | null;
  readonly nowMs?: number;
};

export type CancelLlmJobInput = LlmJobWriteGuard & {
  readonly reason?: string | null;
  readonly nowMs?: number;
};

function serializePayload(payload: unknown): string | null {
  if (payload == null) {
    return null;
  }

  if (typeof payload === "string") {
    return payload;
  }

  const serialized = JSON.stringify(payload);
  return serialized ?? null;
}

async function runMirrorHook(
  options: RuntimeOptions,
  hookName: keyof LlmJobMirror,
  job: LlmJobRow,
): Promise<void> {
  await invokeLlmJobMirrorHook(
    options.mirror,
    hookName,
    { job },
    {
      mode: options.mirrorErrorMode,
      logger: options.logger,
    },
  );
}

function guardedProcessingWrite(input: LlmJobWriteGuard) {
  return and(
    eq(llmJobs.id, input.jobId),
    eq(llmJobs.status, "processing"),
    eq(llmJobs.attempt, input.attempt),
    eq(llmJobs.traceId, input.traceId),
  );
}

export async function createLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: CreateLlmJobInput,
  options: RuntimeOptions = {},
): Promise<LlmJobRow> {
  const now = new Date();
  const availableAt = input.availableAt ?? now;
  const queuedAt = input.queuedAt ?? availableAt;
  const createdAt = input.createdAt ?? now;
  const updatedAt = input.updatedAt ?? createdAt;
  const payload = serializePayload(input.payload);

  const [inserted] = await db
    .insert(llmJobs)
    .values({
      id: input.id,
      worker: input.worker,
      jobType: input.jobType,
      patientId: input.patientId,
      requestedBy: input.requestedBy ?? null,
      status: input.status ?? "queued",
      phase: input.phase ?? "default",
      priority: input.priority ?? "interactive",
      attempt: input.attempt ?? 0,
      maxAttempts: input.maxAttempts ?? 5,
      sweepAttempts: input.sweepAttempts ?? 0,
      traceId: input.traceId ?? null,
      idempotencyKey: input.idempotencyKey ?? null,
      payload,
      resultRef: input.resultRef ?? null,
      lastError: input.lastError ?? null,
      availableAt,
      queuedAt,
      claimedAt: input.claimedAt ?? null,
      leaseExpiresAt: input.leaseExpiresAt ?? null,
      completedAt: input.completedAt ?? null,
      legacyTable: input.legacyTable ?? null,
      legacyJobId: input.legacyJobId ?? null,
      createdAt,
      updatedAt,
    })
    .returning();

  if (!inserted) {
    throw new Error(`Failed to create llm_jobs row for id=${input.id}`);
  }

  await runMirrorHook(options, "onCreated", inserted);
  return inserted;
}

export async function claimLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: ClaimLlmJobInput,
  options: RuntimeOptions = {},
): Promise<{ job: LlmJobRow } | null> {
  const nowMs = input.nowMs ?? Date.now();
  const now = new Date(nowMs);
  const leaseExpiresAt = new Date(nowMs + input.leaseMs);

  const [claimed] = await db
    .update(llmJobs)
    .set({
      status: "processing",
      attempt: sql`${llmJobs.attempt} + 1`,
      traceId: input.traceId,
      claimedAt: now,
      leaseExpiresAt,
      completedAt: null,
      lastError: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(llmJobs.id, input.jobId),
        eq(llmJobs.worker, input.worker),
        eq(llmJobs.status, "queued"),
        lte(llmJobs.availableAt, now),
      ),
    )
    .returning();

  if (!claimed) {
    return null;
  }

  await runMirrorHook(options, "onClaimed", claimed);
  return { job: claimed };
}

export async function completeLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: CompleteLlmJobInput,
  options: RuntimeOptions = {},
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const [completed] = await db
    .update(llmJobs)
    .set({
      status: "completed",
      resultRef: input.resultRef ?? null,
      completedAt: now,
      leaseExpiresAt: null,
      lastError: null,
      updatedAt: now,
    })
    .where(guardedProcessingWrite(input))
    .returning();

  if (!completed) {
    return false;
  }

  await runMirrorHook(options, "onCompleted", completed);
  return true;
}

export async function failLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: FailLlmJobInput,
  options: RuntimeOptions = {},
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const [failed] = await db
    .update(llmJobs)
    .set({
      status: "failed",
      lastError: input.error,
      completedAt: now,
      leaseExpiresAt: null,
      updatedAt: now,
    })
    .where(guardedProcessingWrite(input))
    .returning();

  if (!failed) {
    return false;
  }

  await runMirrorHook(options, "onFailed", failed);
  return true;
}

export async function rescheduleLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: RescheduleLlmJobInput,
  options: RuntimeOptions = {},
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const [rescheduled] = await db
    .update(llmJobs)
    .set({
      status: "queued",
      availableAt: input.availableAt,
      queuedAt: now,
      traceId: null,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      lastError: input.error ?? null,
      resultRef: null,
      updatedAt: now,
    })
    .where(guardedProcessingWrite(input))
    .returning();

  if (!rescheduled) {
    return false;
  }

  await runMirrorHook(options, "onRescheduled", rescheduled);
  return true;
}

export async function cancelLlmJob(
  db: DrizzleD1Database<typeof schema>,
  input: CancelLlmJobInput,
): Promise<boolean> {
  const now = new Date(input.nowMs ?? Date.now());
  const [canceled] = await db
    .update(llmJobs)
    .set({
      status: "canceled",
      lastError: input.reason ?? null,
      completedAt: now,
      traceId: null,
      claimedAt: null,
      leaseExpiresAt: null,
      updatedAt: now,
    })
    .where(guardedProcessingWrite(input))
    .returning();

  return Boolean(canceled);
}
