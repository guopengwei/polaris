import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { ALL_USER_ROLE_VALUES } from "~/lib/constants/roles";
import { patientContextSnapshots, releaseSets } from "./case-refresh-schema";

export * from "./caregiver-invitation-schema";
export * from "./case-refresh-schema";
export * from "./snapshot-head-schema";

// ---------------------------------------------------------------------------
// Better Auth core tables
// ---------------------------------------------------------------------------

export const user = sqliteTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: integer("emailVerified", { mode: "boolean" }).notNull(),
    image: text("image"),
    role: text("role", { enum: ALL_USER_ROLE_VALUES }).notNull(),
    // Account-level preference for UI + AI response language.
    preferredLanguage: text("preferredLanguage"),
    isProxy: integer("is_proxy", { mode: "boolean" }).notNull().default(false),
    isProfessional: integer("is_professional", { mode: "boolean" })
      .notNull()
      .default(false),
    professionalGrantedBy: text("professional_granted_by"),
    professionalGrantedAt: integer("professional_granted_at", {
      mode: "timestamp",
    }),
    proxyOwnerId: text("proxy_owner_id").references(
      (): AnySQLiteColumn => user.id,
    ),
    banned: integer("banned", { mode: "boolean" }).notNull().default(false),
    banReason: text("banReason"),
    banExpires: integer("banExpires", { mode: "timestamp" }),
    createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("user_email_idx").on(table.email),
    index("user_role_idx").on(table.role),
    index("user_proxy_owner_idx").on(table.proxyOwnerId),
    check(
      "user_email_format_check",
      sql`
 instr(${table.email}, '@') > 1
 AND instr(substr(${table.email}, instr(${table.email}, '@') + 1), '.') > 1
 `,
    ),
  ],
);

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ipAddress"),
    userAgent: text("userAgent"),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonatedBy"),
    createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("session_userId_idx").on(table.userId),
    index("session_token_idx").on(table.token),
    index("session_expires_at_idx").on(table.expiresAt),
    check(
      "session_expires_after_created",
      sql`${table.expiresAt} >= ${table.createdAt}`,
    ),
  ],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    issuer: text("issuer").notNull(),
    accountId: text("accountId").notNull(),
    providerId: text("providerId").notNull(),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("accessToken"),
    refreshToken: text("refreshToken"),
    idToken: text("idToken"),
    accessTokenExpiresAt: integer("accessTokenExpiresAt", {
      mode: "timestamp",
    }),
    refreshTokenExpiresAt: integer("refreshTokenExpiresAt", {
      mode: "timestamp",
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("account_userId_idx").on(table.userId),
    uniqueIndex("account_issuer_accountId_uidx").on(
      table.issuer,
      table.accountId,
    ),
  ],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
    createdAt: integer("createdAt", { mode: "timestamp" }),
    updatedAt: integer("updatedAt", { mode: "timestamp" }),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const rateLimit = sqliteTable(
  "rateLimit",
  {
    id: text("id").primaryKey(),
    key: text("key").notNull(),
    count: integer("count").notNull(),
    lastRequest: integer("lastRequest").notNull(),
  },
  (table) => [
    uniqueIndex("rateLimit_key_unique").on(table.key),
    index("rateLimit_last_request_idx").on(table.lastRequest),
    index("rateLimit_count_idx").on(table.count),
  ],
);

// ---------------------------------------------------------------------------
// Patient core data
// ---------------------------------------------------------------------------

export const patientProfiles = sqliteTable(
  "patient_profiles",
  {
    patientId: text("patient_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    preferredName: text("preferred_name"),
    preferredLanguage: text("preferred_language"),
    dateOfBirth: text("date_of_birth"),
    primaryDiagnosis: text("primary_diagnosis"),
    diagnosisStage: text("diagnosis_stage"),
    careFacility: text("care_facility"),
    oncologyLead: text("oncology_lead"),
    metadata: text("metadata"),
    carePlanVersion: integer("care_plan_version").notNull().default(1),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("patient_profiles_dob_idx").on(table.dateOfBirth),
    index("patient_profiles_care_plan_idx").on(table.carePlanVersion),
  ],
);

export const careTeamMembers = sqliteTable(
  "care_team_members",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    memberEmail: text("member_email").notNull(),
    memberName: text("member_name"),
    relationship: text("relationship"),
    role: text("role", {
      enum: ["caregiver", "researcher", "support"],
    }).notNull(),
    status: text("status", {
      enum: ["invited", "active", "revoked"],
    })
      .notNull()
      .default("invited"),
    invitedBy: text("invited_by").references(() => user.id, {
      onDelete: "set null",
    }),
    invitedAt: integer("invited_at", { mode: "timestamp" }).notNull(),
    respondedAt: integer("responded_at", { mode: "timestamp" }),
    revokedAt: integer("revoked_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("care_team_members_patient_idx").on(table.patientId),
    uniqueIndex("care_team_unique_invite").on(
      table.patientId,
      table.memberEmail,
    ),
  ],
);

export const patientCaregivers = sqliteTable(
  "patient_caregivers",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    caregiverId: text("caregiver_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status", {
      enum: ["pending", "accepted", "revoked"],
    })
      .notNull()
      .default("pending"),
    relationship: text("relationship"),
    /**
     * @deprecated Use `role` instead. Kept for backward compatibility.
     * Legacy permission model: "view" (read-only) | "edit" (write access)
     * Maps to new role: "view" → "view", "edit" → "manage"
     */
    accessLevel: text("access_level", {
      enum: ["view", "edit"],
    })
      .notNull()
      .default("view"),
    /** Authoritative requested role; effective access also needs confirmation. */
    role: text("role", {
      enum: ["view", "manage"],
    })
      .notNull()
      .default("view"),
    manageConfirmedAt: integer("manage_confirmed_at", { mode: "timestamp" }),
    manageConfirmedBy: text("manage_confirmed_by").references(() => user.id),
    featureFlags: text("feature_flags"),
    invitationExpiresAt: integer("invitation_expires_at", {
      mode: "timestamp",
    }),
    lastAccessedAt: integer("last_accessed_at", { mode: "timestamp" }),
    invitedBy: text("invited_by").references(() => user.id, {
      onDelete: "set null",
    }),
    invitedAt: integer("invited_at", { mode: "timestamp" }).notNull(),
    acceptedAt: integer("accepted_at", { mode: "timestamp" }),
    revokedAt: integer("revoked_at", { mode: "timestamp" }),
    deletedAt: integer("deleted_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_caregivers_unique").on(
      table.patientId,
      table.caregiverId,
    ),
    index("patient_caregivers_patient_idx").on(table.patientId),
    index("patient_caregivers_caregiver_idx").on(table.caregiverId),
    index("patient_caregivers_status_idx").on(table.status),
    index("patient_caregivers_role_idx").on(table.role),
    index("patient_caregivers_invite_exp_idx").on(table.invitationExpiresAt),
  ],
);

export const caregiverRoleEvents = sqliteTable(
  "caregiver_role_events",
  {
    id: text("id").primaryKey(),
    relationshipId: text("relationship_id")
      .notNull()
      .references(() => patientCaregivers.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    payload: text("payload"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("caregiver_role_events_relationship_idx").on(table.relationshipId),
    index("caregiver_role_events_actor_idx").on(table.actorId),
    index("caregiver_role_events_type_idx").on(table.eventType),
  ],
);

export const patientAttentionEvents = sqliteTable(
  "patient_attention_events",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    caregiverId: text("caregiver_id").references(() => user.id, {
      onDelete: "set null",
    }),
    reason: text("reason").notNull(),
    severity: text("severity", {
      enum: ["low", "medium", "high", "critical"],
    })
      .notNull()
      .default("medium"),
    status: text("status", {
      enum: ["open", "snoozed", "cleared"],
    })
      .notNull()
      .default("open"),
    metadata: text("metadata"),
    detectedAt: integer("detected_at", { mode: "timestamp" }).notNull(),
    clearedAt: integer("cleared_at", { mode: "timestamp" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("patient_attention_patient_status_idx").on(
      table.patientId,
      table.status,
    ),
    index("patient_attention_reason_idx").on(table.reason),
    index("patient_attention_severity_idx").on(table.severity),
    index("patient_attention_updated_idx").on(table.updatedAt),
  ],
);

// ---------------------------------------------------------------------------
// Messaging subsystem
// ---------------------------------------------------------------------------

export const messageThreads = sqliteTable(
  "message_threads",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    caregiverId: text("caregiver_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    relationshipId: text("relationship_id")
      .notNull()
      .references(() => patientCaregivers.id, { onDelete: "cascade" }),
    mutationVersion: integer("mutation_version").notNull().default(0),
    lastMessageAt: integer("last_message_at", { mode: "timestamp" }),
    lastMessagePreview: text("last_message_preview"),
    unreadCountPatient: integer("unread_count_patient").notNull().default(0),
    unreadCountCaregiver: integer("unread_count_caregiver")
      .notNull()
      .default(0),
    archivedByPatient: integer("archived_by_patient", { mode: "boolean" })
      .notNull()
      .default(false),
    archivedByCaregiver: integer("archived_by_caregiver", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("message_threads_relationship_unique").on(table.relationshipId),
    index("message_threads_patient_idx").on(table.patientId),
    index("message_threads_caregiver_idx").on(table.caregiverId),
    index("message_threads_last_message_idx").on(table.lastMessageAt),
  ],
);

export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    threadId: text("thread_id")
      .notNull()
      .references(() => messageThreads.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    senderRole: text("sender_role", {
      enum: ["patient", "caregiver"],
    }).notNull(),
    content: text("content").notNull(),
    contentType: text("content_type").notNull().default("text/markdown"),
    readByPatient: integer("read_by_patient", { mode: "boolean" })
      .notNull()
      .default(false),
    readByCaregiver: integer("read_by_caregiver", { mode: "boolean" })
      .notNull()
      .default(false),
    readByPatientAt: integer("read_by_patient_at", { mode: "timestamp" }),
    readByCaregiverAt: integer("read_by_caregiver_at", { mode: "timestamp" }),
    editedAt: integer("edited_at", { mode: "timestamp" }),
    deletedAt: integer("deleted_at", { mode: "timestamp" }),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("messages_thread_idx").on(table.threadId),
    index("messages_sender_idx").on(table.senderId),
    index("messages_created_idx").on(table.createdAt),
    // Composite indexes for common query patterns
    index("messages_thread_created_composite").on(
      table.threadId,
      table.createdAt,
    ),
    index("messages_thread_deleted_composite").on(
      table.threadId,
      table.deletedAt,
    ),
  ],
);

export const messageAttachments = sqliteTable(
  "message_attachments",
  {
    id: text("id").primaryKey(),
    messageId: text("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    fileSize: integer("file_size").notNull(),
    mimeType: text("mime_type").notNull(),
    storageKey: text("storage_key").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("message_attachments_message_idx").on(table.messageId),
    index("message_attachments_storage_idx").on(table.storageKey),
  ],
);

// ---------------------------------------------------------------------------
// Document management & ingestion pipeline
// ---------------------------------------------------------------------------

export const documents = sqliteTable(
  "documents",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title"),
    documentType: text("document_type"),
    sourceType: text("source_type").notNull().default("upload"),
    storageKey: text("storage_key").notNull(),
    checksum: text("checksum").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    language: text("language").notNull().default("en"),
    status: text("status", {
      enum: [
        "pending",
        "processing",
        "manual_review",
        "ready",
        "failed",
        "archived",
      ],
    })
      .notNull()
      .default("pending"),
    lastResolutionCommandId: text("last_resolution_command_id"),
    statusVersion: integer("status_version").notNull().default(0),
    priority: text("priority", { enum: ["standard", "high"] })
      .notNull()
      .default("standard"),
    version: integer("version").notNull().default(1),
    uploadedBy: text("uploaded_by").references(() => user.id, {
      onDelete: "set null",
    }),
    uploadedAt: integer("uploaded_at", { mode: "timestamp" }).notNull(),
    archivedAt: integer("archived_at", { mode: "timestamp" }),
    documentDate: text("document_date"),
    documentDateSource: text("document_date_source"),
    documentDateConfidence: text("document_date_confidence"),
    documentDateNote: text("document_date_note"),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("documents_storage_unique").on(table.storageKey),
    uniqueIndex("documents_patient_checksum_unique").on(
      table.patientId,
      table.checksum,
    ),
    index("documents_patient_idx").on(table.patientId),
    index("documents_status_idx").on(table.status),
    // Composite indexes for common query patterns
    index("documents_patient_id_composite").on(table.patientId, table.id),
    index("documents_patient_status_composite").on(
      table.patientId,
      table.status,
    ),
    index("documents_patient_uploaded_composite").on(
      table.patientId,
      table.uploadedAt,
    ),
    index("documents_date_confidence_idx").on(
      table.patientId,
      table.documentDateConfidence,
    ),
  ],
);

export const documentProcessingJobs = sqliteTable(
  "document_processing_jobs",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    jobType: text("job_type").notNull(),
    status: text("status", {
      enum: [
        "queued",
        "processing",
        "completed",
        "failed",
        "canceled",
        "needs_manual_review",
      ],
    })
      .notNull()
      .default("queued"),
    currentStage: text("current_stage", {
      enum: [
        "queued",
        "content_ingestion",
        "gemini_extraction",
        "structured_extraction",
        "entity_persistence",
        "structured_skipped",
        "snapshot_refresh_pending",
        "superseded",
        "completed",
      ],
    }).default("queued"),
    priority: text("priority", { enum: ["low", "standard", "high"] })
      .notNull()
      .default("standard"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    lastError: text("last_error"),
    traceId: text("trace_id"),
    queueEnqueuedAt: integer("queue_enqueued_at", { mode: "timestamp" }),
    queueEnqueueError: text("queue_enqueue_error"),
    payload: text("payload"),
    result: text("result"),
    queuedAt: integer("queued_at", { mode: "timestamp" }).notNull(),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("document_processing_jobs_document_idx").on(table.documentId),
    index("document_processing_jobs_status_idx").on(table.status),
    index("document_processing_jobs_type_idx").on(table.jobType),
  ],
);

export const DOCUMENT_UPLOAD_ATTEMPT_STATUS = [
  "initializing",
  "binary_stored",
  "queued",
  "recovered",
  "failed",
] as const;

export const documentUploadAttempts = sqliteTable(
  "document_upload_attempts",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    billingUserId: text("billing_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    idempotencyKey: text("idempotency_key").notNull(),
    documentId: text("document_id").references(() => documents.id, {
      onDelete: "set null",
    }),
    jobId: text("job_id").references(() => documentProcessingJobs.id, {
      onDelete: "set null",
    }),
    checksum: text("checksum"),
    storageKey: text("storage_key"),
    paymentRecordId: text("payment_record_id").references(
      () => jobPaymentRecords.id,
      { onDelete: "set null" },
    ),
    status: text("status", { enum: DOCUMENT_UPLOAD_ATTEMPT_STATUS })
      .notNull()
      .default("initializing"),
    lastError: text("last_error"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("document_upload_attempts_patient_key_unique").on(
      table.patientId,
      table.idempotencyKey,
    ),
    index("document_upload_attempts_status_idx").on(table.status),
    index("document_upload_attempts_job_idx").on(table.jobId),
  ],
);

export const documentInsights = sqliteTable(
  "document_insights",
  {
    jobId: text("job_id")
      .primaryKey()
      .references(() => documentProcessingJobs.id, { onDelete: "cascade" }),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    summary: text("summary"),
    clinicalImplications: text("clinical_implications"),
    highlights: text("highlights"),
    extractedText: text("extracted_text"),
    markdown: text("markdown"),
    extractedTextStorageKey: text("extracted_text_storage_key"),
    markdownStorageKey: text("markdown_storage_key"),
    artifactMetadata: text("artifact_metadata"),
    extractionMethod: text("extraction_method"),
    extractionMetadata: text("extraction_metadata"),
    insightMetadata: text("insight_metadata"),
    tokenCount: integer("token_count"),
    reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
    reviewedBy: text("reviewed_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("document_insights_patient_idx").on(table.patientId),
    index("document_insights_document_idx").on(table.documentId),
    index("document_insights_document_updated_idx").on(
      table.documentId,
      table.updatedAt,
    ),
  ],
);

export const ANALYSIS_LINEAGE_TYPES = [
  "guideline_analysis",
  "second_opinion",
  "trial_matching_job",
  "clinical_trial_match",
  "deep_search_report",
  "molecular_tumor_board",
] as const;

export const analysisLineage = sqliteTable(
  "analysis_lineage",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    analysisType: text("analysis_type", {
      enum: ANALYSIS_LINEAGE_TYPES,
    }).notNull(),
    analysisRunId: text("analysis_run_id").notNull(),
    contextHash: text("context_hash").notNull(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    documentInsightId: text("document_insight_id")
      .notNull()
      .references(() => documentInsights.jobId, { onDelete: "cascade" }),
    sourceJobId: text("source_job_id").references(
      () => documentProcessingJobs.id,
      { onDelete: "set null" },
    ),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("analysis_lineage_unique").on(
      table.analysisType,
      table.analysisRunId,
      table.documentInsightId,
    ),
    index("analysis_lineage_patient_context_idx").on(
      table.patientId,
      table.contextHash,
    ),
    index("analysis_lineage_document_idx").on(table.documentId),
    index("analysis_lineage_insight_idx").on(table.documentInsightId),
  ],
);

export const documentRecoveryBatches = sqliteTable(
  "document_recovery_batches",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    recoveredDocumentId: text("recovered_document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    uploadedBy: text("uploaded_by").references(() => user.id, {
      onDelete: "set null",
    }),
    sourceType: text("source_type").notNull().default("upload"),
    status: text("status", {
      enum: [
        "queued",
        "processing",
        "completed",
        "failed",
        "needs_manual_review",
      ],
    })
      .notNull()
      .default("queued"),
    pageCount: integer("page_count").notNull(),
    language: text("language").notNull().default("en"),
    priority: text("priority", { enum: ["standard", "high"] })
      .notNull()
      .default("standard"),
    paymentRecordId: text("payment_record_id"),
    lastError: text("last_error"),
    recoveryMetadata: text("recovery_metadata"),
    queuedAt: integer("queued_at", { mode: "timestamp" }).notNull(),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("document_recovery_batches_document_unique").on(
      table.recoveredDocumentId,
    ),
    index("document_recovery_batches_patient_idx").on(table.patientId),
    index("document_recovery_batches_status_idx").on(table.status),
  ],
);

export const documentRecoveryPages = sqliteTable(
  "document_recovery_pages",
  {
    id: text("id").primaryKey(),
    batchId: text("batch_id")
      .notNull()
      .references(() => documentRecoveryBatches.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    pageNumber: integer("page_number").notNull(),
    storageKey: text("storage_key").notNull(),
    checksum: text("checksum").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    originalFileName: text("original_file_name").notNull(),
    qualityMetadata: text("quality_metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("document_recovery_pages_batch_page_unique").on(
      table.batchId,
      table.pageNumber,
    ),
    uniqueIndex("document_recovery_pages_storage_unique").on(table.storageKey),
    index("document_recovery_pages_batch_idx").on(table.batchId),
    index("document_recovery_pages_patient_idx").on(table.patientId),
  ],
);

export const documentEntities = sqliteTable(
  "document_entities",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    jobId: text("job_id")
      .notNull()
      .references(() => documentProcessingJobs.id, { onDelete: "cascade" }),
    entityType: text("entity_type").notNull(),
    value: text("value").notNull(),
    confidence: real("confidence"),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("document_entities_job_idx").on(table.jobId),
    index("document_entities_patient_idx").on(table.patientId),
    index("document_entities_type_idx").on(table.entityType),
    uniqueIndex("document_entities_document_type_value_unique").on(
      table.documentId,
      table.entityType,
      table.value,
    ),
  ],
);

export const documentAuditEntries = sqliteTable(
  "document_audit_entries",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [index("document_audit_document_idx").on(table.documentId)],
);

export const documentAttachments = sqliteTable(
  "document_attachments",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    uploadedBy: text("uploaded_by")
      .notNull()
      .references(() => user.id, { onDelete: "set null" }),
    fileName: text("file_name").notNull(),
    fileSize: integer("file_size").notNull(),
    mimeType: text("mime_type").notNull(),
    storageKey: text("storage_key").notNull(),
    description: text("description"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("document_attachments_document_idx").on(table.documentId),
    index("document_attachments_patient_idx").on(table.patientId),
    index("document_attachments_storage_idx").on(table.storageKey),
  ],
);

export const supportAuditEntries = sqliteTable(
  "support_audit_entries",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    action: text("action").notNull(),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("support_audit_patient_idx").on(table.patientId),
    index("support_audit_actor_idx").on(table.actorId),
    index("support_audit_resource_idx").on(
      table.resourceType,
      table.resourceId,
    ),
  ],
);

export const documentAnnotations = sqliteTable(
  "document_annotations",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, {
      onDelete: "set null",
    }),
    excerpt: text("excerpt"),
    body: text("body").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("document_annotations_document_idx").on(table.documentId),
    index("document_annotations_patient_idx").on(table.patientId),
  ],
);

export const patientDocumentUploadLinks = sqliteTable(
  "patient_document_upload_links",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    caregiverId: text("caregiver_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    tokenCiphertext: text("token_ciphertext").notNull(),
    tokenHint: text("token_hint").notNull(),
    status: text("status", {
      enum: ["active", "revoked", "expired", "consumed"],
    })
      .notNull()
      .default("active"),
    expiresAt: integer("expires_at", { mode: "timestamp" })
      .notNull()
      .default(sql`0`),
    maxUses: integer("max_uses").notNull().default(1),
    useCount: integer("use_count").notNull().default(0),
    maxBytes: integer("max_bytes")
      .notNull()
      .default(20 * 1024 * 1024),
    usedBytes: integer("used_bytes").notNull().default(0),
    consumedAt: integer("consumed_at", { mode: "timestamp" }),
    // Legacy link-level agreement fields. New uploads record agreement per
    // submission in patient_document_upload_submissions.
    agreementVersion: text("agreement_version"),
    agreementAcceptedAt: integer("agreement_accepted_at", {
      mode: "timestamp",
    }),
    agreementAcceptedIp: text("agreement_accepted_ip"),
    agreementAcceptedUserAgent: text("agreement_accepted_user_agent"),
    lastUsedAt: integer("last_used_at", { mode: "timestamp" }),
    revokedAt: integer("revoked_at", { mode: "timestamp" }),
    revokedBy: text("revoked_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_document_upload_links_token_hash_unique").on(
      table.tokenHash,
    ),
    uniqueIndex("patient_document_upload_links_active_patient_unique")
      .on(table.patientId)
      .where(sql`${table.status} = 'active'`),
    index("patient_document_upload_links_patient_idx").on(table.patientId),
    index("patient_document_upload_links_caregiver_idx").on(table.caregiverId),
    index("patient_document_upload_links_status_idx").on(table.status),
    index("patient_document_upload_links_expiry_idx").on(
      table.status,
      table.expiresAt,
    ),
  ],
);

export const patientDocumentUploadSubmissions = sqliteTable(
  "patient_document_upload_submissions",
  {
    id: text("id").primaryKey(),
    uploadLinkId: text("upload_link_id")
      .notNull()
      .references(() => patientDocumentUploadLinks.id, {
        onDelete: "cascade",
      }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    billingUserId: text("billing_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    principalType: text("principal_type", {
      enum: ["anonymous_upload_link"],
    })
      .notNull()
      .default("anonymous_upload_link"),
    agreementVersion: text("agreement_version").notNull(),
    agreementAcceptedAt: integer("agreement_accepted_at", {
      mode: "timestamp",
    }).notNull(),
    agreementAcceptedIp: text("agreement_accepted_ip"),
    agreementAcceptedUserAgent: text("agreement_accepted_user_agent"),
    byteCount: integer("byte_count").notNull(),
    status: text("status", {
      enum: ["pending", "claimed", "completed", "failed", "rejected"],
    })
      .notNull()
      .default("pending"),
    documentId: text("document_id").references(() => documents.id, {
      onDelete: "set null",
    }),
    failureCode: text("failure_code"),
    claimedAt: integer("claimed_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("patient_document_upload_submissions_link_idx").on(
      table.uploadLinkId,
    ),
    index("patient_document_upload_submissions_status_idx").on(table.status),
    index("patient_document_upload_submissions_document_idx").on(
      table.documentId,
    ),
  ],
);

// ---------------------------------------------------------------------------
// AI companion & contextual intelligence
// ---------------------------------------------------------------------------

export const assistantSessions = sqliteTable(
  "assistant_sessions",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    actorRole: text("actor_role", {
      enum: ["patient", "caregiver", "admin"],
    })
      .notNull()
      .default("patient"),
    audience: text("audience", { enum: ["private", "careteam"] })
      .notNull()
      .default("private"),
    sessionType: text("session_type", {
      enum: ["patient", "careteam", "admin"],
    })
      .notNull()
      .default("patient"),
    status: text("status", { enum: ["active", "archived"] })
      .notNull()
      .default("active"),
    contextVersion: integer("context_version").notNull().default(1),
    startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
    lastActiveAt: integer("last_active_at", { mode: "timestamp" }).notNull(),
    archivedAt: integer("archived_at", { mode: "timestamp" }),
  },
  (table) => [
    index("assistant_sessions_patient_idx").on(table.patientId),
    index("assistant_sessions_actor_idx").on(table.actorId),
    index("assistant_sessions_patient_actor_idx").on(
      table.patientId,
      table.actorId,
    ),
    index("assistant_sessions_status_idx").on(table.status),
  ],
);

