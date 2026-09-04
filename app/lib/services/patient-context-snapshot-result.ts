import { and, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as schema from "~/lib/database/schema";
import { patientContextSnapshots } from "~/lib/database/schema";

type Database = DrizzleD1Database<typeof schema>;

export function snapshotUpdateResult(
  hash: string,
  updated: boolean,
  snapshotId: string | null,
) {
  return { hash, updated, snapshotId };
}

export async function findPatientContextSnapshotId(
  db: Database,
  patientId: string,
  inputHash: string,
): Promise<string | null> {
  const [snapshot] = await db
    .select({ id: patientContextSnapshots.id })
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, inputHash),
      ),
    )
    .limit(1);
  return snapshot?.id ?? null;
}
