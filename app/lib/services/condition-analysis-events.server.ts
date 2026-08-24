import { and, eq, lte, sql } from "drizzle-orm";
import { z } from "zod/v3";
import { db } from "~/lib/database/db.server";
import {
  runAllChildJobs,
  runAllEvents,
  runAllRuns,
} from "~/lib/database/schema";
import {
  CONDITION_ANALYSIS_MAX_ATTEMPTS,
  type JobTransitionEventV1,
  type JobTransitionSink,
} from "./condition-analysis-orchestrator";
import { dispatchRunAllRun } from "./run-all-orchestrator.server";

const eventSchema = z
  .object({
    eventId: z.string().min(1),
    jobId: z.string().min(1),
    worker: z.string().min(1),
    state: z.enum(["running", "retrying", "completed", "failed", "canceled"]),
    phase: z.string().min(1),
    attempt: z.number().int().min(1).max(CONDITION_ANALYSIS_MAX_ATTEMPTS),
    maximumAttempts: z.literal(CONDITION_ANALYSIS_MAX_ATTEMPTS),
    nextRetryAt: z.string().datetime().nullable(),
    resultReference: z.string().max(500).nullable(),
    sanitizedErrorCode: z
      .string()
      .regex(/^[a-z0-9_]{1,80}$/)
      .nullable(),
    occurredAt: z.string().datetime(),
  })
  .strict();

export function parseJobTransitionEventV1(
  input: unknown,
): JobTransitionEventV1 {
  return eventSchema.parse(input);
}

export class QueueJobTransitionSink implements JobTransitionSink {
  readonly #queue: Queue<JobTransitionEventV1>;

  constructor(queue: Queue<JobTransitionEventV1>) {
    this.#queue = queue;
  }

  async publish(event: JobTransitionEventV1): Promise<void> {
    await this.#queue.send(parseJobTransitionEventV1(event));
  }
}

function toChildState(event: JobTransitionEventV1) {
  return event.state;
}

export async function acceptRunAllJobTransitionEvent(
  env: Env,
  untrustedEvent: unknown,
): Promise<"accepted" | "duplicate" | "stale" | "untracked"> {
  const event = parseJobTransitionEventV1(untrustedEvent);
  const child = await db.query.runAllChildJobs.findFirst({
    where: eq(runAllChildJobs.jobId, event.jobId),
  });
  if (!child) return "untracked";
  const run = await db.query.runAllRuns.findFirst({
    where: eq(runAllRuns.id, child.runId),
  });
  if (run?.orchestrationVersion !== 2) return "untracked";

  const occurredAt = new Date(event.occurredAt);
  const acceptedAt = new Date();
  const latestAcceptedEvent = await db.query.runAllEvents.findFirst({
    where: eq(runAllEvents.childJobId, child.id),
    orderBy: (table, { desc }) => [desc(table.attempt), desc(table.occurredAt)],
  });
  const inserted = await db
    .insert(runAllEvents)
    .values({
      eventId: event.eventId,
      runId: run.id,
      childJobId: child.id,
      jobId: event.jobId,
      worker: event.worker,
      fromState: child.status,
      toState: event.state,
      phase: event.phase,
      attempt: event.attempt,
      maximumAttempts: event.maximumAttempts,
      nextRetryAt: event.nextRetryAt ? new Date(event.nextRetryAt) : null,
      resultReference: event.resultReference,
      sanitizedErrorCode: event.sanitizedErrorCode,
      source: "worker",
      occurredAt,
      acceptedAt,
    })
    .onConflictDoNothing()
    .returning({ eventId: runAllEvents.eventId });
  if (inserted.length === 0) return "duplicate";

  const childIsTerminal = [
    "completed",
    "failed",
    "skipped",
    "canceled",
  ].includes(child.status);
  const latestAcceptedAttempt = latestAcceptedEvent?.attempt ?? 0;
  const eventIsOlder =
    latestAcceptedEvent !== undefined &&
    (latestAcceptedAttempt > event.attempt ||
      (latestAcceptedAttempt === event.attempt &&
        latestAcceptedEvent.occurredAt > occurredAt));
  if (childIsTerminal || eventIsOlder) return "stale";

  const updated = await db
    .update(runAllChildJobs)
    .set({
      status: toChildState(event),
      executionAttempt: event.attempt,
      maxExecutionAttempts: event.maximumAttempts,
      nextAttemptAt: event.nextRetryAt ? new Date(event.nextRetryAt) : null,
      resultReference: event.resultReference,
      sanitizedErrorCode: event.sanitizedErrorCode,
      lastError: event.sanitizedErrorCode,
      completedAt:
        event.state === "completed" ||
        event.state === "failed" ||
        event.state === "canceled"
          ? occurredAt
          : null,
      updatedAt: acceptedAt,
    })
    .where(
      and(
        eq(runAllChildJobs.id, child.id),
        lte(runAllChildJobs.executionAttempt, event.attempt),
      ),
    )
    .returning({ id: runAllChildJobs.id });
  if (updated.length === 0) return "stale";

  await db
    .update(runAllRuns)
    .set({
      revision: sql`${runAllRuns.revision} + 1`,
      updatedAt: acceptedAt,
    })
    .where(eq(runAllRuns.id, run.id));

  await dispatchRunAllRun(env, run.id);
  return "accepted";
}
