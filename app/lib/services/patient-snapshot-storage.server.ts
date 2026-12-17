import { and, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  patientContextSnapshots,
  patientSnapshotHeads,
  user,
} from "~/lib/database/schema";

/** D1 timestamps have second precision; insertion order breaks same-second ties. */
export async function getStoredPatientSnapshot(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
) {
  // Shared with the resolution command's atomic INSERT guard. A dirty or
  // explicitly cleared head may never resurrect an older historical row.
  const [snapshot] = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        sql`${patientContextSnapshots.id} = (SELECT snapshot_id FROM patient_snapshot_selection WHERE patient_id = ${patientId} AND dirty = 0)`,
      ),
    )
    .limit(1);
  return snapshot;
}

/** Read before aggregating so an intervening publisher invalidates stale work. */
export async function readSnapshotPublication(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
) {
  const patient = await db.query.user.findFirst({
    where: eq(user.id, patientId),
    columns: { id: true },
  });
  if (!patient) return null;
  const current = await getStoredPatientSnapshot(db, patientId);
  await db
    .insert(patientSnapshotHeads)
    .values({ patientId, snapshotId: current?.id ?? null })
    .onConflictDoNothing();
  return (
    (await db.query.patientSnapshotHeads.findFirst({
      where: eq(patientSnapshotHeads.patientId, patientId),
    })) ?? null
  );
}
export async function publishSnapshotHead(
  db: DrizzleD1Database<typeof schema>,
  head: typeof patientSnapshotHeads.$inferSelect,
  snapshotId: string | null,
) {
  const [updated] = await db
    .update(patientSnapshotHeads)
    .set({ snapshotId, dirty: false, revision: head.revision + 1 })
    .where(
      and(
        eq(patientSnapshotHeads.patientId, head.patientId),
        eq(patientSnapshotHeads.revision, head.revision),
      ),
    )
    .returning();
  return Boolean(updated);
}

/** Return the canonical row even if a competing insert won the unique hash. */
export async function loadSnapshotByHashFromDb(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
  inputHash: string,
) {
  const [snapshot] = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, inputHash),
      ),
    )
    .limit(1);
  return snapshot ?? null;
}
