import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import {
  CASE_REFRESH_WORK_TYPES,
  type CaseRefreshQueueMessage,
  type CaseRefreshWorkType,
} from "~/lib/case-refresh/types";
import { patientAnalysisState } from "~/lib/database/schema";
import { requestCaseRefresh } from "~/lib/services/case-refresh.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";

type WorkerDb = ReturnType<typeof getWorkerDb>;
export async function handleSnapshotChanged(
  db: WorkerDb,
  event: Extract<CaseRefreshQueueMessage, { type: "snapshot_changed" }>,
): Promise<void> {
  if (!(await getActiveReleaseSet(db))) return;
  const snapshot = await getLatestPatientSnapshot(db, event.patientId);
  if (snapshot?.id !== event.currentSnapshotId) return;
  const states = await db
    .select()
    .from(patientAnalysisState)
    .where(
      and(
        eq(patientAnalysisState.patientId, event.patientId),
        inArray(patientAnalysisState.currentness, [
          "current",
          "stale",
          "refreshing",
        ]),
        sql`(${patientAnalysisState.artifactId} IS NOT NULL OR ${patientAnalysisState.currentness} = 'refreshing' OR ${patientAnalysisState.reasonCode} = 'patient_snapshot_changed')`,
        sql`(${patientAnalysisState.snapshotId} IS NULL OR ${patientAnalysisState.snapshotId} <> ${event.currentSnapshotId})`,
      ),
    );
  const eligible = states.filter((state) =>
    CASE_REFRESH_WORK_TYPES.includes(state.reportFamily as CaseRefreshWorkType),
  );
  if (!eligible.length) return;
  const updated = await db
    .update(patientAnalysisState)
    .set({
      currentness: "stale",
      reasonCode: "patient_snapshot_changed",
      revision: sql`${patientAnalysisState.revision} + 1`,
      updatedAt: new Date(event.occurredAt),
    })
    .where(
      or(
        ...eligible.map((state) =>
          and(
            eq(patientAnalysisState.id, state.id),
            eq(patientAnalysisState.revision, state.revision),
          ),
        ),
      ),
    )
    .returning({ family: patientAnalysisState.reportFamily });
  const families = [
    ...new Set(updated.map((row) => row.family as CaseRefreshWorkType)),
  ];
  if (!families.length) return;

  await requestCaseRefresh({
    patientId: event.patientId,
    trigger: "document_change",
    actorId: null,
    billingOwnerId: event.patientId,
    snapshotId: event.currentSnapshotId,
    requestedFamilies: families,
    idempotencyKey: `snapshot-change:${event.eventId}`,
    reasonCode: "patient_snapshot_changed",
  });
}
