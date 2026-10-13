import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { patientContextSnapshots, user } from "./schema";
export const patientSnapshotHeads = sqliteTable("patient_snapshot_heads", {
  patientId: text("patient_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  snapshotId: text("snapshot_id").references(() => patientContextSnapshots.id, {
    onDelete: "set null",
  }),
  revision: integer("revision").notNull().default(0),
});
