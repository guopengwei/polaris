import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./identity-schema";
import { patientContextSnapshots } from "./snapshot-schema";
export const patientSnapshotHeads = sqliteTable(
  "patient_snapshot_heads",
  {
    patientId: text("patient_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    snapshotId: text("snapshot_id").references(
      () => patientContextSnapshots.id,
      {
        onDelete: "set null",
      },
    ),
    refreshAttemptedAt: integer("refresh_attempted_at", { mode: "timestamp" }),
    dirty: integer("dirty", { mode: "boolean" }).notNull().default(false),
    revision: integer("revision").notNull().default(0),
  },
  (table) => [
    index("patient_snapshot_heads_dirty_idx").on(
      table.dirty,
      table.refreshAttemptedAt,
    ),
  ],
);