export const assistantMessages = sqliteTable(
  "assistant_messages",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => assistantSessions.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    actorRole: text("actor_role", {
      enum: ["patient", "caregiver", "assistant", "system"],
    }),
    audience: text("audience", { enum: ["private", "careteam"] })
      .notNull()
      .default("private"),
    role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
    content: text("content").notNull(),
    tokenCount: integer("token_count"),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("assistant_messages_session_idx").on(table.sessionId),
    index("assistant_messages_patient_idx").on(table.patientId),
    index("assistant_messages_actor_idx").on(table.actorId),
    index("assistant_messages_role_idx").on(table.role),
  ],
);

export const assistantUsageDaily = sqliteTable(
  "assistant_usage_daily",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    usageDate: text("usage_date").notNull(),
    prompts: integer("prompts").notNull().default(0),
    responses: integer("responses").notNull().default(0),
    tokensPrompt: integer("tokens_prompt").notNull().default(0),
    tokensCompletion: integer("tokens_completion").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("assistant_usage_daily_unique").on(
      table.patientId,
      table.usageDate,
    ),
    index("assistant_usage_daily_date_idx").on(table.usageDate),
  ],
);

export const assistantRateLimits = sqliteTable(
  "assistant_rate_limits",
  {
    id: text("id").primaryKey(),
    bucketKey: text("bucket_key").notNull(),
    windowStart: integer("window_start", { mode: "timestamp" }).notNull(),
    windowEnd: integer("window_end", { mode: "timestamp" }).notNull(),
    allowance: integer("allowance").notNull(),
    used: integer("used").notNull().default(0),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("assistant_rate_limits_unique").on(
      table.bucketKey,
      table.windowStart,
      table.windowEnd,
    ),
  ],
);

