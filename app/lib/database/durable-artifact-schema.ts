import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const trialMatchCheckpoints = sqliteTable(
  "trial_match_checkpoints",
  {
    jobId: text("job_id").primaryKey(),
    phase: text("phase", { enum: ["search", "assess", "finalize"] }).notNull(),
    cursor: integer("cursor").notNull().default(0),
    schemaVersion: integer("schema_version").notNull(),
    artifactKey: text("artifact_key").notNull(),
    sha256: text("sha256").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    status: text("status", {
      enum: ["ready", "corrupt", "missing", "complete"],
    })
      .notNull()
      .default("ready"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("trial_match_checkpoints_artifact_key_unique").on(
      table.artifactKey,
    ),
    index("trial_match_checkpoints_status_updated_idx").on(
      table.status,
      table.updatedAt,
    ),
  ],
);

export const artifactDeletionJobs = sqliteTable(
  "artifact_deletion_jobs",
  {
    id: text("id").primaryKey(),
    sourceType: text("source_type").notNull(),
    sourceId: text("source_id").notNull(),
    status: text("status", {
      enum: ["preparing", "pending", "processing", "completed", "failed"],
    })
      .notNull()
      .default("preparing"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: integer("next_attempt_at", { mode: "timestamp" }),
    lastError: text("last_error"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
    completedAt: integer("completed_at", { mode: "timestamp" }),
  },
  (table) => [
    uniqueIndex("artifact_deletion_jobs_source_unique").on(
      table.sourceType,
      table.sourceId,
    ),
    index("artifact_deletion_jobs_status_retry_idx").on(
      table.status,
      table.nextAttemptAt,
    ),
  ],
);

export const artifactDeletionItems = sqliteTable(
  "artifact_deletion_items",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id")
      .notNull()
      .references(() => artifactDeletionJobs.id, { onDelete: "cascade" }),
    artifactType: text("artifact_type").notNull(),
    artifactKey: text("artifact_key").notNull(),
    status: text("status", { enum: ["pending", "completed", "failed"] })
      .notNull()
      .default("pending"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
    completedAt: integer("completed_at", { mode: "timestamp" }),
  },
  (table) => [
    uniqueIndex("artifact_deletion_items_job_key_unique").on(
      table.jobId,
      table.artifactKey,
    ),
    index("artifact_deletion_items_job_status_idx").on(
      table.jobId,
      table.status,
    ),
  ],
);
