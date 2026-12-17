import { requireSnapshotLineage } from "@workers/shared/analysis-lineage";
import { getWorkerDb } from "@workers/shared/database";
import type { RouteContext } from "@workers/shared/router";
import { and, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { patientContextSnapshots } from "~/lib/database/schema";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";

import { loadSnapshotByHashFromDb } from "~/lib/services/patient-snapshot-storage.server";

export { loadSnapshotByHashFromDb };

export type SnapshotRecord = typeof patientContextSnapshots.$inferSelect;
type WorkerDb = DrizzleD1Database<typeof schema>;

export async function loadLatestSnapshot<E extends Env>(
  context: RouteContext<E>,
  patientId: string,
): Promise<SnapshotRecord | null> {
  const db = getWorkerDb(context.env);
  return ensureLatestSnapshot(db, patientId);
}

export async function loadSnapshotByHash<E extends Env>(
  context: RouteContext<E>,
  patientId: string,
  contextHash: string,
): Promise<SnapshotRecord | null> {
  const db = getWorkerDb(context.env);
  return loadSnapshotByHashFromDb(db, patientId, contextHash);
}

export async function loadRequiredSnapshotLineage<E extends Env>(
  context: RouteContext<E>,
  patientId: string,
  contextHash: string | null,
) {
  const snapshot = contextHash
    ? await loadSnapshotByHash(context, patientId, contextHash)
    : null;
  if (!snapshot) throw new Error("analysis_source_manifest_required");
  return requireSnapshotLineage(patientId, snapshot);
}

export async function loadSnapshotByIdFromDb(
  db: WorkerDb,
  patientId: string,
  snapshotId: string,
): Promise<SnapshotRecord | null> {
  const records = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.id, snapshotId),
        eq(patientContextSnapshots.patientId, patientId),
      ),
    )
    .limit(1);

  return records[0] ?? null;
}