export const externalApiRateLimits = sqliteTable("external_api_rate_limits", {
  name: text("name").primaryKey(),
  nextAvailableAt: integer("next_available_at", {
    mode: "timestamp",
  }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const requestRateLimits = sqliteTable(
  "request_rate_limits",
  {
    bucket: text("bucket").primaryKey(),
    count: integer("request_count").notNull(),
    resetAt: integer("reset_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [index("request_rate_limits_reset_idx").on(table.resetAt)],
);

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

export const aiTasks = sqliteTable(
  "ai_tasks",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    taskType: text("task_type").notNull(),
    status: text("status", {
      enum: ["queued", "processing", "completed", "failed"],
    })
      .notNull()
      .default("queued"),
    priority: text("priority", { enum: ["background", "interactive"] })
      .notNull()
      .default("interactive"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    idempotencyKey: text("idempotency_key"),
    payload: text("payload"),
    traceId: text("trace_id"),
    queuedAt: integer("queued_at", { mode: "timestamp" }).notNull(),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("ai_tasks_idempotency_unique").on(table.idempotencyKey),
    index("ai_tasks_patient_idx").on(table.patientId),
    index("ai_tasks_status_idx").on(table.status),
  ],
);

export const aiTaskOutputs = sqliteTable(
  "ai_task_outputs",
  {
    taskId: text("task_id")
      .primaryKey()
      .references(() => aiTasks.id, { onDelete: "cascade" }),
    artifactType: text("artifact_type").notNull(),
    artifactKey: text("artifact_key"),
    result: text("result").notNull(),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [index("ai_task_outputs_artifact_idx").on(table.artifactType)],
);

export const deepSearchReports = sqliteTable(
  "deep_search_reports",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    patientSnapshotId: text("patient_snapshot_id").references(
      () => patientContextSnapshots.id,
      { onDelete: "set null" },
    ),
    userQuery: text("user_query").notNull(),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    generationKey: text("generation_key"),
    status: text("status", {
      enum: ["queued", "processing", "completed", "failed"],
    })
      .notNull()
      .default("queued"),
    totalRounds: integer("total_rounds").notNull().default(3),
    currentRound: integer("current_round").notNull().default(0),
    biomarkerContext: text("biomarker_context"),
    fullReport: text("full_report"),
    reportManifest: text("report_manifest"),
    pdfKey: text("pdf_key"),
    citationCount: integer("citation_count").notNull().default(0),
    model: text("model").notNull().default("gemini-3.8-flash"),
    metadata: text("metadata"),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("deep_search_reports_patient_idx").on(table.patientId),
    index("deep_search_reports_status_idx").on(table.status),
    index("deep_search_reports_patient_status_completed_idx").on(
      table.patientId,
      table.status,
      table.completedAt,
    ),
    uniqueIndex("deep_search_reports_generation_key_unique")
      .on(table.generationKey)
      .where(sql`${table.generationKey} IS NOT NULL`),
  ],
);

export const deepSearchRounds = sqliteTable(
  "deep_search_rounds",
  {
    id: text("id").primaryKey(),
    reportId: text("report_id")
      .notNull()
      .references(() => deepSearchReports.id, { onDelete: "cascade" }),
    roundNumber: integer("round_number").notNull(),
    queryUsed: text("query_used").notNull(),
    searchResults: text("search_results"),
    rawResponse: text("raw_response"),
    findingsSummary: text("findings_summary"),
    sourceCount: integer("source_count").notNull().default(0),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("deep_search_round_unique").on(
      table.reportId,
      table.roundNumber,
    ),
    index("deep_search_round_report_idx").on(table.reportId),
  ],
);

export const deepSearchCitations = sqliteTable(
  "deep_search_citations",
  {
    id: text("id").primaryKey(),
    reportId: text("report_id")
      .notNull()
      .references(() => deepSearchReports.id, { onDelete: "cascade" }),
    citationKey: text("citation_key").notNull(),
    sourceTitle: text("source_title"),
    sourceUrl: text("source_url"),
    publicationDate: text("publication_date"),
    authors: text("authors"),
    accessedAt: integer("accessed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("deep_search_citation_unique").on(
      table.reportId,
      table.citationKey,
    ),
    index("deep_search_citation_report_idx").on(table.reportId),
  ],
);

// ---------------------------------------------------------------------------
// Patient experience: timeline, biomarkers, self-reports
// ---------------------------------------------------------------------------

export const timelineEvents = sqliteTable(
  "timeline_events",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    documentId: text("document_id").references(() => documents.id, {
      onDelete: "cascade",
    }),
    sourceJobId: text("source_job_id").references(
      () => documentProcessingJobs.id,
      {
        onDelete: "set null",
      },
    ),
    eventType: text("event_type").notNull(),
    eventDate: text("event_date").notNull(),
    eventDateSource: text("event_date_source")
      .notNull()
      .default("legacy_unknown"),
    eventDateConfidence: text("event_date_confidence")
      .notNull()
      .default("unknown"),
    eventDateNote: text("event_date_note"),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("timeline_events_patient_idx").on(table.patientId),
    index("timeline_events_type_idx").on(table.eventType),
    index("timeline_events_date_idx").on(table.eventDate),
    index("timeline_events_date_confidence_idx").on(
      table.patientId,
      table.eventDateConfidence,
    ),
  ],
);

export const biomarkerResults = sqliteTable(
  "biomarker_results",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    documentId: text("document_id").references(() => documents.id, {
      onDelete: "cascade",
    }),
    sourceJobId: text("source_job_id").references(
      () => documentProcessingJobs.id,
      {
        onDelete: "set null",
      },
    ),
    biomarker: text("biomarker").notNull(),
    resultType: text("result_type", {
      enum: ["numeric", "qualitative"],
    })
      .notNull()
      .default("numeric"),
    value: real("value"),
    stringValue: text("string_value"),
    unit: text("unit").notNull().default(""),
    referenceMin: real("reference_min"),
    referenceMax: real("reference_max"),
    isFlagged: integer("is_flagged", { mode: "boolean" }).default(false),
    reviewerAuthority: text("reviewer_authority"),
    observedAt: text("observed_at").notNull(),
    observedAtSource: text("observed_at_source")
      .notNull()
      .default("legacy_unknown"),
    observedAtConfidence: text("observed_at_confidence")
      .notNull()
      .default("unknown"),
    observedAtNote: text("observed_at_note"),
    category: text("category").notNull().default("other_relevant"),
    relevanceReasons: text("relevance_reasons").notNull().default("[]"),
    sourcePanel: text("source_panel"),
    clinicalNote: text("clinical_note"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("biomarker_results_patient_idx").on(table.patientId),
    index("biomarker_results_name_idx").on(table.biomarker),
    index("biomarker_results_observed_idx").on(table.observedAt),
    index("biomarker_results_observed_confidence_idx").on(
      table.patientId,
      table.observedAtConfidence,
    ),
    index("biomarker_results_type_idx").on(table.resultType),
    index("biomarker_results_category_idx").on(table.category),
  ],
);

export const patientSelfReports = sqliteTable(
  "patient_self_reports",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    recordedAt: text("recorded_at").notNull(),
    category: text("category").notNull(),
    symptom: text("symptom"),
    severity: text("severity"),
    notes: text("notes"),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("patient_self_reports_patient_idx").on(table.patientId),
    index("patient_self_reports_recorded_idx").on(table.recordedAt),
  ],
);

// ---------------------------------------------------------------------------
// Reminders & notifications
// ---------------------------------------------------------------------------

export const reminderSchedules = sqliteTable(
  "reminder_schedules",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    scheduleType: text("schedule_type").notNull(),
    cadence: text("cadence").notNull(),
    sendMinutes: integer("send_minutes").notNull(),
    timezone: text("timezone").notNull().default("UTC"),
    channels: text("channels").notNull(),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    nextRunAt: integer("next_run_at", { mode: "timestamp" }),
    lastRunAt: integer("last_run_at", { mode: "timestamp" }),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("reminder_schedule_patient_type_unique").on(
      table.patientId,
      table.scheduleType,
    ),
    index("reminder_schedule_next_run_idx").on(table.nextRunAt),
    index("reminder_schedule_active_idx").on(table.active),
  ],
);

export const reminderDeliveries = sqliteTable(
  "reminder_deliveries",
  {
    id: text("id").primaryKey(),
    scheduleId: text("schedule_id")
      .notNull()
      .references(() => reminderSchedules.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    channel: text("channel").notNull(),
    status: text("status", {
      enum: ["pending", "queued", "sent", "failed", "canceled"],
    })
      .notNull()
      .default("pending"),
    scheduledFor: integer("scheduled_for", { mode: "timestamp" }).notNull(),
    sentAt: integer("sent_at", { mode: "timestamp" }),
    deliveryKey: text("delivery_key"),
    dispatchLeaseExpiresAt: integer("dispatch_lease_expires_at", {
      mode: "timestamp",
    }),
    queueEnqueuedAt: integer("queue_enqueued_at", { mode: "timestamp" }),
    payload: text("payload"),
    error: text("error"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("reminder_deliveries_key_unique")
      .on(table.deliveryKey)
      .where(sql`${table.deliveryKey} IS NOT NULL`),
    index("reminder_deliveries_schedule_idx").on(table.scheduleId),
    index("reminder_deliveries_status_idx").on(table.status),
    index("reminder_deliveries_scheduled_idx").on(table.scheduledFor),
    index("reminder_deliveries_dispatch_idx").on(
      table.status,
      table.dispatchLeaseExpiresAt,
      table.scheduledFor,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Clinical intelligence & research
// ---------------------------------------------------------------------------

export const clinicalTrialMatches = sqliteTable(
  "clinical_trial_matches",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nctId: text("nct_id").notNull(),
    trialTitle: text("trial_title").notNull(),
    phase: text("phase"),
    trialStatus: text("trial_status"),
    sponsor: text("sponsor"),
    location: text("location"),
    decision: text("decision").notNull(),
    rankingScore: integer("ranking_score").notNull(),
    rationale: text("rationale"),
    matchedCriteria: text("matched_criteria"),
    missingInformation: text("missing_information"),
    criteriaAssessments: text("criteria_assessments"),
    scoreBreakdown: text("score_breakdown"),
    registryUpdatedAt: integer("registry_updated_at", { mode: "timestamp" }),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    contextHash: text("context_hash"),
    resultSetId: text("result_set_id"),
    matchedAt: integer("matched_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("clinical_trial_matches_patient_idx").on(table.patientId),
    index("clinical_trial_matches_decision_idx").on(table.decision),
    index("clinical_trial_matches_ranking_idx").on(table.rankingScore),
    index("clinical_trial_matches_result_set_idx").on(
      table.patientId,
      table.resultSetId,
    ),
    uniqueIndex("clinical_trial_matches_patient_nct_result_set_unique")
      .on(table.patientId, table.nctId, table.resultSetId)
      .where(sql`${table.resultSetId} IS NOT NULL`),
    uniqueIndex("clinical_trial_matches_patient_nct_context_version_unique")
      .on(
        table.patientId,
        table.nctId,
        table.contextHash,
        table.promptVersion,
        table.schemaVersion,
      )
      .where(sql`${table.resultSetId} IS NULL`),
    uniqueIndex("clinical_trial_matches_legacy_patient_nct_version_unique")
      .on(
        table.patientId,
        table.nctId,
        table.promptVersion,
        table.schemaVersion,
      )
      .where(sql`${table.contextHash} IS NULL`),
  ],
);

export const trialMatchingJobs = sqliteTable(
  "trial_matching_jobs",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    snapshotId: text("snapshot_id").references(
      () => patientContextSnapshots.id,
      { onDelete: "set null" },
    ),
    contextHash: text("context_hash").notNull(),
    language: text("language").notNull().default("en"),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    generationKey: text("generation_key"),
    reportManifest: text("report_manifest"),
    assessmentLimit: integer("assessment_limit").notNull().default(100),
    matchCount: integer("match_count").notNull().default(0),
    status: text("status", {
      enum: ["pending", "queued", "processing", "completed", "failed"],
    })
      .notNull()
      .default("pending"),
    traceId: text("trace_id"),
    queuedAt: integer("queued_at", { mode: "timestamp" }),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    lastError: text("last_error"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("trial_matching_jobs_patient_idx").on(table.patientId),
    index("trial_matching_jobs_status_idx").on(table.status),
    index("trial_matching_jobs_patient_status_completed_idx").on(
      table.patientId,
      table.status,
      table.completedAt,
    ),
    uniqueIndex("trial_matching_jobs_active_patient_version_unique")
      .on(table.patientId, table.promptVersion, table.schemaVersion)
      .where(sql`${table.status} in ('pending', 'queued', 'processing')`),
    uniqueIndex("trial_matching_jobs_generation_key_unique")
      .on(table.generationKey)
      .where(sql`${table.generationKey} IS NOT NULL`),
  ],
);

export const trialCandidateAssessments = sqliteTable(
  "trial_candidate_assessments",
  {
    id: text("id").primaryKey(),
    supersedesAssessmentId: text("supersedes_assessment_id"),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    snapshotId: text("snapshot_id").notNull(),
    contractVersion: text("contract_version").notNull(),
    lifecycle: text("lifecycle", {
      enum: [
        "current",
        "stale",
        "reassessing",
        "superseded",
        "failed",
        "legacy",
      ],
    }).notNull(),
    payload: text("payload").notNull(),
    payloadDigest: text("payload_digest").notNull(),
    packageId: text("package_id"),
    storageFormat: text("storage_format", {
      enum: ["inline-json/1", "r2-package-gzip/1"],
    }).default("inline-json/1"),
    packageDigest: text("package_digest"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("trial_candidate_assessments_patient_idx").on(table.patientId),
    index("trial_candidate_assessments_snapshot_idx").on(table.snapshotId),
    index("trial_candidate_assessments_lifecycle_idx").on(table.lifecycle),
    uniqueIndex("trial_candidate_assessments_supersedes_unique")
      .on(table.supersedesAssessmentId)
      .where(sql`${table.supersedesAssessmentId} IS NOT NULL`),
  ],
);

export const trialCandidateAssessmentPackages = sqliteTable(
  "trial_candidate_assessment_packages",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    snapshotId: text("snapshot_id").notNull(),
    contractVersion: text("contract_version").notNull(),
    lifecycle: text("lifecycle", {
      enum: [
        "current",
        "stale",
        "reassessing",
        "superseded",
        "failed",
        "legacy",
      ],
    }).notNull(),
    packageArtifactKey: text("package_artifact_key").notNull().unique(),
    packageArtifactDigest: text("package_artifact_digest").notNull(),
    overviewJson: text("overview_json").notNull(),
    overviewDigest: text("overview_digest").notNull(),
    expectedCandidateCount: integer("expected_candidate_count").notNull(),
    expectedDecisionCount: integer("expected_decision_count").notNull(),
    candidateIndexDigest: text("candidate_index_digest").notNull(),
    decisionIndexDigest: text("decision_index_digest").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("trial_assessment_packages_patient_idx").on(table.patientId),
    index("trial_assessment_packages_created_idx").on(table.createdAt),
  ],
);

export const trialCandidateAssessmentCandidateIndex = sqliteTable(
  "trial_candidate_assessment_candidate_index",
  {
    id: text("id").primaryKey(),
    packageId: text("package_id")
      .notNull()
      .references(() => trialCandidateAssessmentPackages.id, {
        onDelete: "cascade",
      }),
    patientId: text("patient_id").notNull(),
    candidateId: text("candidate_id").notNull(),
    registryVersionId: text("registry_version_id").notNull(),
    title: text("title"),
    sourceRecordId: text("source_record_id"),
    rank: integer("rank").notNull(),
    featured: integer("featured", { mode: "boolean" }).notNull(),
    reviewTier: text("review_tier").notNull(),
    screeningOutlook: text("screening_outlook", {
      enum: [
        "strong-apparent-fit",
        "possible-fit-confirmation-needed",
        "known-conflict",
      ],
    }),
    source: text("source").notNull(),
    freshness: text("freshness").notNull(),
    accountingState: text("accounting_state").notNull(),
    lifecycle: text("lifecycle").notNull(),
    criterionStates: text("criterion_states").notNull(),
    phases: text("phases").notNull(),
    countries: text("countries").notNull(),
    siteIds: text("site_ids").notNull(),
    minimumDistanceKm: real("minimum_distance_km"),
    interventionNames: text("intervention_names").notNull(),
    modalities: text("modalities").notNull(),
    mechanisms: text("mechanisms").notNull(),
    recruitmentStatuses: text("recruitment_statuses").notNull(),
    preferenceFit: text("preference_fit").notNull(),
    eligibilityAssessmentState: text("eligibility_assessment_state", {
      enum: [
        "not-requested",
        "queued",
        "processing",
        "complete",
        "partial",
        "failed",
      ],
    }),
    eligibilityAssessedCriteria: integer("eligibility_assessed_criteria"),
    eligibilityTotalCriteria: integer("eligibility_total_criteria"),
    automaticSupportedCount: integer("automatic_supported_count"),
    automaticPossibleExclusionCount: integer(
      "automatic_possible_exclusion_count",
    ),
    automaticUnknownCount: integer("automatic_unknown_count"),
    artifactKey: text("artifact_key").notNull().unique(),
    artifactDigest: text("artifact_digest").notNull(),
  },
  (table) => [
    uniqueIndex("trial_assessment_candidate_package_candidate_unique").on(
      table.packageId,
      table.candidateId,
    ),
    uniqueIndex("trial_assessment_candidate_package_rank_unique").on(
      table.packageId,
      table.rank,
    ),
    index("trial_assessment_candidate_browse_idx").on(
      table.packageId,
      table.reviewTier,
      table.rank,
    ),
    index("trial_assessment_candidate_source_idx").on(
      table.packageId,
      table.source,
      table.rank,
    ),
    index("trial_assessment_candidate_state_idx").on(
      table.packageId,
      table.accountingState,
      table.rank,
    ),
    index("trial_assessment_candidate_outlook_idx").on(
      table.packageId,
      table.screeningOutlook,
      table.rank,
    ),
  ],
);

export const trialCandidateAssessmentDiscoveryDecisions = sqliteTable(
  "trial_candidate_assessment_discovery_decisions",
  {
    id: text("id").primaryKey(),
    packageId: text("package_id")
      .notNull()
      .references(() => trialCandidateAssessmentPackages.id, {
        onDelete: "cascade",
      }),
    patientId: text("patient_id").notNull(),
    registryVersionId: text("registry_version_id").notNull(),
    sourceRecordId: text("source_record_id").notNull(),
    policyVersion: text("policy_version"),
    score: integer("score").notNull(),
    factorsJson: text("factors_json").notNull(),
    outcome: text("outcome", {
      enum: ["retained", "deferred", "override-retained", "scope-excluded"],
    }).notNull(),
    reasonsJson: text("reasons_json").notNull(),
    laneProvenanceJson: text("lane_provenance_json").notNull(),
    payloadDigest: text("payload_digest").notNull(),
    basketOverride: integer("basket_override", { mode: "boolean" }).notNull(),
    studyScope: text("study_scope", {
      enum: [
        "cancer-directed-treatment",
        "supportive-or-procedural",
        "diagnostic-or-screening",
        "unclear",
      ],
    }),
    scopeReasonsJson: text("scope_reasons_json"),
    scopePolicyVersion: text("scope_policy_version"),
    registryEvidenceRefsJson: text("registry_evidence_refs_json"),
  },
  (table) => [
    uniqueIndex("trial_assessment_decision_package_registry_unique").on(
      table.packageId,
      table.registryVersionId,
    ),
    index("trial_assessment_decision_outcome_idx").on(
      table.packageId,
      table.outcome,
    ),
  ],
);

export const patientEvidenceReviewEvents = sqliteTable(
  "patient_evidence_review_events",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    assessmentId: text("assessment_id")
      .notNull()
      .references(() => trialCandidateAssessments.id, {
        onDelete: "cascade",
      }),
    evidenceId: text("evidence_id").notNull(),
    sourceId: text("source_id").notNull(),
    sourceDigest: text("source_digest").notNull(),
    decision: text("decision", {
      enum: ["verify", "reject", "correct"],
    }).notNull(),
    reason: text("reason").notNull(),
    replacementKind: text("replacement_kind"),
    replacementValue: text("replacement_value"),
    priorEventId: text("prior_event_id"),
    idempotencyKey: text("idempotency_key").notNull(),
    reviewerAuthority: text("reviewer_authority"),
    reviewedBy: text("reviewed_by").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_evidence_review_patient_key_unique").on(
      table.patientId,
      table.idempotencyKey,
    ),
    index("patient_evidence_review_source_idx").on(
      table.patientId,
      table.sourceId,
      table.createdAt,
    ),
    index("patient_evidence_review_assessment_idx").on(table.assessmentId),
  ],
);

export const trialCriterionReviewEvents = sqliteTable(
  "trial_criterion_review_events",
  {
    id: text("id").primaryKey(),
    batchId: text("batch_id").notNull(),
    assessmentId: text("assessment_id")
      .notNull()
      .references(() => trialCandidateAssessments.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    candidateId: text("candidate_id").notNull(),
    criterionId: text("criterion_id").notNull(),
    decision: text("decision", {
      enum: ["confirm", "reject", "correct"],
    }).notNull(),
    originalState: text("original_state", {
      enum: ["met", "not_met", "unknown"],
    }).notNull(),
    replacementState: text("replacement_state", {
      enum: ["met", "not_met", "unknown"],
    }),
    reason: text("reason").notNull(),
    registryDigest: text("registry_digest").notNull(),
    patientManifestDigest: text("patient_manifest_digest").notNull(),
    priorEventId: text("prior_event_id"),
    reviewerAuthority: text("reviewer_authority"),
    reviewerId: text("reviewer_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("trial_criterion_review_patient_key_unique").on(
      table.patientId,
      table.idempotencyKey,
    ),
    uniqueIndex("trial_criterion_review_batch_criterion_unique").on(
      table.batchId,
      table.criterionId,
    ),
    index("trial_criterion_review_lineage_idx").on(
      table.patientId,
      table.candidateId,
      table.criterionId,
      table.createdAt,
    ),
  ],
);

export const trialCriterionReviewBatchPublications = sqliteTable(
  "trial_criterion_review_batch_publications",
  {
    id: text("id").primaryKey(),
    assessmentId: text("assessment_id")
      .notNull()
      .references(() => trialCandidateAssessments.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    candidateId: text("candidate_id").notNull(),
    expectedEventCount: integer("expected_event_count").notNull(),
    eventDigest: text("event_digest").notNull(),
    reassessmentQueuedAt: integer("reassessment_queued_at", {
      mode: "timestamp",
    }),
    publishedAt: integer("published_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("trial_criterion_review_batch_assessment_idx").on(
      table.assessmentId,
      table.publishedAt,
    ),
    index("trial_criterion_review_batch_patient_idx").on(table.patientId),
  ],
);

export const trialRegistrySourceAdmissions = sqliteTable(
  "trial_registry_source_admissions",
  {
    id: text("id").primaryKey(),
    source: text("source").notNull(),
    permittedUse: text("permitted_use", { enum: ["trial-discovery"] })
      .notNull()
      .default("trial-discovery"),
    approvedBy: text("approved_by").notNull(),
    approvedAt: integer("approved_at", { mode: "timestamp" }).notNull(),
    legalEvidenceId: text("legal_evidence_id").notNull(),
    evidenceDigest: text("evidence_digest").notNull(),
    refreshExpectationHours: integer("refresh_expectation_hours").notNull(),
    accountableOwner: text("accountable_owner").notNull(),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("trial_registry_admissions_source_idx").on(table.source),
    uniqueIndex("trial_registry_admissions_evidence_unique").on(
      table.legalEvidenceId,
      table.evidenceDigest,
    ),
  ],
);

export const trialCandidateShadowRuns = sqliteTable(
  "trial_candidate_shadow_runs",
  {
    id: text("id").primaryKey(),
    assessmentId: text("assessment_id")
      .notNull()
      .unique()
      .references(() => trialCandidateAssessments.id, { onDelete: "cascade" }),
    releasedAssessmentId: text("released_assessment_id").notNull(),
    contractVersion: text("contract_version").notNull(),
    candidateCount: integer("candidate_count").notNull(),
    unknownFindingCount: integer("unknown_finding_count").notNull(),
    abstentionCount: integer("abstention_count").notNull(),
    sourceFailureCount: integer("source_failure_count").notNull(),
    partialSourceCount: integer("partial_source_count").notNull(),
    durationMs: integer("duration_ms").notNull(),
    schemaDrift: integer("schema_drift", { mode: "boolean" })
      .notNull()
      .default(false),
    evaluationGap: integer("evaluation_gap", { mode: "boolean" })
      .notNull()
      .default(false),
    incidentCount: integer("incident_count").notNull().default(0),
    attemptedConsumptionCount: integer("attempted_consumption_count")
      .notNull()
      .default(0),
    status: text("status", { enum: ["healthy", "warning", "shutdown"] })
      .notNull()
      .default("healthy"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("trial_candidate_shadow_runs_created_idx").on(table.createdAt),
    index("trial_candidate_shadow_runs_status_idx").on(table.status),
  ],
);

export const trialAssessmentReleaseAuthorizations = sqliteTable(
  "trial_assessment_release_authorizations",
  {
    id: text("id").primaryKey(),
    targetState: text("target_state", {
      enum: ["limited", "active"],
    }).notNull(),
    allowed: integer("allowed", { mode: "boolean" }).notNull().default(false),
    reasonsJson: text("reasons_json").notNull().default("[]"),
    evidenceDigest: text("evidence_digest").notNull(),
    benchmarkVersion: text("benchmark_version").notNull(),
    conformanceVersion: text("conformance_version").notNull(),
    contractVersion: text("contract_version").notNull(),
    policyBundleVersion: text("policy_bundle_version").notNull(),
    sourceHealth: text("source_health", {
      enum: ["healthy", "degraded", "failed"],
    }).notNull(),
    approvedByJson: text("approved_by_json").notNull(),
    approvedAt: integer("approved_at", { mode: "timestamp" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    rollbackReady: integer("rollback_ready", { mode: "boolean" })
      .notNull()
      .default(false),
    monitoringReady: integer("monitoring_ready", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("trial_release_authorizations_state_idx").on(
      table.targetState,
      table.expiresAt,
    ),
    uniqueIndex("trial_release_authorizations_evidence_unique").on(
      table.evidenceDigest,
    ),
  ],
);

export const trialCandidateReviewDispositions = sqliteTable(
  "trial_candidate_review_dispositions",
  {
    id: text("id").primaryKey(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    assessmentId: text("assessment_id")
      .notNull()
      .references(() => trialCandidateAssessments.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    actorRole: text("actor_role").notNull(),
    candidateId: text("candidate_id"),
    eventType: text("event_type", {
      enum: ["disposition", "evidence-correction"],
    })
      .notNull()
      .default("disposition"),
    disposition: text("disposition").notNull(),
    reason: text("reason").notNull(),
    correctionJson: text("correction_json"),
    priorEventId: text("prior_event_id"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("trial_candidate_dispositions_assessment_idx").on(table.assessmentId),
    index("trial_candidate_dispositions_patient_idx").on(table.patientId),
  ],
);

export const trialSearchPdfs = sqliteTable(
  "trial_search_pdfs",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    contextHash: text("context_hash").notNull(),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    pdfKey: text("pdf_key").notNull(),
    matchCount: integer("match_count").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [index("trial_search_pdfs_patient_idx").on(table.patientId)],
);

export const guidelineAnalysisRuns = sqliteTable(
  "guideline_analysis_runs",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    guidelineId: text("guideline_id").notNull(),
    audience: text("audience", { enum: ["patient", "caregiver"] })
      .notNull()
      .default("patient"),
    snapshotId: text("snapshot_id")
      .notNull()
      .references(() => patientContextSnapshots.id, { onDelete: "cascade" }),
    contextHash: text("context_hash").notNull(),
    language: text("language").notNull().default("en"),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    generationKey: text("generation_key"),
    reportManifest: text("report_manifest"),
    summary: text("summary"),
    sections: text("sections"),
    analysis: text("analysis").notNull(),
    pdfKey: text("pdf_key"),
    status: text("status", {
      enum: ["pending", "completed", "failed"],
    })
      .notNull()
      .default("pending"),
    currentStage: text("current_stage", {
      enum: [
        "initializing",
        "loading_context",
        "analyzing_compliance",
        "completed",
      ],
    }).default("initializing"),
    model: text("model").notNull(),
    latencyMs: integer("latency_ms").notNull().default(0),
    metadata: text("metadata"),
    generatedAt: integer("generated_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("guideline_analysis_unique").on(
      table.patientId,
      table.guidelineId,
      table.contextHash,
      table.language,
      table.audience,
      table.promptVersion,
      table.schemaVersion,
    ),
    index("guideline_analysis_patient_idx").on(table.patientId),
    index("guideline_analysis_patient_status_generated_idx").on(
      table.patientId,
      table.status,
      table.generatedAt,
    ),
    index("guideline_analysis_guideline_idx").on(table.guidelineId),
    index("guideline_analysis_audience_idx").on(table.audience),
    uniqueIndex("guideline_analysis_generation_key_unique")
      .on(table.generationKey)
      .where(sql`${table.generationKey} IS NOT NULL`),
  ],
);

export const secondOpinionReports = sqliteTable(
  "second_opinion_reports",
  {
    id: text("id").primaryKey(),
    analysisRunId: text("analysis_run_id").references(
      () => guidelineAnalysisRuns.id,
      { onDelete: "set null" },
    ),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    guidelineId: text("guideline_id").notNull(),
    contextHash: text("context_hash").notNull(),
    questionHash: text("question_hash").notNull().default("default"),
    language: text("language").notNull().default("en"),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    generationKey: text("generation_key"),
    reportManifest: text("report_manifest"),
    questions: text("questions"),
    report: text("report").notNull(),
    pdfKey: text("pdf_key"),
    status: text("status", {
      enum: ["pending", "completed", "failed"],
    })
      .notNull()
      .default("pending"),
    currentStage: text("current_stage", {
      enum: [
        "initializing",
        "loading_analysis",
        "generating_opinion",
        "completed",
      ],
    }).default("initializing"),
    model: text("model").notNull(),
    latencyMs: integer("latency_ms").notNull().default(0),
    metadata: text("metadata"),
    generatedAt: integer("generated_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("second_opinion_unique").on(
      table.patientId,
      table.guidelineId,
      table.contextHash,
      table.questionHash,
      table.language,
      table.promptVersion,
      table.schemaVersion,
    ),
    index("second_opinion_patient_idx").on(table.patientId),
    index("second_opinion_patient_status_generated_idx").on(
      table.patientId,
      table.status,
      table.generatedAt,
    ),
    uniqueIndex("second_opinion_generation_key_unique")
      .on(table.generationKey)
      .where(sql`${table.generationKey} IS NOT NULL`),
  ],
);

export const userGuidelineSelections = sqliteTable(
  "user_guideline_selections",
  {
    patientId: text("patient_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    selectedGuidelineId: text("selected_guideline_id"),
    selectedAt: integer("selected_at", { mode: "timestamp" }),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("user_guideline_selection_patient_idx").on(table.patientId),
  ],
);

export const guidelineJobs = sqliteTable(
  "guideline_jobs",
  {
    id: text("id").primaryKey(),
    type: text("type", {
      enum: ["recommendation", "analysis", "second-opinion"],
    }).notNull(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    guidelineId: text("guideline_id"),
    audience: text("audience", { enum: ["patient", "caregiver"] })
      .notNull()
      .default("patient"),
    contextHash: text("context_hash"),
    questionHash: text("question_hash"),
    language: text("language").notNull().default("en"),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    generationKey: text("generation_key"),
    status: text("status", {
      enum: ["queued", "processing", "completed", "failed"],
    })
      .notNull()
      .default("queued"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    lastError: text("last_error"),
    resultId: text("result_id"),
    payload: text("payload"),
    result: text("result"),
    pdfKey: text("pdf_key"),
    queuedAt: integer("queued_at", { mode: "timestamp" }).notNull(),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    nextAttemptAt: integer("next_attempt_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("guideline_jobs_patient_idx").on(table.patientId),
    index("guideline_jobs_status_idx").on(table.status),
    index("guideline_jobs_guideline_idx").on(table.guidelineId),
    index("guideline_jobs_audience_idx").on(table.audience),
    uniqueIndex("guideline_jobs_generation_key_unique")
      .on(table.generationKey)
      .where(sql`${table.generationKey} IS NOT NULL`),
  ],
);

export const deepResearchRequests = sqliteTable(
  "deep_research_requests",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    documentId: text("document_id").references(() => documents.id, {
      onDelete: "cascade",
    }),
    topic: text("topic"),
    status: text("status", {
      enum: ["queued", "processing", "completed", "failed", "canceled"],
    })
      .notNull()
      .default("queued"),
    currentRound: integer("current_round").notNull().default(0),
    totalRounds: integer("total_rounds").notNull().default(3),
    priority: text("priority", { enum: ["standard", "urgent"] })
      .notNull()
      .default("standard"),
    metadata: text("metadata"),
    traceId: text("trace_id"),
    error: text("error"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
  },
  (table) => [
    index("deep_research_requests_patient_idx").on(table.patientId),
    index("deep_research_requests_status_idx").on(table.status),
  ],
);

export const deepResearchSections = sqliteTable(
  "deep_research_sections",
  {
    id: text("id").primaryKey(),
    requestId: text("request_id")
      .notNull()
      .references(() => deepResearchRequests.id, { onDelete: "cascade" }),
    sectionKey: text("section_key").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    ordering: integer("ordering").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("deep_research_sections_request_idx").on(table.requestId),
    index("deep_research_sections_key_idx").on(table.sectionKey),
  ],
);

export const deepResearchTrials = sqliteTable(
  "deep_research_trials",
  {
    id: text("id").primaryKey(),
    requestId: text("request_id")
      .notNull()
      .references(() => deepResearchRequests.id, { onDelete: "cascade" }),
    nctId: text("nct_id").notNull(),
    title: text("title").notNull(),
    phase: text("phase"),
    status: text("status"),
    sponsor: text("sponsor"),
    location: text("location"),
    rationale: text("rationale"),
    matchLevel: text("match_level"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("deep_research_trials_request_idx").on(table.requestId),
    index("deep_research_trials_nct_idx").on(table.nctId),
  ],
);

// ---------------------------------------------------------------------------
// Data contribution & rewards
// ---------------------------------------------------------------------------

export const dataCampaigns = sqliteTable(
  "data_campaigns",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    campaignType: text("campaign_type", {
      enum: ["academic", "commercial"],
    }).notNull(),
    organizationName: text("organization_name").notNull(),
    requestorType: text("requestor_type", {
      enum: ["academic", "commercial", "government", "nonprofit", "internal"],
    })
      .notNull()
      .default("academic"),
    usageType: text("usage_type", {
      enum: ["research", "commercial", "mixed"],
    })
      .notNull()
      .default("research"),
    purpose: text("purpose"),
    cohortCriteria: text("cohort_criteria").notNull().default("{}"),
    rewardType: text("reward_type").notNull().default("tango_amazon_gift_card"),
    rewardAmountCents: integer("reward_amount_cents").notNull().default(0),
    rewardCurrency: text("reward_currency").notNull().default("USD"),
    startDate: text("start_date").notNull(),
    endDate: text("end_date"),
    status: text("status").notNull().default("active"),
    eligibilityCriteria: text("eligibility_criteria").notNull(),
    dataSnapshotVersion: text("data_snapshot_version"),
    metadata: text("metadata"),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    approvedBy: text("approved_by").references(() => user.id, {
      onDelete: "set null",
    }),
    approvedAt: integer("approved_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("data_campaigns_status_idx").on(table.status),
    index("data_campaigns_start_idx").on(table.startDate),
  ],
);

export const patientConsents = sqliteTable(
  "patient_consents",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => dataCampaigns.id, { onDelete: "cascade" }),
    consentGiven: integer("consent_given", { mode: "boolean" }).notNull(),
    consentDate: integer("consent_date", { mode: "timestamp" }).notNull(),
    consentFormVersion: text("consent_form_version"),
    payloadHash: text("payload_hash"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    metadata: text("metadata"),
    revokedAt: integer("revoked_at", { mode: "timestamp" }),
    revokeReason: text("revoke_reason"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_consents_unique").on(
      table.patientId,
      table.campaignId,
    ),
    index("patient_consents_status_idx").on(table.consentGiven),
  ],
);

export const consentEvents = sqliteTable(
  "consent_events",
  {
    id: text("id").primaryKey(),
    consentId: text("consent_id")
      .notNull()
      .references(() => patientConsents.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    payload: text("payload"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [index("consent_events_consent_idx").on(table.consentId)],
);

export const rewardLedgerEntries = sqliteTable(
  "reward_ledger_entries",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => dataCampaigns.id, { onDelete: "cascade" }),
    consentId: text("consent_id")
      .notNull()
      .references(() => patientConsents.id, { onDelete: "cascade" }),
    exportId: text("export_id"),
    entryType: text("entry_type").notNull(),
    status: text("status").notNull().default("pending"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    reference: text("reference"),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("reward_ledger_patient_idx").on(table.patientId),
    index("reward_ledger_campaign_idx").on(table.campaignId),
    index("reward_ledger_status_idx").on(table.status),
    uniqueIndex("reward_ledger_export_unique").on(table.exportId),
  ],
);

export const paymentBatches = sqliteTable(
  "payment_batches",
  {
    id: text("id").primaryKey(),
    processor: text("processor").notNull(),
    status: text("status", {
      enum: [
        "building",
        "pending",
        "submitting",
        "submitted",
        "reconciled",
        "failed",
        "canceled",
      ],
    })
      .notNull()
      .default("pending"),
    submittedBy: text("submitted_by").references(() => user.id, {
      onDelete: "set null",
    }),
    queueEnqueuedAt: integer("queue_enqueued_at", { mode: "timestamp" }),
    submittedAt: integer("submitted_at", { mode: "timestamp" }),
    submissionLeaseExpiresAt: integer("submission_lease_expires_at", {
      mode: "timestamp",
    }),
    notes: text("notes"),
    metadata: text("metadata"),
    retryAttempts: integer("retry_attempts").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("payment_batches_status_idx").on(table.status),
    index("payment_batches_submission_lease_idx").on(
      table.status,
      table.submissionLeaseExpiresAt,
    ),
  ],
);

export const paymentBatchItems = sqliteTable(
  "payment_batch_items",
  {
    id: text("id").primaryKey(),
    batchId: text("batch_id")
      .notNull()
      .references(() => paymentBatches.id, { onDelete: "cascade" }),
    ledgerEntryId: text("ledger_entry_id")
      .notNull()
      .references(() => rewardLedgerEntries.id, { onDelete: "cascade" }),
    status: text("status", {
      enum: ["pending", "processing", "failed", "completed"],
    })
      .notNull()
      .default("pending"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    metadata: text("metadata"),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("payment_batch_items_ledger_unique").on(table.ledgerEntryId),
    index("payment_batch_items_batch_idx").on(table.batchId),
    index("payment_batch_items_status_idx").on(table.status),
  ],
);

export const paymentRecords = sqliteTable(
  "payment_records",
  {
    id: text("id").primaryKey(),
    ledgerEntryId: text("ledger_entry_id")
      .notNull()
      .references(() => rewardLedgerEntries.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => dataCampaigns.id, { onDelete: "cascade" }),
    consentId: text("consent_id").references(() => patientConsents.id, {
      onDelete: "set null",
    }),
    batchId: text("batch_id").references(() => paymentBatches.id, {
      onDelete: "set null",
    }),
    status: text("status", {
      enum: ["pending", "processing", "completed", "failed", "canceled"],
    })
      .notNull()
      .default("pending"),
    paymentMethod: text("payment_method"),
    processor: text("processor"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    reference: text("reference"),
    notes: text("notes"),
    metadata: text("metadata"),
    processedBy: text("processed_by").references(() => user.id, {
      onDelete: "set null",
    }),
    processedAt: integer("processed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("payment_records_ledger_unique").on(table.ledgerEntryId),
    index("payment_records_patient_idx").on(table.patientId),
    index("payment_records_status_idx").on(table.status),
  ],
);

export const dataExports = sqliteTable(
  "data_exports",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => dataCampaigns.id, { onDelete: "cascade" }),
    exportDate: integer("export_date", { mode: "timestamp" }).notNull(),
    dataTypes: text("data_types").notNull(),
    anonymizedData: text("anonymized_data"),
    exportFormat: text("export_format").notNull().default("json"),
    storageKey: text("storage_key"),
    downloadUrl: text("download_url"),
    urlExpiresAt: integer("url_expires_at", { mode: "timestamp" }),
    exportedBy: text("exported_by").references(() => user.id, {
      onDelete: "set null",
    }),
    downloadedAt: integer("downloaded_at", { mode: "timestamp" }),
    metadata: text("metadata"),
    validationReportKey: text("validation_report_key"),
    recordCount: integer("record_count").notNull(),
    paymentStatus: text("payment_status").notNull().default("pending"),
    paymentReference: text("payment_reference"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("data_exports_patient_idx").on(table.patientId),
    index("data_exports_campaign_idx").on(table.campaignId),
  ],
);

export const campaignDocuments = sqliteTable(
  "campaign_documents",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => dataCampaigns.id, { onDelete: "cascade" }),
    documentType: text("document_type").notNull(),
    storageKey: text("storage_key").notNull(),
    version: integer("version").notNull().default(1),
    uploadedBy: text("uploaded_by").references(() => user.id, {
      onDelete: "set null",
    }),
    uploadedAt: integer("uploaded_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [index("campaign_documents_campaign_idx").on(table.campaignId)],
);

export const campaignCohortFilters = sqliteTable(
  "campaign_cohort_filters",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => dataCampaigns.id, { onDelete: "cascade" }),
    jsonFilter: text("json_filter").notNull(),
    description: text("description"),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("campaign_cohort_filters_campaign_idx").on(table.campaignId),
  ],
);

export const campaignMatches = sqliteTable(
  "campaign_matches",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => dataCampaigns.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    eligibilityStatus: text("eligibility_status").notNull().default("matched"),
    matchReason: text("match_reason"),
    matchedAt: integer("matched_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("campaign_matches_campaign_idx").on(table.campaignId),
    uniqueIndex("campaign_matches_unique").on(
      table.campaignId,
      table.patientId,
    ),
  ],
);

export const campaignExportJobs = sqliteTable(
  "campaign_export_jobs",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => dataCampaigns.id, { onDelete: "cascade" }),
    patientId: text("patient_id").references(() => user.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull(),
    requestedBy: text("requested_by").references(() => user.id, {
      onDelete: "set null",
    }),
    priority: text("priority").notNull().default("standard"),
    recordCount: integer("record_count"),
    estimatedSizeBytes: integer("estimated_size_bytes"),
    exportUrl: text("export_url"),
    validationReportKey: text("validation_report_key"),
    encryptionKeyId: text("encryption_key_id"),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    payload: text("payload"),
    queueEnqueuedAt: integer("queue_enqueued_at", { mode: "timestamp" }),
    dispatchAttempts: integer("dispatch_attempts").notNull().default(0),
    lastDispatchError: text("last_dispatch_error"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    executionToken: text("execution_token"),
    executionAttempts: integer("execution_attempts").notNull().default(0),
    leaseExpiresAt: integer("lease_expires_at", { mode: "timestamp" }),
    availableAt: integer("available_at", { mode: "timestamp" }),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    updatedAt: integer("updated_at", { mode: "timestamp" }),
  },
  (table) => [
    index("campaign_export_jobs_campaign_idx").on(table.campaignId),
    index("campaign_export_jobs_patient_idx").on(table.patientId),
    index("campaign_export_jobs_status_idx").on(table.status),
    index("campaign_export_jobs_dispatch_idx").on(
      table.status,
      table.queueEnqueuedAt,
      table.createdAt,
    ),
  ],
);

export const campaignExportResults = sqliteTable("campaign_export_results", {
  jobId: text("job_id")
    .primaryKey()
    .references(() => campaignExportJobs.id, { onDelete: "cascade" }),
  piiFindings: text("pii_findings"),
  completenessScore: real("completeness_score"),
  anonymizationScore: real("anonymization_score"),
  validationSummary: text("validation_summary"),
  generatedAt: integer("generated_at", { mode: "timestamp" }).notNull(),
});

// ---------------------------------------------------------------------------
// Shared infrastructure helpers
// ---------------------------------------------------------------------------

export const integrationDeadLetters = sqliteTable(
  "integration_dead_letters",
  {
    id: text("id").primaryKey(),
    queueName: text("queue_name").notNull(),
    payload: text("payload").notNull(),
    lastError: text("last_error"),
    attempts: integer("attempts").notNull().default(0),
    status: text("status", { enum: ["pending", "resolved"] })
      .notNull()
      .default("pending"),
    acknowledgedBy: text("acknowledged_by").references(() => user.id, {
      onDelete: "set null",
    }),
    acknowledgedAt: integer("acknowledged_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("integration_dead_letters_queue_idx").on(table.queueName),
    index("integration_dead_letters_status_idx").on(table.status),
  ],
);

// ---------------------------------------------------------------------------
// Email notifications system
// ---------------------------------------------------------------------------

export const emailNotifications = sqliteTable(
  "email_notifications",
  {
    id: text("id").primaryKey(),
    to: text("to").notNull(),
    subject: text("subject").notNull(),
    template: text("template").notNull(),
    data: text("data"), // JSON string
    priority: text("priority", { enum: ["low", "normal", "high"] })
      .notNull()
      .default("normal"),
    scheduledAt: integer("scheduled_at", { mode: "timestamp" }),
    status: text("status", {
      enum: ["pending", "processing", "sent", "failed", "cancelled"],
    })
      .notNull()
      .default("pending"),
    retryCount: integer("retry_count").notNull().default(0),
    idempotencyKey: text("idempotency_key"),
    leaseExpiresAt: integer("lease_expires_at", { mode: "timestamp" }),
    lastError: text("last_error"),
    providerMessageId: text("provider_message_id"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }),
    sentAt: integer("sent_at", { mode: "timestamp" }),
  },
  (table) => [
    uniqueIndex("email_notifications_idempotency_unique")
      .on(table.idempotencyKey)
      .where(sql`${table.idempotencyKey} IS NOT NULL`),
    index("email_notifications_to_idx").on(table.to),
    index("email_notifications_status_idx").on(table.status),
    index("email_notifications_lease_idx").on(
      table.status,
      table.leaseExpiresAt,
    ),
    index("email_notifications_priority_idx").on(table.priority),
    index("email_notifications_scheduled_at_idx").on(table.scheduledAt),
    index("email_notifications_created_at_idx").on(table.createdAt),
  ],
);

export const notificationPreferences = sqliteTable(
  "notification_preferences",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
    categories: text("categories").notNull().default("{}"), // JSON string with category preferences
    frequency: text("frequency", {
      enum: ["immediate", "daily", "weekly", "never"],
    })
      .notNull()
      .default("daily"),
    digestTime: text("digest_time").notNull().default("09:00"), // HH:MM format
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("notification_preferences_email_idx").on(table.email),
    index("notification_preferences_enabled_idx").on(table.enabled),
  ],
);

// ---------------------------------------------------------------------------
// Task Management
// ---------------------------------------------------------------------------

export const todo = sqliteTable(
  "todo",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    completed: integer("completed", { mode: "boolean" })
      .notNull()
      .default(false),
    dueDate: integer("due_date", { mode: "timestamp" }),
    priority: text("priority", {
      enum: ["low", "normal", "high", "urgent"],
    })
      .notNull()
      .default("normal"),
    column: text("column", {
      enum: ["todo", "in_progress", "done"],
    })
      .notNull()
      .default("todo"),
    position: integer("position").notNull().default(0),
    assigneeId: text("assignee_id").references(() => user.id, {
      onDelete: "set null",
    }),
    category: text("category", {
      enum: [
        "medication",
        "appointment",
        "exercise",
        "diet",
        "lab_work",
        "other",
      ],
    })
      .notNull()
      .default("other"),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp" }),
  },
  (table) => [
    index("todo_user_idx").on(table.userId),
    index("todo_patient_idx").on(table.patientId),
    index("todo_due_date_idx").on(table.dueDate),
    index("todo_priority_idx").on(table.priority),
    index("todo_completed_idx").on(table.completed),
    index("todo_column_idx").on(table.column),
    // Composite indexes for common query patterns
    index("todo_patient_deleted_composite").on(
      table.patientId,
      table.deletedAt,
    ),
    index("todo_patient_completed_composite").on(
      table.patientId,
      table.completed,
    ),
    index("todo_patient_due_composite").on(table.patientId, table.dueDate),
  ],
);

export const taskAttachments = sqliteTable(
  "task_attachments",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => todo.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    uploadedBy: text("uploaded_by")
      .notNull()
      .references(() => user.id, { onDelete: "set null" }),
    fileName: text("file_name").notNull(),
    fileSize: integer("file_size").notNull(),
    mimeType: text("mime_type").notNull(),
    storageKey: text("storage_key").notNull(),
    description: text("description"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("task_attachments_task_idx").on(table.taskId),
    index("task_attachments_patient_idx").on(table.patientId),
    index("task_attachments_storage_idx").on(table.storageKey),
  ],
);

export const taskActivityLog = sqliteTable(
  "task_activity_log",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => todo.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    fieldChanged: text("field_changed"),
    oldValue: text("old_value"),
    newValue: text("new_value"),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("task_activity_task_idx").on(table.taskId),
    index("task_activity_patient_idx").on(table.patientId),
    index("task_activity_actor_idx").on(table.actorId),
    index("task_activity_created_idx").on(table.createdAt),
  ],
);

// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------

/**
 * Service types that require payment
 */
export const SERVICE_TYPE_VALUES = [
  "document_ingestion",
  "guideline_analysis",
  "guideline_recommendation",
  "second_opinion",
  "deep_search",
  "trial_matcher",
  "molecular_tumor_board",
  "his_export",
  "patient_education",
] as const;

/**
 * Links app users to their Stripe customer IDs
 */
export const stripeCustomers = sqliteTable(
  "stripe_customers",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    stripeCustomerId: text("stripe_customer_id").notNull().unique(),
    email: text("email").notNull(),
    metadata: text("metadata"), // JSON for extra Stripe data
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("stripe_customers_user_idx").on(table.userId),
    uniqueIndex("stripe_customers_stripe_idx").on(table.stripeCustomerId),
  ],
);

/**
 * User credit wallet for LLM service usage
 */
export const creditBalances = sqliteTable("credit_balances", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  balance: integer("balance").notNull().default(0), // Available credits
  reservedBalance: integer("reserved_balance").notNull().default(0), // Credits held for in-progress jobs
  lifetimePurchased: integer("lifetime_purchased").notNull().default(0),
  lifetimeUsed: integer("lifetime_used").notNull().default(0),
  freeTrialUsed: integer("free_trial_used").notNull().default(0), // Out of FREE_TRIAL_CREDITS (default 3)
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

/**
 * Credit transaction types
 */
export const CREDIT_TRANSACTION_TYPES = [
  "purchase", // Bought credits via Stripe
  "free_trial", // Used free trial credit
  "usage", // Spent on a job (confirmed)
  "refund", // Job failed, credit returned
  "adjustment", // Manual admin adjustment
  "reservation", // Credit held for pending job
  "release", // Reserved credit released (job completed/failed)
] as const;

/**
 * Audit log for all credit changes
 */
export const creditTransactions = sqliteTable(
  "credit_transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type", { enum: CREDIT_TRANSACTION_TYPES }).notNull(),
    amount: integer("amount").notNull(), // Positive for additions, negative for deductions
    balanceAfter: integer("balance_after").notNull(),
    serviceType: text("service_type", { enum: SERVICE_TYPE_VALUES }),
    jobId: text("job_id"), // Reference to the job that consumed/refunded credit
    stripeSessionId: text("stripe_session_id"), // For purchase transactions
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    description: text("description"),
    metadata: text("metadata"), // JSON
    mutationMode: text("mutation_mode", {
      enum: ["legacy", "trigger_v1"],
    })
      .notNull()
      .default("legacy"),
    sourceTransactionId: text("source_transaction_id"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("credit_transactions_user_idx").on(table.userId),
    index("credit_transactions_type_idx").on(table.type),
    index("credit_transactions_job_idx").on(table.jobId),
    index("credit_transactions_created_idx").on(table.createdAt),
    uniqueIndex("credit_transactions_stripe_session_unique")
      .on(table.stripeSessionId)
      .where(sql`${table.stripeSessionId} is not null`),
    uniqueIndex("credit_transactions_source_type_unique")
      .on(table.sourceTransactionId, table.type)
      .where(sql`${table.sourceTransactionId} is not null`),
  ],
);

/**
 * Stripe checkout session status
 */
export const CHECKOUT_SESSION_STATUS = [
  "pending",
  "completed",
  "expired",
  "failed",
] as const;

/**
 * Track Stripe checkout sessions
 */
export const stripeCheckoutSessions = sqliteTable(
  "stripe_checkout_sessions",
  {
    id: text("id").primaryKey(), // Stripe session ID (cs_xxx)
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stripeCustomerId: text("stripe_customer_id"),
    status: text("status", { enum: CHECKOUT_SESSION_STATUS })
      .notNull()
      .default("pending"),
    creditsPurchased: integer("credits_purchased").notNull(),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("usd"),
    paymentIntentId: text("payment_intent_id"),
    metadata: text("metadata"), // JSON
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("stripe_checkout_sessions_user_idx").on(table.userId),
    index("stripe_checkout_sessions_status_idx").on(table.status),
  ],
);

/**
 * Payment status for individual jobs
 */
export const JOB_PAYMENT_STATUS = [
  "free_admin", // Admin user, no charge
  "free_trial", // Used free trial credit
  "free_upgrade", // Versioned one-time upgrade, no charge
  "reserved", // Credit reserved, job in progress
  "charged", // Credit deducted, job completed
  "refunded", // Job failed, credit returned
  "reserving", // Reservation claim is being persisted
  "charging", // Usage settlement is being persisted
  "refunding", // Refund settlement is being persisted
  "reservation_failed", // Reservation could not be completed
] as const;

/**
 * Link jobs to their payment/credit status
 */
export const jobPaymentRecords = sqliteTable(
  "job_payment_records",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    serviceType: text("service_type", { enum: SERVICE_TYPE_VALUES }).notNull(),
    jobId: text("job_id").notNull(), // ID from the respective job table
    paymentStatus: text("payment_status", {
      enum: JOB_PAYMENT_STATUS,
    }).notNull(),
    reservationTransactionId: text("reservation_transaction_id"), // Links to creditTransactions
    creditsCharged: integer("credits_charged").notNull().default(0),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("job_payment_records_user_idx").on(table.userId),
    index("job_payment_records_job_idx").on(table.jobId),
    index("job_payment_records_service_idx").on(table.serviceType),
    uniqueIndex("job_payment_records_unique").on(
      table.serviceType,
      table.jobId,
    ),
  ],
);

export const ANALYSIS_REPORT_UPGRADE_STATUS = ["active", "consumed"] as const;

export const analysisReportUpgradeGrants = sqliteTable(
  "analysis_report_upgrade_grants",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    engine: text("engine", {
      enum: [
        "guideline",
        "second_opinion",
        "trial_matcher",
        "deep_search",
        "molecular_tumor_board",
      ],
    }).notNull(),
    legacyArtifactId: text("legacy_artifact_id").notNull(),
    targetPromptVersion: integer("target_prompt_version").notNull(),
    targetSchemaVersion: integer("target_schema_version").notNull(),
    status: text("status", { enum: ANALYSIS_REPORT_UPGRADE_STATUS })
      .notNull()
      .default("active"),
    jobId: text("job_id"),
    paymentRecordId: text("payment_record_id").references(
      () => jobPaymentRecords.id,
      { onDelete: "set null" },
    ),
    lastError: text("last_error"),
    consumedAt: integer("consumed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("analysis_report_upgrade_grants_version_unique").on(
      table.engine,
      table.legacyArtifactId,
      table.targetPromptVersion,
      table.targetSchemaVersion,
    ),
    index("analysis_report_upgrade_grants_patient_status_idx").on(
      table.patientId,
      table.status,
    ),
    index("analysis_report_upgrade_grants_job_idx").on(table.jobId),
  ],
);

export const RUN_ALL_STATUS_VALUES = [
  "planning",
  "waiting_for_recommendation",
  "dispatching",
  "processing",
  "completed",
  "partial_failed",
  "failed",
  "canceled",
] as const;

export const RUN_ALL_CHILD_TOOL_VALUES = [
  "guidelineRecommendation",
  "guidelineAnalysis",
  "secondOpinion",
  "trials",
  "molecularTumorBoard",
] as const;

export const RUN_ALL_CHILD_STATUS_VALUES = [
  "planned",
  "blocked",
  "waiting",
  "ready",
  "dispatching",
  "queued",
  "running",
  "retrying",
  "skipped",
  "completed",
  "failed",
  "canceled",
] as const;

export const runAllRuns = sqliteTable(
  "run_all_runs",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    billingUserId: text("billing_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    audience: text("audience", { enum: ["patient", "caregiver"] })
      .notNull()
      .default("caregiver"),
    language: text("language").notNull().default("en"),
    orchestrationVersion: integer("orchestration_version").notNull().default(1),
    patientSnapshotId: text("patient_snapshot_id"),
    patientSnapshotHash: text("patient_snapshot_hash"),
    conditionKey: text("condition_key"),
    conditionLabel: text("condition_label"),
    revision: integer("revision").notNull().default(0),
    recommendedGuidelineId: text("recommended_guideline_id"),
    status: text("status", { enum: RUN_ALL_STATUS_VALUES })
      .notNull()
      .default("planning"),
    traceId: text("trace_id"),
    lastError: text("last_error"),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("run_all_runs_patient_idx").on(table.patientId),
    index("run_all_runs_status_idx").on(table.status),
    uniqueIndex("run_all_runs_active_patient_unique")
      .on(table.patientId)
      .where(
        sql`${table.status} in ('planning', 'waiting_for_recommendation', 'dispatching', 'processing')`,
      ),
  ],
);

export const runAllChildJobs = sqliteTable(
  "run_all_child_jobs",
  {
    id: text("id").primaryKey(),
    runId: text("run_id")
      .notNull()
      .references(() => runAllRuns.id, { onDelete: "cascade" }),
    tool: text("tool", { enum: RUN_ALL_CHILD_TOOL_VALUES }).notNull(),
    serviceType: text("service_type", { enum: SERVICE_TYPE_VALUES }),
    jobId: text("job_id").notNull(),
    status: text("status", { enum: RUN_ALL_CHILD_STATUS_VALUES })
      .notNull()
      .default("planned"),
    requiresPayment: integer("requires_payment", { mode: "boolean" })
      .notNull()
      .default(true),
    paymentRecordId: text("payment_record_id").references(
      () => jobPaymentRecords.id,
      { onDelete: "set null" },
    ),
    creditsRequired: integer("credits_required").notNull().default(9),
    dependencyTool: text("dependency_tool", {
      enum: RUN_ALL_CHILD_TOOL_VALUES,
    }),
    payload: text("payload"),
    dispatchAttempts: integer("dispatch_attempts").notNull().default(0),
    maxDispatchAttempts: integer("max_dispatch_attempts").notNull().default(5),
    executionAttempt: integer("execution_attempt").notNull().default(0),
    maxExecutionAttempts: integer("max_execution_attempts")
      .notNull()
      .default(3),
    sanitizedErrorCode: text("sanitized_error_code"),
    resultReference: text("result_reference"),
    nextAttemptAt: integer("next_attempt_at", { mode: "timestamp" }),
    lastError: text("last_error"),
    dispatchedAt: integer("dispatched_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("run_all_child_jobs_run_idx").on(table.runId),
    index("run_all_child_jobs_status_retry_idx").on(
      table.status,
      table.nextAttemptAt,
    ),
    index("run_all_child_jobs_job_idx").on(table.jobId),
    uniqueIndex("run_all_child_jobs_run_tool_unique").on(
      table.runId,
      table.tool,
    ),
    uniqueIndex("run_all_child_jobs_service_job_unique")
      .on(table.serviceType, table.jobId)
      .where(sql`${table.serviceType} IS NOT NULL`),
  ],
);

export const runAllChildDependencies = sqliteTable(
  "run_all_child_dependencies",
  {
    id: text("id").primaryKey(),
    runId: text("run_id")
      .notNull()
      .references(() => runAllRuns.id, { onDelete: "cascade" }),
    childJobId: text("child_job_id")
      .notNull()
      .references(() => runAllChildJobs.id, { onDelete: "cascade" }),
    prerequisiteChildJobId: text("prerequisite_child_job_id")
      .notNull()
      .references(() => runAllChildJobs.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("run_all_child_dependencies_run_idx").on(table.runId),
    uniqueIndex("run_all_child_dependencies_edge_unique").on(
      table.childJobId,
      table.prerequisiteChildJobId,
    ),
  ],
);

export const runAllEvents = sqliteTable(
  "run_all_events",
  {
    eventId: text("event_id").primaryKey(),
    runId: text("run_id")
      .notNull()
      .references(() => runAllRuns.id, { onDelete: "cascade" }),
    childJobId: text("child_job_id").references(() => runAllChildJobs.id, {
      onDelete: "set null",
    }),
    jobId: text("job_id"),
    worker: text("worker").notNull(),
    fromState: text("from_state"),
    toState: text("to_state").notNull(),
    phase: text("phase"),
    attempt: integer("attempt"),
    maximumAttempts: integer("maximum_attempts"),
    nextRetryAt: integer("next_retry_at", { mode: "timestamp" }),
    resultReference: text("result_reference"),
    sanitizedErrorCode: text("sanitized_error_code"),
    source: text("source").notNull().default("worker"),
    occurredAt: integer("occurred_at", { mode: "timestamp" }).notNull(),
    acceptedAt: integer("accepted_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("run_all_events_run_occurred_idx").on(table.runId, table.occurredAt),
    index("run_all_events_job_idx").on(table.jobId),
  ],
);

export const clinicalReworkBatches = sqliteTable(
  "clinical_rework_batches",
  {
    id: text("id").primaryKey(),
    resolverVersion: integer("resolver_version").notNull(),
    phase: text("phase", {
      enum: ["inventory", "archive", "regenerate", "promote", "verify"],
    })
      .notNull()
      .default("inventory"),
    status: text("status", {
      enum: ["pending", "processing", "completed", "failed"],
    })
      .notNull()
      .default("pending"),
    adminUserId: text("admin_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    patientId: text("patient_id").references(() => user.id, {
      onDelete: "restrict",
    }),
    itemCount: integer("item_count").notNull().default(0),
    metadata: text("metadata"),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("clinical_rework_batches_status_idx").on(table.status, table.phase),
    index("clinical_rework_batches_patient_idx").on(table.patientId),
  ],
);

export const clinicalReworkItems = sqliteTable(
  "clinical_rework_items",
  {
    id: text("id").primaryKey(),
    batchId: text("batch_id")
      .notNull()
      .references(() => clinicalReworkBatches.id, { onDelete: "cascade" }),
    artifactType: text("artifact_type").notNull(),
    artifactId: text("artifact_id").notNull(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    originalSnapshotId: text("original_snapshot_id").references(
      () => patientContextSnapshots.id,
      { onDelete: "restrict" },
    ),
    originalSnapshotHash: text("original_snapshot_hash"),
    originalPaymentRecordId: text("original_payment_record_id").references(
      () => jobPaymentRecords.id,
      { onDelete: "set null" },
    ),
    archiveId: text("archive_id").notNull(),
    archiveR2Key: text("archive_r2_key"),
    archiveChecksum: text("archive_checksum"),
    referencedR2Keys: text("referenced_r2_keys"),
    originalParameters: text("original_parameters"),
    replacementId: text("replacement_id").notNull(),
    replacementPaymentRecordId: text(
      "replacement_payment_record_id",
    ).references(() => jobPaymentRecords.id, { onDelete: "set null" }),
    state: text("state", {
      enum: [
        "inventoried",
        "archived",
        "regenerating",
        "validated",
        "promoted",
        "verified",
        "manual_source_unavailable",
        "failed",
      ],
    })
      .notNull()
      .default("inventoried"),
    attempts: integer("attempts").notNull().default(0),
    errorCode: text("error_code"),
    leasedUntil: integer("leased_until", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("clinical_rework_items_artifact_unique").on(
      table.artifactType,
      table.artifactId,
    ),
    uniqueIndex("clinical_rework_items_archive_unique").on(table.archiveId),
    uniqueIndex("clinical_rework_items_replacement_unique").on(
      table.replacementId,
    ),
    index("clinical_rework_items_batch_state_idx").on(
      table.batchId,
      table.state,
    ),
    index("clinical_rework_items_patient_idx").on(table.patientId),
  ],
);

export const molecularTumorBoardReports = sqliteTable(
  "molecular_tumor_board_reports",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    pathologyDocumentId: text("pathology_document_id").notNull(),
    genomicsDocumentId: text("genomics_document_id").notNull(),
    inputHash: text("input_hash").notNull(),
    status: text("status", {
      enum: ["queued", "processing", "completed", "failed"],
    })
      .notNull()
      .default("queued"),
    agent: text("agent").notNull(),
    language: text("language").notNull().default("en"),
    promptVersion: integer("prompt_version").notNull().default(1),
    schemaVersion: integer("schema_version").notNull().default(1),
    generationKey: text("generation_key"),
    reportMarkdown: text("report_markdown"),
    reportManifest: text("report_manifest"),
    pdfKey: text("pdf_key"),
    lastError: text("last_error"),
    metadata: text("metadata"),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("molecular_tumor_board_reports_patient_idx").on(table.patientId),
    index("molecular_tumor_board_reports_status_idx").on(table.status),
    index("molecular_tumor_board_patient_status_completed_idx").on(
      table.patientId,
      table.status,
      table.completedAt,
    ),
    index("molecular_tumor_board_reports_hash_idx").on(table.inputHash),
    uniqueIndex("molecular_tumor_board_reports_generation_key_unique")
      .on(table.generationKey)
      .where(sql`${table.generationKey} IS NOT NULL`),
  ],
);

export type SelectTodo = typeof todo.$inferSelect;
export type InsertTodo = typeof todo.$inferInsert;
export type SelectDocument = typeof documents.$inferSelect;
export type SelectPatientProfile = typeof patientProfiles.$inferSelect;
export type SelectPatientAttentionEvent =
  typeof patientAttentionEvents.$inferSelect;
export type SelectSupportAuditEntry = typeof supportAuditEntries.$inferSelect;
export type SelectCaregiverRoleEvent = typeof caregiverRoleEvents.$inferSelect;

export { cohortRefreshProgress } from "./cohort-refresh-schema";
export {
  artifactDeletionItems,
  artifactDeletionJobs,
  trialMatchCheckpoints,
} from "./durable-artifact-schema";
export { messageMutationClock } from "./message-clock-schema";
