import { eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { patientSnapshotHeads } from "~/lib/database/schema";
import { getStoredPatientSnapshot } from "./patient-snapshot-storage.server";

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
