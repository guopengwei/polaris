import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./identity-schema";
import { releaseSets } from "./release-schema";

export const llmJobs = sqliteTable(
  "llm_jobs",
  {
    id: text("id").primaryKey(),
    worker: text("worker").notNull(),
    jobType: text("job_type").notNull(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    requestedBy: text("requested_by").references(() => user.id, {
      onDelete: "set null",
    }),
    status: text("status", {
      enum: ["queued", "processing", "completed", "failed", "canceled"],
    })
      .notNull()
      .default("queued"),
    phase: text("phase").notNull().default("default"),
    priority: text("priority", { enum: ["background", "interactive"] })
      .notNull()
      .default("interactive"),
    attempt: integer("attempt").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    sweepAttempts: integer("sweep_attempts").notNull().default(0),
    dispatchGeneration: integer("dispatch_generation").notNull().default(1),
    dispatchAttempts: integer("dispatch_attempts").notNull().default(0),
    dispatchPendingAt: integer("dispatch_pending_at", { mode: "timestamp" }),
    queueEnqueuedAt: integer("queue_enqueued_at", { mode: "timestamp" }),
    lastDispatchError: text("last_dispatch_error"),
    traceId: text("trace_id"),
    requestKey: text("request_key"),
    idempotencyKey: text("idempotency_key"),
    payload: text("payload"),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    refreshItemId: text("refresh_item_id"),
    ownerKind: text("owner_kind", {
      enum: ["patient", "initiating_actor", "system"],
    }),
    ownerId: text("owner_id"),
    releaseSetId: text("release_set_id").references(() => releaseSets.id, {
      onDelete: "restrict",
    }),
    policyVersion: text("policy_version"),
    terminalOutcome: text("terminal_outcome"),
    resultRef: text("result_ref"),
    pdfKey: text("pdf_key"),
    lastError: text("last_error"),
    failureCategory: text("failure_category", {
      enum: [
        "input",
        "authorization",
        "capacity",
        "provider",
        "validation",
        "storage",
        "dispatch",
        "orchestration",
      ],
    }),
    failureCode: text("failure_code"),
    failurePhase: text("failure_phase"),
    failureRetryable: integer("failure_retryable", { mode: "boolean" }),
    diagnosticFingerprint: text("diagnostic_fingerprint"),
    providerDiagnostics: text("provider_diagnostics"),
    providerRetryAt: integer("provider_retry_at", { mode: "timestamp" }),
    availableAt: integer("available_at", { mode: "timestamp" }).notNull(),
    queuedAt: integer("queued_at", { mode: "timestamp" }).notNull(),
    claimedAt: integer("claimed_at", { mode: "timestamp" }),
    leaseExpiresAt: integer("lease_expires_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    legacyTable: text("legacy_table"),
    legacyJobId: text("legacy_job_id"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("llm_jobs_worker_status_available_idx").on(
      table.worker,
      table.status,
      table.availableAt,
    ),
    index("llm_jobs_worker_dispatch_pending_idx").on(
      table.worker,
      table.status,
      table.queueEnqueuedAt,
      table.dispatchPendingAt,
    ),
    index("llm_jobs_patient_created_idx").on(table.patientId, table.createdAt),
    index("llm_jobs_refresh_item_idx").on(table.refreshItemId),
    index("llm_jobs_release_status_idx").on(table.releaseSetId, table.status),
    index("llm_jobs_request_identity_idx").on(
      table.worker,
      table.jobType,
      table.patientId,
      table.requestKey,
      table.createdAt,
    ),
    uniqueIndex("llm_jobs_active_request_key_unique")
      .on(table.worker, table.jobType, table.patientId, table.requestKey)
      .where(
        sql`${table.requestKey} IS NOT NULL AND ${table.status} IN ('queued', 'processing')`,
      ),
    uniqueIndex("llm_jobs_idempotency_key_unique")
      .on(table.idempotencyKey)
      .where(sql`${table.idempotencyKey} IS NOT NULL`),
  ],
);
