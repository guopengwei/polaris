import { desc, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { patientContextSnapshots } from "~/lib/database/schema";
/** D1 timestamps have second precision; insertion order breaks same-second ties. */
export async function getLatestPatientSnapshot(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
) {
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
