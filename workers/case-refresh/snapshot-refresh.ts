import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import {
  CASE_REFRESH_WORK_TYPES,
  type CaseRefreshQueueMessage,
  type CaseRefreshWorkType,
} from "~/lib/case-refresh/types";
import { sha256Hex } from "~/lib/crypto/hash";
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
  const eligible = and(
    eq(patientAnalysisState.patientId, event.patientId),
    inArray(patientAnalysisState.reportFamily, CASE_REFRESH_WORK_TYPES),
    inArray(patientAnalysisState.currentness, [
      "current",
      "stale",
      "refreshing",
    ]),
    sql`(${patientAnalysisState.artifactId} IS NOT NULL OR ${patientAnalysisState.currentness} = 'refreshing'
      OR ${patientAnalysisState.reasonCode} IN ('patient_snapshot_changed','validated','validated_historical'))`,
    sql`${patientAnalysisState.snapshotId} IS NOT ${event.currentSnapshotId}`,
    sql`EXISTS (SELECT 1 FROM patient_snapshot_selection head WHERE head.patient_id=${event.patientId}
      AND head.dirty=0 AND head.snapshot_id=${event.currentSnapshotId})`,
  );
  await db
    .update(patientAnalysisState)
    .set({
      currentness: "stale",
      reasonCode: "patient_snapshot_changed",
      revision: sql`${patientAnalysisState.revision}+1`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eligible,
        sql`(${patientAnalysisState.currentness}<>'stale' OR ${patientAnalysisState.reasonCode} IS NOT 'patient_snapshot_changed')`,
      ),
    );
  const states = await db
    .select({
      family: patientAnalysisState.reportFamily,
      snapshotId: patientAnalysisState.snapshotId,
      itemId: patientAnalysisState.refreshItemId,
    })
    .from(patientAnalysisState)
    .where(eligible)
    .orderBy(patientAnalysisState.reportFamily);
  if (!states.length) return;
  // The selected execution on the source side distinguishes a genuine
  // revisit of B from repetition of the previous A→B request. Marking a
  // projection stale does not change the identity and a lost queue event can
  // recover via the exact same planning receipt.
  const transition = await sha256Hex(
    JSON.stringify([
      event.currentSnapshotId,
      states.map(({ family, snapshotId, itemId }) => [
        family,
        snapshotId,
        itemId,
      ]),
    ]),
  );
  const families = states.map((state) => state.family as CaseRefreshWorkType);
  await requestCaseRefresh({
    patientId: event.patientId,
    trigger: "document_change",
    actorId: null,
    billingOwnerId: event.patientId,
    snapshotId: event.currentSnapshotId,
    requestedFamilies: families,
    idempotencyKey: `snapshot-change:${transition}`,
    reasonCode: "patient_snapshot_changed",
  });
}
