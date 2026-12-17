import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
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
 * After a crash between job creation and linking, the planner must revisit
 * the unlinked item. case_live_admissions still holds its capacity while
 * the planner links the registered job by execution key. */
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
        isNull(caseRefreshItems.canonicalJobId),
        sql`NOT EXISTS (SELECT 1 FROM analysis_admission_reservations reservation
      WHERE reservation.refresh_item_id = ${caseRefreshItems.id} AND reservation.state = 'active'
      AND reservation.lease_expires_at > ${Math.floor(Date.now() / 1000)})`,
      ),
    );
}

/** Retroactive repair for rows committed before the atomic review trigger.
 * The existing unique fingerprint keeps duplicate wakes idempotent. */
export async function reconcileMissingMtbReviews(db: WorkerDb, now: Date) {
  const timestamp = Math.floor(now.getTime() / 1000);
  const result = await db.run(sql`
    INSERT INTO clinical_review_tasks (id,patient_id,refresh_id,refresh_item_id,
      kind,status,reason_code,input_fingerprint,policy_version,evidence_references,created_at,updated_at)
    SELECT lower(hex(randomblob(16))),r.patient_id,r.id,i.id,'missing_condition_evidence','open',
      i.terminal_reason,'mtb:' || i.id || ':generation:' || i.retry_generation,r.policy_version,
      '[]',${timestamp},${timestamp}
    FROM case_refresh_items i JOIN case_refreshes r ON r.id=i.refresh_id
    WHERE i.status='review_required' AND i.work_type='molecular_tumor_board'
      AND i.canonical_job_id IS NULL AND i.terminal_reason='molecular_tumor_board_sources_unreadable'
      AND r.status NOT IN ('canceled','excluded')
      AND NOT EXISTS (SELECT 1 FROM clinical_review_tasks t WHERE t.patient_id=r.patient_id
        AND t.kind='missing_condition_evidence' AND t.policy_version=r.policy_version
        AND t.input_fingerprint='mtb:' || i.id || ':generation:' || i.retry_generation)
    ORDER BY i.updated_at,i.id LIMIT 20 ON CONFLICT DO NOTHING
  `);
  return result.meta.changes;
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
          item.status === "completed"
            ? sql`CASE WHEN EXISTS (
                SELECT 1 FROM patient_snapshot_selection head
                WHERE head.patient_id=${state.patientId}
                AND (head.dirty=1 OR head.snapshot_id IS NOT ${state.snapshotId})
              ) THEN 'patient_snapshot_changed' ELSE ${item.terminalReason ?? "validated"} END`
            : (item.terminalReason ??
              item.failureCode ??
              `refresh_${item.status}`),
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
    .returning({ revision: caseRefreshItems.revision });
  if (!updated || job || !exhausted) return false;
  await releaseAdmission(db, item.id, now, { itemRevision: updated.revision });
  return true;
}
