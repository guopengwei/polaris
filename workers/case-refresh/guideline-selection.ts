import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, sql } from "drizzle-orm";
import {
  analysisAdmissionReservations,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  patientContextSnapshots,
  userGuidelineSelections,
} from "~/lib/database/schema";
import { getSnapshotConditionLabel } from "~/lib/documents/metadata-contracts";
import { resolveCanonicalNccnGuidelineId } from "~/lib/guidelines/nccn-ids";
import {
  readCaseRecommendationJob,
  resolvePatientGuidelineSelection,
} from "~/lib/services/guideline-selection.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import { appendAcceptedEvent } from "./events";

export async function hasConfirmedGuidelineForRefresh(
  db: ReturnType<typeof getWorkerDb>,
  refreshId: string,
) {
  const [row] = await db
    .select({
      guidelineId: userGuidelineSelections.selectedGuidelineId,
      metadata: patientContextSnapshots.metadata,
    })
    .from(caseRefreshes)
    .innerJoin(
      userGuidelineSelections,
      eq(userGuidelineSelections.patientId, caseRefreshes.patientId),
    )
    .innerJoin(
      patientContextSnapshots,
      and(
        eq(patientContextSnapshots.id, caseRefreshes.snapshotId),
        eq(patientContextSnapshots.patientId, caseRefreshes.patientId),
      ),
    )
    .where(eq(caseRefreshes.id, refreshId))
    .limit(1);
  return Boolean(
    row?.guidelineId &&
      resolveCanonicalNccnGuidelineId(row.guidelineId) &&
      getSnapshotConditionLabel(row.metadata),
  );
}

export async function resumeGuidelineSelectionReviews(
  db: ReturnType<typeof getWorkerDb>,
  refresh: typeof caseRefreshes.$inferSelect,
  snapshot: typeof patientContextSnapshots.$inferSelect,
  language: string,
): Promise<void> {
  // A fresh model result can settle an earlier selection-only review without
  // asking the patient to repeat the model's now-confident decision.
  const selectionReviews = await db
    .select()
    .from(caseRefreshItems)
    .where(
      and(
        eq(caseRefreshItems.refreshId, refresh.id),
        eq(caseRefreshItems.workType, "guideline_analysis"),
        eq(caseRefreshItems.status, "review_required"),
        sql`EXISTS (SELECT 1 FROM ${clinicalReviewTasks} WHERE ${clinicalReviewTasks.refreshItemId} = ${caseRefreshItems.id} AND ${clinicalReviewTasks.reasonCode} = 'guideline_selection_required')`,
      ),
    );
  if (selectionReviews.length) {
    const latest = await getLatestPatientSnapshot(db, refresh.patientId);
    if (latest?.id !== snapshot.id) return;
    for (const item of selectionReviews) {
      const selected = await db.get<{ selected: number }>(sql`
        SELECT 1 AS selected FROM case_refreshes r
        WHERE r.id = ${refresh.id} AND NOT EXISTS (
          SELECT 1 FROM release_set_events e WHERE e.activation_scope = 'refresh_existing'
            AND e.revision > r.activation_revision
        ) AND (
          r.planning_command IS NULL OR EXISTS (
            SELECT 1 FROM patient_analysis_state s WHERE s.refresh_item_id = ${item.id}
              AND s.patient_id = r.patient_id AND s.currentness = 'review_required'
          )
        )
      `);
      if (!selected) continue;
      const selection = await resolvePatientGuidelineSelection(
        db,
        refresh.patientId,
        language,
        snapshot.inputHash,
        await readCaseRecommendationJob(db, item.id),
      );
      if (!selection.guidelineId) continue;
      const now = new Date();
      // Resolve the task first: an interruption before the item transition is
      // repairable on the next scan because the item remains review_required.
      await db
        .update(clinicalReviewTasks)
        .set({
          status: "resolved",
          resolutionCode: "guideline_selection_available",
          resolvedAt: now,
          updatedAt: now,
          revision: sql`${clinicalReviewTasks.revision} + 1`,
        })
        .where(
          and(
            eq(clinicalReviewTasks.refreshItemId, item.id),
            eq(clinicalReviewTasks.reasonCode, "guideline_selection_required"),
            eq(clinicalReviewTasks.status, "open"),
            sql`EXISTS (SELECT 1 FROM ${caseRefreshItems} WHERE ${caseRefreshItems.id} = ${item.id} AND ${caseRefreshItems.status} = 'review_required' AND ${caseRefreshItems.revision} = ${item.revision})`,
          ),
        );
      await db
        .update(analysisAdmissionReservations)
        .set({ state: "expired", releasedAt: null, updatedAt: now })
        .where(
          and(
            eq(analysisAdmissionReservations.refreshItemId, item.id),
            eq(analysisAdmissionReservations.state, "released"),
            sql`EXISTS (SELECT 1 FROM ${caseRefreshItems} WHERE ${caseRefreshItems.id} = ${item.id} AND ${caseRefreshItems.status} = 'review_required' AND ${caseRefreshItems.revision} = ${item.revision})`,
          ),
        );
      const updated = await db
        .update(caseRefreshItems)
        .set({
          status: "planned",
          terminalReason: null,
          completedAt: null,
          revision: sql`${caseRefreshItems.revision} + 1`,
          updatedAt: now,
        })
        .where(
          and(
            eq(caseRefreshItems.id, item.id),
            eq(caseRefreshItems.revision, item.revision),
            eq(caseRefreshItems.status, "review_required"),
          ),
        )
        .returning({ id: caseRefreshItems.id });
      if (updated.length)
        await appendAcceptedEvent(db, {
          eventId: `guideline-selection:${item.id}:${item.revision}`,
          refreshId: refresh.id,
          refreshItemId: item.id,
          eventType: "guideline_selection_available",
          fromState: "review_required",
          toState: "planned",
          revision: item.revision + 1,
          occurredAt: now.getTime(),
        });
    }
  }
}
