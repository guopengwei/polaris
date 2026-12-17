import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, sql } from "drizzle-orm";
import { caseExecutionKey } from "~/lib/case-refresh/execution";
import type { PhiSafeFailure } from "~/lib/case-refresh/types";
import {
  caseRefreshItems,
  llmJobs,
  patientAnalysisState,
} from "~/lib/database/schema";
import { releaseAdmission } from "./admission";

type WorkerDb = ReturnType<typeof getWorkerDb>;

/** An expired admission can be retried using the same execution identity.
 * Dispatch is idempotent, including a crash between job creation and linking. */
export async function recoverAdmittedItems(db: WorkerDb, refreshId: string) {
  await db
    .update(caseRefreshItems)
    .set({
      status: "planned",
      revision: sql`${caseRefreshItems.revision} + 1`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(caseRefreshItems.refreshId, refreshId),
        eq(caseRefreshItems.status, "admitted"),
        sql`NOT EXISTS (SELECT 1 FROM analysis_admission_reservations reservation
      WHERE reservation.refresh_item_id = ${caseRefreshItems.id} AND reservation.state = 'active'
      AND reservation.lease_expires_at > ${Math.floor(Date.now() / 1000)})`,
      ),
    );
}

/** Repair projections independently of event receipt, including old terminal rows.
 * Only the currently selected item may settle its projection; artifacts survive. */
export async function reconcileTerminalProjections(
  db: WorkerDb,
  refreshId?: string,
) {
  const rows = await db
    .select({ state: patientAnalysisState, item: caseRefreshItems })
    .from(patientAnalysisState)
    .innerJoin(
      caseRefreshItems,
      eq(caseRefreshItems.id, patientAnalysisState.refreshItemId),
    )
    .where(
      and(
        eq(patientAnalysisState.currentness, "refreshing"),
        refreshId ? eq(caseRefreshItems.refreshId, refreshId) : undefined,
        inArray(caseRefreshItems.status, [
          "completed",
          "failed",
          "review_required",
          "not_applicable",
          "excluded",
          "canceled",
        ]),
      ),
    )
    .limit(refreshId ? 100 : 20);
  for (const { state, item } of rows) {
    const currentness =
      item.status === "completed" || item.status === "canceled"
        ? "stale"
        : (item.status as
            | "failed"
            | "review_required"
            | "not_applicable"
            | "excluded");
    await db
      .update(patientAnalysisState)
      .set({
        currentness,
        reasonCode:
          item.terminalReason ?? item.failureCode ?? `refresh_${item.status}`,
        revision: sql`${patientAnalysisState.revision} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(patientAnalysisState.id, state.id),
          eq(patientAnalysisState.revision, state.revision),
          eq(patientAnalysisState.refreshItemId, item.id),
        ),
      );
  }
}

// Dispatch retries are transport retries, not new execution generations. The
// owner might have committed before an acknowledgement was lost. In that case
// keep the same payment, link the canonical job, and let its outbox recover.
export async function recoverDispatchFailure(
  db: WorkerDb,
  item: typeof caseRefreshItems.$inferSelect,
  failure: PhiSafeFailure,
  now: Date,
) {
  const key = caseExecutionKey(item.id, item.retryGeneration);
  const job = await db.query.llmJobs.findFirst({
    columns: { id: true },
    where: and(
      eq(llmJobs.refreshItemId, item.id),
      eq(llmJobs.idempotencyKey, key),
    ),
  });
  const exhausted = item.dispatchFailures + 1 >= 3;
  const [updated] = await db
    .update(caseRefreshItems)
    .set({
      ...(job
        ? {
            status: "queued" as const,
            canonicalJobId: job.id,
          }
        : {
            status: exhausted ? ("failed" as const) : ("retrying" as const),
            dispatchFailures: item.dispatchFailures + 1,
            terminalReason: exhausted ? "dispatch_exhausted" : null,
            completedAt: exhausted ? now : null,
            failureCategory: failure.category,
            failureCode: failure.code,
            failurePhase: failure.phase,
            failureRetryable: failure.retryable,
            diagnosticFingerprint: failure.diagnosticFingerprint,
          }),
      revision: sql`${caseRefreshItems.revision} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        eq(caseRefreshItems.id, item.id),
        eq(caseRefreshItems.revision, item.revision + 1),
        eq(caseRefreshItems.status, "admitted"),
        eq(caseRefreshItems.retryGeneration, item.retryGeneration),
        // The insert fence in migration 0101 serializes against this final check.
        job
          ? undefined
          : sql`NOT EXISTS (SELECT 1 FROM llm_jobs WHERE refresh_item_id = ${item.id} AND idempotency_key = ${key})`,
      ),
    )
    .returning({ id: caseRefreshItems.id });
  if (!updated || job || !exhausted) return false;
  await releaseAdmission(db, item.id, now);
  return true;
}
