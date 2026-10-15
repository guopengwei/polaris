import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { llmJobs, user } from "./schema";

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

export const llmCacheEntries = sqliteTable(
  "llm_cache_entries",
  {
    cacheKey: text("cache_key").primaryKey(),
    namespace: text("namespace").notNull(),
    payload: text("payload").notNull(),
    version: integer("version").notNull().default(1),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("llm_cache_namespace_idx").on(table.namespace),
    index("llm_cache_expires_idx").on(table.expiresAt),
  ],
);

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

export const releaseSetMembers = sqliteTable(
  "release_set_members",
  {
    id: text("id").primaryKey(),
    releaseSetId: text("release_set_id")
      .notNull()
      .references(() => releaseSets.id, { onDelete: "cascade" }),
    workerName: text("worker_name").notNull(),
    workerVersionId: text("worker_version_id").notNull(),
    wranglerConfigDigest: text("wrangler_config_digest").notNull(),
    status: text("status", {
      enum: ["pending", "verified", "mismatch", "missing"],
    })
      .notNull()
      .default("pending"),
    verifiedAt: integer("verified_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("release_set_members_worker_unique").on(
      table.releaseSetId,
      table.workerName,
    ),
    index("release_set_members_status_idx").on(
      table.releaseSetId,
      table.status,
    ),
  ],
);

export const ANALYSIS_REPORT_FAMILY_VALUES = [
  "guideline_recommendation",
  "guideline_analysis",
  "second_opinion",
  "trial_candidate_assessment",
  "molecular_tumor_board",
  "deep_search",
  "patient_education",
  "his_export",
] as const;

export const releaseContracts = sqliteTable(
  "release_contracts",
  {
    id: text("id").primaryKey(),
    releaseSetId: text("release_set_id")
      .notNull()
      .references(() => releaseSets.id, { onDelete: "cascade" }),
    reportFamily: text("report_family", {
      enum: ANALYSIS_REPORT_FAMILY_VALUES,
    }).notNull(),
    model: text("model").notNull(),
    promptVersion: integer("prompt_version").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    policyVersion: text("policy_version").notNull(),
    requiresPdf: integer("requires_pdf", { mode: "boolean" })
      .notNull()
      .default(true),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("release_contracts_family_unique").on(
      table.releaseSetId,
      table.reportFamily,
    ),
    index("release_contracts_family_idx").on(table.reportFamily),
  ],
);

