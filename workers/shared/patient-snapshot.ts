import { getWorkerDb } from "@workers/shared/database";
import type { RouteContext } from "@workers/shared/router";
import { and, eq } from "drizzle-orm";
import { patientContextSnapshots } from "~/lib/database/schema";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";

export type SnapshotRecord = typeof patientContextSnapshots.$inferSelect;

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
  const records = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, contextHash),
      ),
    )
    .limit(1);

  return records[0] ?? null;
}
