import { and, desc, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  patientContextSnapshots,
  patientSnapshotHeads,
  user,
} from "~/lib/database/schema";

/** D1 timestamps have second precision; insertion order breaks same-second ties. */
async function getStoredPatientSnapshot(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
) {
  const head = await db.query.patientSnapshotHeads.findFirst({
    where: eq(patientSnapshotHeads.patientId, patientId),
  });
  if (head?.snapshotId)
    return db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.id, head.snapshotId),
    });
  const [snapshot] = await db
    .select()
    .from(patientContextSnapshots)
    .where(eq(patientContextSnapshots.patientId, patientId))
    .orderBy(
      desc(patientContextSnapshots.generatedAt),
      desc(patientContextSnapshots.createdAt),
      sql`${patientContextSnapshots}.rowid DESC`,
    )
    .limit(1);
  return snapshot;
}

export async function getLatestPatientSnapshot(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
) {
  const head = await db.query.patientSnapshotHeads.findFirst({
    where: eq(patientSnapshotHeads.patientId, patientId),
  });
  if (head?.dirty) {
    const { ensureLatestSnapshot } = await import("./patient-context.server");
    return (await ensureLatestSnapshot(db, patientId)) ?? undefined;
  }
  return getStoredPatientSnapshot(db, patientId);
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

/** Bounded, durable recovery after a mutation's immediate rebuild fails. */
export async function reconcileDirtyPatientSnapshots(
  db: DrizzleD1Database<typeof schema>,
) {
  const pending = await db.query.patientSnapshotHeads.findMany({
    where: eq(patientSnapshotHeads.dirty, true),
    limit: 50,
    orderBy: [sql`coalesce(${patientSnapshotHeads.refreshAttemptedAt}, 0) ASC`],
  });
  const { ensureLatestSnapshot } = await import("./patient-context.server");
  for (const head of pending) {
    await db
      .update(patientSnapshotHeads)
      .set({ refreshAttemptedAt: new Date() })
      .where(eq(patientSnapshotHeads.patientId, head.patientId));
    try {
      await ensureLatestSnapshot(db, head.patientId);
    } catch {
      /* Durable dirty bit survives; isolate poisoned rows. */
    }
  }
}
