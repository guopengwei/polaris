import { finalizeJobPayment } from "@workers/shared/payment";
import { and, desc, eq, lt, or, sql } from "drizzle-orm";
import type { Database } from "~/lib/database/db.server";
import { aiTasks } from "~/lib/database/schema";

// The claim is patient/input scoped. Immutable execution keys (including
// replacements from before the migration) must not be overwritten on a hit.
export async function findMtbStart(
  db: Database,
  patientId: string,
  inputHash: string,
) {
  const [task] = await db
    .select({
      id: aiTasks.id,
      status: aiTasks.status,
      state: aiTasks.mtbStartState,
      key: aiTasks.idempotencyKey,
    })
    .from(aiTasks)
    .where(
      and(
        eq(aiTasks.patientId, patientId),
        eq(aiTasks.taskType, "molecular_tumor_board"),
        or(
          eq(aiTasks.mtbInputClaim, inputHash),
          eq(aiTasks.idempotencyKey, inputHash),
          sql`${aiTasks.idempotencyKey} GLOB ${`${inputHash}:retry-*`}`,
        ),
      ),
    )
    .orderBy(
      desc(sql`${aiTasks.status} IN ('queued','processing')`),
      desc(sql`${aiTasks.status} = 'completed'`),
      desc(aiTasks.queuedAt),
      desc(sql`rowid`),
    )
    .limit(1);
  return task;
}

// Cancellation wins only before canonical registration (atomic trigger) or
// legacy publication (CAS). Never refund a sent job on an uncertain response.
export async function abortMtbStart(db: Database, taskId: string, now: Date) {
  const [aborted] = await db
    .update(aiTasks)
    .set({
      status: "failed",
      mtbStartState: "aborted",
      lastError: "mtb_start_interrupted",
      completedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(aiTasks.id, taskId),
        eq(aiTasks.mtbStartState, "preparing"),
        sql`NOT EXISTS (SELECT 1 FROM llm_jobs WHERE id = ${taskId})`,
      ),
    )
    .returning({ id: aiTasks.id });
  if (aborted)
    await finalizeJobPayment(db, taskId, "molecular_tumor_board", false);
  return Boolean(aborted);
}

export async function recoverInterruptedMtbStarts(db: Database, now: Date) {
  const stale = await db
    .select({ id: aiTasks.id, state: aiTasks.mtbStartState })
    .from(aiTasks)
    .where(
      and(
        eq(aiTasks.taskType, "molecular_tumor_board"),
        sql`${aiTasks.mtbStartState} IN ('preparing','aborted')`,
        or(
          and(
            eq(aiTasks.mtbStartState, "preparing"),
            lt(aiTasks.updatedAt, new Date(now.getTime() - 15 * 60_000)),
          ),
          and(
            eq(aiTasks.mtbStartState, "aborted"),
            sql`EXISTS (
        SELECT 1 FROM job_payment_records p WHERE p.job_id=${aiTasks.id}
        AND p.service_type='molecular_tumor_board' AND p.payment_status IN ('reserved','free_trial','refunding'))`,
          ),
        ),
      ),
    )
    .limit(50);
  for (const task of stale) {
    if (task.state === "preparing") await abortMtbStart(db, task.id, now);
    else await finalizeJobPayment(db, task.id, "molecular_tumor_board", false);
  }
}