export const releaseActivations = sqliteTable("release_activations", {
  id: text("id").primaryKey(),
  activeReleaseSetId: text("active_release_set_id")
    .notNull()
    .references(() => releaseSets.id, { onDelete: "restrict" }),
  previousReleaseSetId: text("previous_release_set_id").references(
    () => releaseSets.id,
    { onDelete: "restrict" },
  ),
  revision: integer("revision").notNull().default(1),
  activatedBy: text("activated_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  activatedAt: integer("activated_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const releaseSetEvents = sqliteTable(
  "release_set_events",
  {
    eventId: text("event_id").primaryKey(),
    releaseSetId: text("release_set_id")
      .notNull()
      .references(() => releaseSets.id, { onDelete: "restrict" }),
    previousReleaseSetId: text("previous_release_set_id").references(
      () => releaseSets.id,
      { onDelete: "restrict" },
    ),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    eventType: text("event_type", {
      enum: ["activated", "rolled_back"],
    }).notNull(),
    revision: integer("revision").notNull(),
    reason: text("reason").notNull(),
    occurredAt: integer("occurred_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("release_set_events_release_idx").on(
      table.releaseSetId,
      table.occurredAt,
    ),
  ],
);

export const CASE_REFRESH_TRIGGER_VALUES = [
  "user_request",
  "document_change",
  "release_change",
  "operator",
  "clinical_rework",
] as const;

export const CASE_REFRESH_STATUS_VALUES = [
  "planned",
  "waiting_for_review",
  "queued",
  "running",
  "completed",
  "partial",
  "failed",
  "excluded",
  "canceled",
] as const;

export const REFRESH_ITEM_STATUS_VALUES = [
  "planned",
  "blocked",
  "admitted",
  "queued",
  "running",
  "retrying",
  "completed",
  "not_applicable",
  "review_required",
  "failed",
  "excluded",
  "canceled",
] as const;

export const caseRefreshes = sqliteTable(
  "case_refreshes",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    trigger: text("trigger", { enum: CASE_REFRESH_TRIGGER_VALUES }).notNull(),
    actorKind: text("actor_kind", { enum: ["user", "system"] }).notNull(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    billingOwnerId: text("billing_owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    snapshotId: text("snapshot_id")
      .notNull()
      .references(() => patientContextSnapshots.id, { onDelete: "restrict" }),
    releaseSetId: text("release_set_id")
      .notNull()
      .references(() => releaseSets.id, { onDelete: "restrict" }),
    policyVersion: text("policy_version").notNull(),
    status: text("status", { enum: CASE_REFRESH_STATUS_VALUES })
      .notNull()
      .default("planned"),
    idempotencyKey: text("idempotency_key").notNull(),
    // Durable append-only requests and the initialization publication boundary.
    planningCommand: text("planning_command"),
    planningRevision: integer("planning_revision").notNull().default(1),
    initializedRevision: integer("initialized_revision").notNull().default(0),
    language: text("language").notNull().default("en"),
    blockerFingerprint: text("blocker_fingerprint"),
    exclusionFingerprint: text("exclusion_fingerprint"),
    reasonCode: text("reason_code"),
    dispatchGeneration: integer("dispatch_generation").notNull().default(1),
    dispatchPendingAt: integer("dispatch_pending_at", { mode: "timestamp" }),
    queueEnqueuedAt: integer("queue_enqueued_at", { mode: "timestamp" }),
    dispatchAttempts: integer("dispatch_attempts").notNull().default(0),
    lastDispatchError: text("last_dispatch_error"),
    revision: integer("revision").notNull().default(1),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("case_refreshes_idempotency_unique").on(table.idempotencyKey),
    uniqueIndex("case_refreshes_active_patient_release_unique")
      .on(table.patientId, table.snapshotId, table.releaseSetId)
      .where(
        sql`${table.status} IN ('planned', 'waiting_for_review', 'queued', 'running')`,
      ),
    index("case_refreshes_patient_status_idx").on(
      table.patientId,
      table.status,
      table.createdAt,
    ),
    index("case_refreshes_release_status_idx").on(
      table.releaseSetId,
      table.status,
    ),
  ],
);

export const caseRefreshItems = sqliteTable(
  "case_refresh_items",
  {
    id: text("id").primaryKey(),
    refreshId: text("refresh_id")
      .notNull()
      .references(() => caseRefreshes.id, { onDelete: "cascade" }),
    sequence: integer("sequence").notNull(),
    workType: text("work_type", {
      enum: ANALYSIS_REPORT_FAMILY_VALUES,
    }).notNull(),
    sourceArtifactKind: text("source_artifact_kind"),
    sourceArtifactId: text("source_artifact_id"),
    supersededArtifactKind: text("superseded_artifact_kind"),
    supersededArtifactId: text("superseded_artifact_id"),
    canonicalJobId: text("canonical_job_id").references(() => llmJobs.id, {
      onDelete: "set null",
    }),
    resultArtifactKind: text("result_artifact_kind"),
    resultArtifactId: text("result_artifact_id"),
    retryGeneration: integer("retry_generation").notNull().default(1),
    paymentRecordId: text("payment_record_id"),
    initializedAt: integer("initialized_at", { mode: "timestamp" }),
    planningRevision: integer("planning_revision").notNull().default(1),
    admissionWeight: integer("admission_weight").notNull(),
    status: text("status", { enum: REFRESH_ITEM_STATUS_VALUES })
      .notNull()
      .default("planned"),
    terminalReason: text("terminal_reason"),
    failureCategory: text("failure_category"),
    failureCode: text("failure_code"),
    failurePhase: text("failure_phase"),
    failureRetryable: integer("failure_retryable", { mode: "boolean" }),
    diagnosticFingerprint: text("diagnostic_fingerprint"),
    revision: integer("revision").notNull().default(1),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("case_refresh_items_work_unique").on(
      table.refreshId,
      table.workType,
    ),
    uniqueIndex("case_refresh_items_job_unique").on(table.canonicalJobId),
    index("case_refresh_items_status_idx").on(table.status, table.updatedAt),
  ],
);

export const caseRefreshDependencies = sqliteTable(
  "case_refresh_dependencies",
  {
    id: text("id").primaryKey(),
    refreshId: text("refresh_id")
      .notNull()
      .references(() => caseRefreshes.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => caseRefreshItems.id, { onDelete: "cascade" }),
    prerequisiteItemId: text("prerequisite_item_id")
      .notNull()
      .references(() => caseRefreshItems.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("case_refresh_dependencies_edge_unique").on(
      table.itemId,
      table.prerequisiteItemId,
    ),
    index("case_refresh_dependencies_refresh_idx").on(table.refreshId),
  ],
);

export const caseRefreshEvents = sqliteTable(
  "case_refresh_events",
  {
    eventId: text("event_id").primaryKey(),
    refreshId: text("refresh_id")
      .notNull()
      .references(() => caseRefreshes.id, { onDelete: "cascade" }),
    refreshItemId: text("refresh_item_id").references(
      () => caseRefreshItems.id,
      { onDelete: "set null" },
    ),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").notNull(),
    fromState: text("from_state"),
    toState: text("to_state"),
    revision: integer("revision").notNull(),
    reasonCode: text("reason_code"),
    failureCode: text("failure_code"),
    occurredAt: integer("occurred_at", { mode: "timestamp" }).notNull(),
    acceptedAt: integer("accepted_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("case_refresh_events_refresh_idx").on(
      table.refreshId,
      table.occurredAt,
    ),
    index("case_refresh_events_item_idx").on(table.refreshItemId),
  ],
);

export const analysisArtifactProvenance = sqliteTable(
  "analysis_artifact_provenance",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    reportFamily: text("report_family", {
      enum: ANALYSIS_REPORT_FAMILY_VALUES,
    }).notNull(),
    artifactKind: text("artifact_kind").notNull(),
    artifactId: text("artifact_id").notNull(),
    snapshotId: text("snapshot_id").references(
      () => patientContextSnapshots.id,
      { onDelete: "restrict" },
    ),
    releaseSetId: text("release_set_id").references(() => releaseSets.id, {
      onDelete: "restrict",
    }),
    releaseContractId: text("release_contract_id").references(
      () => releaseContracts.id,
      { onDelete: "restrict" },
    ),
    model: text("model").notNull(),
    promptVersion: integer("prompt_version").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    policyVersion: text("policy_version").notNull(),
    refreshItemId: text("refresh_item_id").references(
      () => caseRefreshItems.id,
      { onDelete: "set null" },
    ),
    supersedesProvenanceId: text("supersedes_provenance_id").references(
      (): AnySQLiteColumn => analysisArtifactProvenance.id,
      { onDelete: "set null" },
    ),
    resultValidatedAt: integer("result_validated_at", { mode: "timestamp" }),
    pdfValidatedAt: integer("pdf_validated_at", { mode: "timestamp" }),
    generatedAt: integer("generated_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("analysis_artifact_provenance_identity_unique").on(
      table.artifactKind,
      table.artifactId,
    ),
    index("analysis_artifact_provenance_patient_family_idx").on(
      table.patientId,
      table.reportFamily,
      table.generatedAt,
    ),
  ],
);

export const ANALYSIS_CURRENTNESS_VALUES = [
  "current",
  "refreshing",
  "stale",
  "review_required",
  "failed",
  "not_applicable",
  "excluded",
  "not_started",
] as const;

export const patientAnalysisState = sqliteTable(
  "patient_analysis_state",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    reportFamily: text("report_family", {
      enum: ANALYSIS_REPORT_FAMILY_VALUES,
    }).notNull(),
    currentness: text("currentness", {
      enum: ANALYSIS_CURRENTNESS_VALUES,
    })
      .notNull()
      .default("not_started"),
    artifactProvenanceId: text("artifact_provenance_id").references(
      () => analysisArtifactProvenance.id,
      { onDelete: "set null" },
    ),
    artifactId: text("artifact_id"),
    refreshId: text("refresh_id").references(() => caseRefreshes.id, {
      onDelete: "set null",
    }),
    refreshItemId: text("refresh_item_id").references(
      () => caseRefreshItems.id,
      { onDelete: "set null" },
    ),
    snapshotId: text("snapshot_id").references(
      () => patientContextSnapshots.id,
      { onDelete: "set null" },
    ),
    releaseSetId: text("release_set_id").references(() => releaseSets.id, {
      onDelete: "set null",
    }),
    reasonCode: text("reason_code"),
    generatedAt: integer("generated_at", { mode: "timestamp" }),
    revision: integer("revision").notNull().default(1),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_analysis_state_family_unique").on(
      table.patientId,
      table.reportFamily,
    ),
    index("patient_analysis_state_currentness_idx").on(
      table.currentness,
      table.updatedAt,
    ),
  ],
);

export const CLINICAL_REVIEW_KIND_VALUES = [
  "condition_ambiguity",
  "missing_condition_evidence",
  "document_review",
  "exhausted_trial_assessment",
  "migration_ambiguity",
] as const;

export const clinicalReviewTasks = sqliteTable(
  "clinical_review_tasks",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    refreshId: text("refresh_id").references(() => caseRefreshes.id, {
      onDelete: "set null",
    }),
    refreshItemId: text("refresh_item_id").references(
      () => caseRefreshItems.id,
      { onDelete: "set null" },
    ),
    kind: text("kind", { enum: CLINICAL_REVIEW_KIND_VALUES }).notNull(),
    status: text("status", {
      enum: ["open", "claimed", "resolved", "excluded", "superseded"],
    })
      .notNull()
      .default("open"),
    assignedTo: text("assigned_to").references(() => user.id, {
      onDelete: "set null",
    }),
    inputFingerprint: text("input_fingerprint").notNull(),
    policyVersion: text("policy_version").notNull(),
    evidenceReferences: text("evidence_references").notNull().default("[]"),
    reasonCode: text("reason_code"),
    sourceDocumentId: text("source_document_id"),
    reviewerAuthority: text("reviewer_authority"),
    supersedesTaskId: text("supersedes_task_id"),
    resolutionCode: text("resolution_code"),
    resolution: text("resolution"),
    exclusionReason: text("exclusion_reason"),
    revision: integer("revision").notNull().default(1),
    claimedAt: integer("claimed_at", { mode: "timestamp" }),
    resolvedAt: integer("resolved_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("clinical_review_tasks_input_unique").on(
      table.patientId,
      table.kind,
      table.inputFingerprint,
      table.policyVersion,
    ),
    index("clinical_review_tasks_queue_idx").on(table.status, table.createdAt),
    index("clinical_review_tasks_patient_idx").on(
      table.patientId,
      table.status,
    ),
  ],
);

export const clinicalReviewEvents = sqliteTable(
  "clinical_review_events",
  {
    eventId: text("event_id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => clinicalReviewTasks.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    eventType: text("event_type").notNull(),
    fromState: text("from_state"),
    toState: text("to_state").notNull(),
    revision: integer("revision").notNull(),
    reasonCode: text("reason_code").notNull(),
    occurredAt: integer("occurred_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("clinical_review_events_task_idx").on(table.taskId, table.occurredAt),
  ],
);

export const analysisAdmissionReservations = sqliteTable(
  "analysis_admission_reservations",
  {
    id: text("id").primaryKey(),
    refreshItemId: text("refresh_item_id")
      .notNull()
      .references(() => caseRefreshItems.id, { onDelete: "cascade" }),
    releaseSetId: text("release_set_id")
      .notNull()
      .references(() => releaseSets.id, { onDelete: "restrict" }),
    worker: text("worker").notNull(),
    weight: integer("weight").notNull(),
    state: text("state", { enum: ["active", "released", "expired"] })
      .notNull()
      .default("active"),
    leaseToken: text("lease_token").notNull(),
    leaseExpiresAt: integer("lease_expires_at", {
      mode: "timestamp",
    }).notNull(),
    releasedAt: integer("released_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("analysis_admission_reservations_item_unique").on(
      table.refreshItemId,
    ),
    index("analysis_admission_reservations_capacity_idx").on(
      table.releaseSetId,
      table.worker,
      table.state,
      table.leaseExpiresAt,
    ),
    index("analysis_admission_reservations_worker_capacity_idx").on(
      table.worker,
      table.state,
      table.leaseExpiresAt,
    ),
  ],
);

export const caseRefreshMigrationCohorts = sqliteTable(
  "case_refresh_migration_cohorts",
  {
    id: text("id").primaryKey(),
    status: text("status", {
      enum: ["pending", "processing", "completed", "failed"],
    })
      .notNull()
      .default("pending"),
    phase: text("phase", {
      enum: ["inventory", "project", "delta", "verify"],
    })
      .notNull()
      .default("inventory"),
    adminUserId: text("admin_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    reason: text("reason").notNull().default("operator_requested"),
    cursor: text("cursor"),
    highWaterMark: integer("high_water_mark", { mode: "timestamp" }).notNull(),
    scannedCount: integer("scanned_count").notNull().default(0),
    representedCount: integer("represented_count").notNull().default(0),
    reviewBlockedCount: integer("review_blocked_count").notNull().default(0),
    consecutiveZeroScans: integer("consecutive_zero_scans")
      .notNull()
      .default(0),
    lastError: text("last_error"),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("case_refresh_migration_cohorts_status_idx").on(
      table.status,
      table.phase,
    ),
  ],
);

export const caseRefreshHistoryInventory = sqliteTable(
  "case_refresh_history_inventory",
  {
    id: text("id").primaryKey(),
    cohortId: text("cohort_id")
      .notNull()
      .references(() => caseRefreshMigrationCohorts.id, {
        onDelete: "cascade",
      }),
    sourceType: text("source_type").notNull(),
    sourceId: text("source_id").notNull(),
    patientId: text("patient_id").references(() => user.id, {
      onDelete: "restrict",
    }),
    disposition: text("disposition", {
      enum: ["represented", "review_blocked"],
    }).notNull(),
    representationType: text("representation_type").notNull(),
    representationId: text("representation_id"),
    fingerprint: text("fingerprint").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("case_refresh_history_inventory_source_unique").on(
      table.sourceType,
      table.sourceId,
    ),
    index("case_refresh_history_inventory_cohort_idx").on(
      table.cohortId,
      table.disposition,
    ),
  ],
);

export const trialMatchManifests = sqliteTable(
  "trial_match_manifests",
  {
    jobId: text("job_id").primaryKey(),
    schemaVersion: integer("schema_version").notNull().default(1),
    searchArtifactKey: text("search_artifact_key").notNull(),
    searchSha256: text("search_sha256").notNull(),
    searchSizeBytes: integer("search_size_bytes").notNull(),
    currentBatchIndex: integer("current_batch_index").notNull().default(0),
    totalBatches: integer("total_batches").notNull(),
    status: text("status", {
      enum: ["ready", "complete", "missing", "corrupt"],
    })
      .notNull()
      .default("ready"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("trial_match_manifests_search_key_unique").on(
      table.searchArtifactKey,
    ),
    index("trial_match_manifests_status_idx").on(table.status, table.updatedAt),
  ],
);

export const trialMatchAssessmentBatches = sqliteTable(
  "trial_match_assessment_batches",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id")
      .notNull()
      .references(() => trialMatchManifests.jobId, { onDelete: "cascade" }),
    batchIndex: integer("batch_index").notNull(),
    inputArtifactKey: text("input_artifact_key").notNull(),
    inputSha256: text("input_sha256").notNull(),
    inputSizeBytes: integer("input_size_bytes").notNull(),
    resultArtifactKey: text("result_artifact_key"),
    resultSha256: text("result_sha256"),
    resultSizeBytes: integer("result_size_bytes"),
    status: text("status", {
      enum: [
        "pending",
        "processing",
        "completed",
        "failed",
        "missing",
        "corrupt",
      ],
    })
      .notNull()
      .default("pending"),
    attempts: integer("attempts").notNull().default(0),
    leaseToken: text("lease_token"),
    leaseExpiresAt: integer("lease_expires_at"),
    nextRetryAt: integer("next_retry_at").notNull().default(0),
    failureCode: text("failure_code"),
    resultCount: integer("result_count").notNull().default(0),
    durationMs: integer("duration_ms"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("trial_match_assessment_batches_job_index_unique").on(
      table.jobId,
      table.batchIndex,
    ),
    uniqueIndex("trial_match_assessment_batches_input_key_unique").on(
      table.inputArtifactKey,
    ),
    uniqueIndex("trial_match_assessment_batches_result_key_unique").on(
      table.resultArtifactKey,
    ),
    index("trial_match_assessment_batches_active_idx").on(
      table.status,
      table.leaseExpiresAt,
    ),
    index("trial_match_assessment_batches_status_idx").on(
      table.jobId,
      table.status,
    ),
  ],
);

// Immutable commands and phase receipts; owning records remain the issue status.
export const patientResolutionCommands = sqliteTable(
  "patient_resolution_commands",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id),
    issueId: text("issue_id").notNull(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id),
    reviewerAuthority: text("reviewer_authority").notNull(),
    decision: text("decision").notNull(),
    evidenceReferences: text("evidence_references").notNull(),
    sourceRevision: integer("source_revision").notNull(),
    sourceFingerprint: text("source_fingerprint").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    commandHash: text("command_hash").notNull(),
    commandKind: text("command_kind", {
      enum: ["resolve", "retry", "draft"],
    }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_resolution_idempotency").on(
      table.patientId,
      table.idempotencyKey,
    ),
    uniqueIndex("patient_resolution_revision")
      .on(table.issueId, table.sourceRevision)
      .where(sql`${table.commandKind} <> 'draft'`),
    index("patient_resolution_retry_window").on(
      table.patientId,
      table.commandKind,
      table.createdAt,
    ),
  ],
);

export const patientResolutionPhases = sqliteTable(
  "patient_resolution_phases",
  {
    id: text("id").primaryKey(),
    commandId: text("command_id")
      .notNull()
      .references(() => patientResolutionCommands.id),
    phase: text("phase", {
      enum: [
        "document_ready",
        "evidence_applied",
        "snapshot_rebuilt",
        "work_resumed",
        "superseded",
        "complete",
      ],
    }).notNull(),
    snapshotId: text("snapshot_id"),
    refreshId: text("refresh_id"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_resolution_phase_once").on(
      table.commandId,
      table.phase,
    ),
  ],
);

export const patientConditionDecisions = sqliteTable(
  "patient_condition_decisions",
  {
    id: text("id")
      .primaryKey()
      .references(() => patientResolutionCommands.id),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id),
    label: text("label").notNull(),
    provenance: text("provenance", {
      enum: ["record", "personal_knowledge"],
    }).notNull(),
    sourceDocumentId: text("source_document_id"),
    sourceJobId: text("source_job_id"),
    reviewerAuthority: text("reviewer_authority").notNull(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id),
    supersedesDecisionId: text("supersedes_decision_id"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("patient_condition_decision_history").on(
      table.patientId,
      table.createdAt,
    ),
  ],
);
