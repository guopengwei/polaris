import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./identity-schema";

export const patientContextSnapshots = sqliteTable(
  "patient_context_snapshots",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    snapshotLevel: text("snapshot_level").notNull(),
    schemaVersion: integer("schema_version").notNull().default(1),
    inputHash: text("input_hash").notNull(),
    documentIds: text("document_ids"),
    documentCount: integer("document_count").notNull(),
    summary: text("summary").notNull(),
    metadata: text("metadata"),
    tokenCount: integer("token_count"),
    generatedAt: integer("generated_at", { mode: "timestamp" }).notNull(),
    lastAccessedAt: integer("last_accessed_at", {
      mode: "timestamp",
    }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_context_snapshot_unique").on(
      table.patientId,
      table.snapshotLevel,
      table.inputHash,
    ),
    index("patient_context_snapshot_accessed_idx").on(table.lastAccessedAt),
  ],
);
