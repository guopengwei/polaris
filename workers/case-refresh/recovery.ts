import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, sql } from "drizzle-orm";
import { caseRefreshItems, patientAnalysisState } from "~/lib/database/schema";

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
    .limit(100);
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
