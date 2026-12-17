import { sql } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./identity-schema";

export const RELEASE_SET_STATUS_VALUES = [
  "prepared",
  "active",
  "retired",
] as const;
export const RELEASE_RUNTIME_MODE_VALUES = ["legacy", "case_refresh"] as const;

export const releaseSets = sqliteTable(
  "release_sets",
  {
    id: text("id").primaryKey(),
    gitSha: text("git_sha").notNull(),
    lockfileDigest: text("lockfile_digest").notNull(),
    migrationHighWaterMark: text("migration_high_water_mark").notNull(),
    manifestDigest: text("manifest_digest").notNull(),
    manifestSignature: text("manifest_signature"),
    runtimeMode: text("runtime_mode", { enum: RELEASE_RUNTIME_MODE_VALUES })
      .notNull()
      .default("case_refresh"),
    status: text("status", { enum: RELEASE_SET_STATUS_VALUES })
      .notNull()
      .default("prepared"),
    retainsExistingResults: integer("retains_existing_results", {
      mode: "boolean",
    })
      .notNull()
      .default(false),
    preparedBy: text("prepared_by").references(() => user.id, {
      onDelete: "set null",
    }),
    activatedBy: text("activated_by").references(() => user.id, {
      onDelete: "set null",
    }),
    preparedAt: integer("prepared_at", { mode: "timestamp" }),
    activatedAt: integer("activated_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("release_sets_active_unique")
      .on(table.status)
      .where(sql`${table.status} = 'active'`),
    uniqueIndex("release_sets_manifest_digest_unique").on(table.manifestDigest),
  ],
);
