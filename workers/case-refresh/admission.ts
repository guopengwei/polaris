import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, sql } from "drizzle-orm";
import { mtbReviewFingerprint } from "~/lib/case-refresh/execution";
import {
  analysisAdmissionReservations,
  type caseRefreshes,
  type caseRefreshItems,
  clinicalReviewTasks,
} from "~/lib/database/schema";

type WorkerDb = ReturnType<typeof getWorkerDb>;

function capacityForWorker(env: Env, worker: string): number {
  const values = env as Env & {
    CASE_REFRESH_CAPACITY_GUIDELINE?: string;
    CASE_REFRESH_CAPACITY_SECOND_OPINION?: string;
    CASE_REFRESH_CAPACITY_TRIAL_MATCHER?: string;
    CASE_REFRESH_CAPACITY_MTB?: string;
  };
  const raw =
    worker === "guideline"
      ? values.CASE_REFRESH_CAPACITY_GUIDELINE
      : worker === "second-opinion"
        ? values.CASE_REFRESH_CAPACITY_SECOND_OPINION
        : worker === "trial-matcher"
          ? values.CASE_REFRESH_CAPACITY_TRIAL_MATCHER
          : values.CASE_REFRESH_CAPACITY_MTB;
  const parsed = Number.parseInt(raw ?? "10", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
}

export async function claimAdmission(input: {
  env: Env;
  db: WorkerDb;
  refreshItemId: string;
  releaseSetId: string;
  worker: string;
  weight: number;
  now: Date;
  leaseToken?: string;
}): Promise<boolean> {
  const existing = await input.db.query.analysisAdmissionReservations.findFirst(
    {
      where: eq(
        analysisAdmissionReservations.refreshItemId,
        input.refreshItemId,
      ),
    },
  );
  if (existing?.state === "active" && existing.leaseExpiresAt > input.now) {
    return (
      existing.worker === input.worker &&
      existing.releaseSetId === input.releaseSetId
    );
  }
  const leaseToken = input.leaseToken ?? crypto.randomUUID();
  const leaseExpiresAt = new Date(input.now.getTime() + 15 * 60_000);
  const capacity = capacityForWorker(input.env, input.worker);
  if (existing) {
    // An already registered execution owns its original weight, even after
    // a prior runtime expired the provisional lease. Do not reacquire it.
    const live = await input.db.get<{ item_id: string }>(sql`
      SELECT item_id FROM case_live_admissions WHERE item_id=${input.refreshItemId}
      AND worker=${input.worker}
    `);
    if (live) return true;
    const now = Math.floor(input.now.getTime() / 1_000);
    const renewed = await input.env.DB.prepare(
      `UPDATE analysis_admission_reservations
       SET state = 'active', lease_token = ?, lease_expires_at = ?,
           released_at = NULL, updated_at = ?
       WHERE id = ? AND lease_token = ? AND worker = ? AND release_set_id = ?
         AND (state IN ('expired', 'released') OR (state='active' AND lease_expires_at<=?))
         AND NOT EXISTS (SELECT 1 FROM case_live_admissions l WHERE l.item_id=refresh_item_id)
         AND ? >= ? + COALESCE((
           SELECT SUM(a.weight) FROM analysis_admission_reservations a
           WHERE a.worker = ? AND ((a.state='active' AND a.lease_expires_at > ?)
             OR EXISTS (SELECT 1 FROM case_live_admissions l WHERE l.item_id=a.refresh_item_id))
         ), 0)`,
    )
      .bind(
        leaseToken,
        Math.floor(leaseExpiresAt.getTime() / 1_000),
        now,
        existing.id,
        existing.leaseToken,
        input.worker,
        input.releaseSetId,
        now,
        capacity,
        input.weight,
        input.worker,
        now,
      )
      .run();
    return Number(renewed.meta.changes ?? 0) === 1;
  }
  const statement = input.env.DB.prepare(
    `INSERT INTO analysis_admission_reservations
      (id, refresh_item_id, release_set_id, worker, weight, state,
       lease_token, lease_expires_at, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?
     WHERE ? >= ? + COALESCE((
       SELECT SUM(a.weight) FROM analysis_admission_reservations a
       WHERE a.worker = ? AND ((a.state='active' AND a.lease_expires_at > ?)
         OR EXISTS (SELECT 1 FROM case_live_admissions l WHERE l.item_id=a.refresh_item_id))
     ), 0)
     ON CONFLICT(refresh_item_id) DO NOTHING`,
  ).bind(
    crypto.randomUUID(),
    input.refreshItemId,
    input.releaseSetId,
    input.worker,
    input.weight,
    leaseToken,
    Math.floor(leaseExpiresAt.getTime() / 1_000),
    Math.floor(input.now.getTime() / 1_000),
    Math.floor(input.now.getTime() / 1_000),
    capacity,
    input.weight,
    input.worker,
    Math.floor(input.now.getTime() / 1_000),
  );
  const result = await statement.run();
  return Number(result.meta.changes ?? 0) === 1;
}

export async function createReviewTask(
  db: WorkerDb,
  input: {
    item: typeof caseRefreshItems.$inferSelect;
    refresh: typeof caseRefreshes.$inferSelect;
    reason: string;
    now: Date;
  },
): Promise<void> {
  await db
    .insert(clinicalReviewTasks)
    .values({
      id: crypto.randomUUID(),
      patientId: input.refresh.patientId,
      refreshId: input.refresh.id,
      refreshItemId: input.item.id,
      kind:
        input.reason === "guideline_selection_required"
          ? "condition_ambiguity"
          : "missing_condition_evidence",
      status: "open",
      reasonCode: input.reason,
      inputFingerprint:
        input.item.workType === "molecular_tumor_board"
          ? mtbReviewFingerprint(input.item.id, input.item.retryGeneration)
          : input.reason === "missing_condition_evidence"
            ? `${input.refresh.snapshotId}:condition`
            : `${input.refresh.snapshotId}:${input.item.workType}`,
      policyVersion: input.refresh.policyVersion,
      evidenceReferences: "[]",
      createdAt: input.now,
      updatedAt: input.now,
    })
    .onConflictDoNothing();
}

export async function releaseAdmission(
  db: WorkerDb,
  refreshItemId: string,
  now: Date,
  condition?: { losingToken: string } | { itemRevision: number },
): Promise<void> {
  await db
    .update(analysisAdmissionReservations)
    .set({ state: "released", releasedAt: now, updatedAt: now })
    .where(
      and(
        eq(analysisAdmissionReservations.refreshItemId, refreshItemId),
        eq(analysisAdmissionReservations.state, "active"),
        sql`NOT EXISTS (SELECT 1 FROM case_live_admissions l WHERE l.item_id=${refreshItemId})`,
        condition && "losingToken" in condition
          ? and(
              eq(
                analysisAdmissionReservations.leaseToken,
                condition.losingToken,
              ),
              sql`EXISTS (SELECT 1 FROM case_refresh_items i JOIN case_refreshes r ON r.id=i.refresh_id
            WHERE i.id=${refreshItemId} AND i.status IN ('planned','retrying')
            AND r.reason_code='operator_paused')`,
            )
          : condition
            ? sql`EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.id=${refreshItemId}
              AND i.revision=${condition.itemRevision})`
            : undefined,
      ),
    );
}
