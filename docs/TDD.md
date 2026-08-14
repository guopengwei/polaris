# Technical Design Document (TDD): Polaris

## 1. System Topology & Edge Architecture

Polaris is a distributed serverless monorepo designed for the **Cloudflare Workers** runtime. Edge execution can reduce network distance, but latency, cold-start behavior, availability, and capacity must be measured against explicit service-level objectives in each deployed region.

```mermaid
graph TD
    Client[React Router v7 Frontend] -->|HTTP Request / SSE| Gateway[wrangler.jsonc React Router App]
    Gateway -->|Read/Write| DB[(Cloudflare D1 SQLite Database)]
    Gateway -->|Cache Lookup| Cache[D1 LLM Cache]
    Gateway -->|Asynchronous Dispatch| Queue[Cloudflare Queues]

    %% Message Queues to workers
    Queue -->|trials-queue| TrialsWorker[wrangler.trials.jsonc Trial Matcher]
    Queue -->|mtb-queue| MTBWorker[wrangler.molecular-tumor-board.jsonc MTB Engine]
    Queue -->|guideline-queue| GuideWorker[wrangler.guideline.jsonc Guideline Mapper]
    Queue -->|deep-search-queue| SearchWorker[wrangler.deep-search.jsonc Deep Search]
    Queue -->|notification-queue| NotifWorker[wrangler.notifications.jsonc Notification Dispatcher]

    %% Third-party integrations
    Gateway -->|Secure Proxy| ProxyWorker[wrangler.gemini-proxy.jsonc Gemini Secure Proxy]
    ProxyWorker -->|Rate-Limited API Call| Gemini[Google Gemini API]

    Gateway -->|Asset Sync| R2[(Cloudflare R2 Bucket)]
    MTBWorker -->|Google Search Grounding| GoogleSearch[Google Search API]
```

### 1.1 Edge Infrastructure Components

1. **Client Frontend**: A Vite-compiled **React Router v7** single-page application hosted and rendered dynamically at the edge.
2. **React Router application (`wrangler.jsonc`)**: The authenticated edge boundary processes client HTTP and Server-Sent Events (SSE), applies **Better Auth** authorization and rate limits, reads and writes relational data, and publishes work to asynchronous queues.
3. **Specialized Intelligence Workers**: Dedicated background micro-workers that execute long-running AI orchestration, compliance mapping, and ledger reconciliation tasks without blocking client-facing execution paths.
4. **Gemini Secure Proxy (`wrangler.gemini-proxy.jsonc`)**: A secure middleware layer that shields Google Gemini API keys, normalizes upstream request headers, manages API rate limits, and enforces timing-safe bearer-token validation for internal services.
5. **Relational Database (`Cloudflare D1`)**: An edge-replicated SQLite-compatible database accessed via **Drizzle ORM**. D1 workflows in this repository do not assume SQL transaction wrappers; multi-step writes rely on idempotency keys, guarded single-row updates, and sweeper recovery.
6. **Object Storage (`Cloudflare R2`)**: S3-compatible asset store hosting patient document uploads (PDFs, clinical notes), extracted document text/markdown artifacts, generated clinical report PDFs, and user avatars.
7. **Cloudflare Queues**: An asynchronous message broker used with at-least-once delivery semantics. Consumers must remain idempotent and tolerate retries, duplicates, delays, and dead-letter handling.

---

## 2. Database Schema (D1 + Drizzle ORM)

The relational schema uses D1/SQLite through Drizzle. The following section documents its fields, indexes, and constraints; workload-specific indexing, consistency, and performance still require measurement and review.

**D1 write model:** Do not add manual `BEGIN`/`COMMIT` wrappers or rely on
the D1 `batch()` API. Workflows that span multiple D1 statements, R2
writes, payment reservations, or queue sends must be resumable after any single
statement through idempotency keys, guarded conditional updates, and scheduled
sweepers.

---

### 2.1 Authentication & Core Administration

This domain governs identity, active user sessions, third-party authentication credentials, and request-level protection against database abuse.

#### `user`
* **Purpose**: Primary identity table managed by Better Auth, extended for role-based permissions and preferences.
* **Fields**:
  * `id` (text, primary key)
  * `name` (text, not null)
  * `email` (text, not null, unique)
  * `emailVerified` (integer/boolean, not null)
  * `image` (text, nullable)
  * `role` (text, not null) - Constrained by `ALL_USER_ROLE_VALUES` (`"patient"`, `"caregiver"`, `"support"`, `"professional"`, `"admin"`)
  * `preferredLanguage` (text, nullable) - User preference for UI localization and AI translations.
  * `isProxy` (integer/boolean, not null, default `false`)
  * `isProfessional` (integer/boolean, not null, default `false`)
  * `professionalGrantedBy` (text, nullable, references `user.id`)
  * `professionalGrantedAt` (integer/timestamp, nullable)
  * `proxyOwnerId` (text, nullable, references `user.id`)
  * `banned` (integer/boolean, not null, default `false`)
  * `banReason` (text, nullable)
  * `banExpires` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `user_email_idx` on `email`
  * `user_role_idx` on `role`
  * `user_proxy_owner_idx` on `proxyOwnerId`
  * `user_email_format_check` (Check constraint checking email format: contains `@` after the 1st char, and a `.` after the `@` symbol)

#### `session`
* **Purpose**: Active user sessions tracking for multi-device authentication validation.
* **Fields**:
  * `id` (text, primary key)
  * `expiresAt` (integer/timestamp, not null)
  * `token` (text, not null, unique)
  * `ipAddress` (text, nullable)
  * `userAgent` (text, nullable)
  * `userId` (text, not null, references `user.id` with cascade delete)
  * `impersonatedBy` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `session_userId_idx` on `userId`
  * `session_token_idx` on `token`
  * `session_expires_at_idx` on `expiresAt`
  * `session_expires_after_created` (Check constraint enforcing `expiresAt >= createdAt`)

#### `account`
* **Purpose**: Third-party OAuth identity providers linked to a user.
* **Fields**:
  * `id` (text, primary key)
  * `accountId` (text, not null)
  * `providerId` (text, not null)
  * `userId` (text, not null, references `user.id` with cascade delete)
  * `accessToken` (text, nullable)
  * `refreshToken` (text, nullable)
  * `idToken` (text, nullable)
  * `accessTokenExpiresAt` (integer/timestamp, nullable)
  * `refreshTokenExpiresAt` (integer/timestamp, nullable)
  * `scope` (text, nullable)
  * `password` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `account_userId_idx` on `userId`
  * `account_providerId_accountId_idx` on composite `(providerId, accountId)`

#### `verification`
* **Purpose**: Email verification and sign-in flow challenges.
* **Fields**:
  * `id` (text, primary key)
  * `identifier` (text, not null)
  * `value` (text, not null)
  * `expiresAt` (integer/timestamp, not null)
  * `createdAt` (integer/timestamp, nullable)
  * `updatedAt` (integer/timestamp, nullable)
* **Indexes**:
  * `verification_identifier_idx` on `identifier`

#### `rateLimit`
* **Purpose**: Ephemeral storage for tracking rate limits on generic HTTP endpoints.
* **Fields**:
  * `id` (text, primary key)
  * `key` (text, nullable)
  * `count` (integer, nullable)
  * `lastRequest` (integer, nullable)
* **Indexes**:
  * `rateLimit_key_idx`, `rateLimit_last_request_idx`, `rateLimit_count_idx`

#### `request_rate_limits`
* **Purpose**: Edge API gateway-level rate limiter to prevent denial of service.
* **Fields**:
  * `bucket` (text, primary key)
  * `request_count` (integer, not null)
  * `reset_at` (integer/timestamp, not null)
  * `created_at` (integer/timestamp, not null)
  * `updated_at` (integer/timestamp, not null)
* **Indexes**:
  * `request_rate_limits_reset_idx` on `reset_at`

---

### 2.2 Patient Profiles & Proxy Caregiving

Manages core medical summaries, proxy delegation relationships, and unauthenticated document upload routes.

#### `patient_profiles`
* **Purpose**: Summarized patient metadata that acts as the starting point for clinical intelligence mapping.
* **Fields**:
  * `patientId` (text, primary key, references `user.id` with cascade delete)
  * `preferredName` (text, nullable)
  * `preferredLanguage` (text, nullable)
  * `dateOfBirth` (text, nullable) - Stored in standardized ISO `YYYY-MM-DD`
  * `primaryDiagnosis` (text, nullable)
  * `diagnosisStage` (text, nullable)
  * `careFacility` (text, nullable)
  * `oncologyLead` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `carePlanVersion` (integer, not null, default `1`)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `patient_profiles_dob_idx` on `dateOfBirth`
  * `patient_profiles_care_plan_idx` on `carePlanVersion`

#### `patient_caregivers`
* **Purpose**: Links patients with caregivers, defining explicit read/write boundaries.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `caregiverId` (text, not null, references `user.id` with cascade delete)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"accepted"`, `"revoked"]`
  * `relationship` (text, nullable) - Caregiver type (spouse, child, professional caregiver)
  * `accessLevel` (text, not null, default `"view"`) - Legacy, mapping `"view"` -> `"view"`, `"edit"` -> `"manage"`
  * `role` (text, not null, default `"view"`) - Active permission boundary (`"view"` for read-only timeline/reports, `"manage"` for edits, tasks, and billing)
  * `featureFlags` (text/JSON, nullable)
  * `invitationExpiresAt` (integer/timestamp, nullable)
  * `lastAccessedAt` (integer/timestamp, nullable)
  * `invitedBy` (text, nullable, references `user.id` with set null)
  * `invitedAt` (integer/timestamp, not null)
  * `acceptedAt` (integer/timestamp, nullable)
  * `revokedAt` (integer/timestamp, nullable)
  * `deletedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `patient_caregivers_unique` (Unique index on `patientId`, `caregiverId`)
  * `patient_caregivers_patient_idx`, `patient_caregivers_caregiver_idx`, `patient_caregivers_status_idx`, `patient_caregivers_role_idx`

#### `care_team_members`
* **Purpose**: Track invitations and assignments of care team roles.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `memberEmail` (text, not null)
  * `memberName` (text, nullable)
  * `relationship` (text, nullable)
  * `role` (text, not null) - Constrained to `["caregiver"`, `"researcher"`, `"support"]`
  * `status` (text, not null, default `"invited"`) - Constrained to `["invited"`, `"active"`, `"revoked"]`
  * `invitedBy` (text, nullable, references `user.id` with set null)
  * `invitedAt` (integer/timestamp, not null)
  * `respondedAt` (integer/timestamp, nullable)
  * `revokedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `care_team_members_patient_idx` on `patientId`
  * `care_team_unique_invite` (Unique index on `patientId`, `memberEmail`)

#### `caregiver_role_events`
* **Purpose**: Compliance audit trail logging caregiver role creation, modification, or revocation events.
* **Fields**:
  * `id` (text, primary key)
  * `relationshipId` (text, not null, references `patientCaregivers.id` with cascade delete)
  * `actorId` (text, not null, references `user.id` with cascade delete)
  * `eventType` (text, not null) - Action code (e.g. `"role_updated"`, `"access_revoked"`)
  * `payload` (text/JSON, nullable) - Delta tracking of changed settings
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `caregiver_role_events_relationship_idx` on `relationshipId`
  * `caregiver_role_events_actor_idx` on `actorId`

#### `patient_attention_events`
* **Purpose**: Trigger system and email alerts for critical shifts in patient health markers or pending tasks.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `caregiverId` (text, nullable, references `user.id` with set null)
  * `reason` (text, not null) - Text description of alert trigger
  * `severity` (text, not null, default `"medium"`) - Constrained to `["low"`, `"medium"`, `"high"`, `"critical"]`
  * `status` (text, not null, default `"open"`) - Constrained to `["open"`, `"snoozed"`, `"cleared"]`
  * `metadata` (text/JSON, nullable)
  * `detectedAt` (integer/timestamp, not null)
  * `clearedAt` (integer/timestamp, nullable)
  * `expiresAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `patient_attention_patient_status_idx` on composite `(patientId, status)`
  * `patient_attention_reason_idx`, `patient_attention_severity_idx`

#### `patient_document_upload_links`
* **Purpose**: Secure single-use, cryptographically sealed tokens enabling clinics to upload files directly without registering.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `caregiverId` (text, not null, references `user.id` with cascade delete)
  * `tokenHash` (text, not null) - SHA-256 hash of the upload link secret
  * `tokenCiphertext` (text, not null) - AES-GCM encrypted link metadata
  * `tokenHint` (text, not null) - Visual identifier for support triaging
  * `status` (text, not null, default `"active"`) - Constrained to `["active"`, `"revoked"]`
  * `agreementVersion` (text, nullable)
  * `agreementAcceptedAt` (integer/timestamp, nullable)
  * `agreementAcceptedIp` (text, nullable)
  * `agreementAcceptedUserAgent` (text, nullable)
  * `lastUsedAt` (integer/timestamp, nullable)
  * `revokedAt` (integer/timestamp, nullable)
  * `revokedBy` (text, nullable, references `user.id` with set null)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `patient_document_upload_links_token_hash_unique` (Unique index on `tokenHash`)
  * `patient_document_upload_links_active_patient_unique` (Unique index on `patientId` filtered by `status = 'active'`)
  * `patient_document_upload_links_patient_idx`, `patient_document_upload_links_caregiver_idx`

---

### 2.3 Clinical Document Ingestion & Recovery Pipelines

Tracks unstructured patient reports uploaded to the platform, capturing background OCR progress and persistent metadata.

```mermaid
erDiagram
    user ||--o{ documents : owns
    documents ||--o{ document_processing_jobs : initiates
    document_processing_jobs ||--|| document_insights : produces
    document_insights ||--o{ analysis_lineage : feeds
    documents ||--o{ document_recovery_batches : associated
    document_recovery_batches ||--o{ document_recovery_pages : splits
    documents ||--o{ document_entities : extracts
    documents ||--o{ document_annotations : annotated
    documents ||--o{ document_upload_attempts : idempotency
```

#### `documents`
* **Purpose**: High-level metadata of clinical files uploaded to Cloudflare R2 storage.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `title` (text, nullable)
  * `documentType` (text, nullable) - E.g. `"pathology"`, `"genomics"`, `"clinical_note"`
  * `sourceType` (text, not null, default `"upload"`)
  * `storageKey` (text, not null) - Path inside R2 bucket
  * `checksum` (text, not null) - SHA-256 fingerprint of file bytes to prevent duplicate ingestion
  * `contentType` (text, not null) - Standard MIME type (e.g. `application/pdf`)
  * `sizeBytes` (integer, not null)
  * `language` (text, not null, default `"en"`)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"processing"`, `"manual_review"`, `"ready"`, `"failed"`, `"archived"]`
  * `statusVersion` (integer, not null, default `0`) - Incremented by guarded status updates to make status side effects observable and race-resistant
  * `priority` (text, not null, default `"standard"`) - Constrained to `["standard"`, `"high"]`
  * `version` (integer, not null, default `1`)
  * `uploadedBy` (text, nullable, references `user.id` with set null)
  * `uploadedAt` (integer/timestamp, not null)
  * `archivedAt` (integer/timestamp, nullable)
  * `documentDate` (text, nullable) - Extracted clinic visit date
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `documents_storage_unique` (Unique index on `storageKey`)
  * `documents_patient_checksum_unique` (Unique index on `patientId` + `checksum`)
  * `documents_patient_idx`, `documents_status_idx`
  * `documents_patient_id_composite` on `(patientId, id)`
  * `documents_patient_status_composite` on `(patientId, status)`
  * `documents_patient_uploaded_composite` on `(patientId, uploadedAt)`
* **Status Invariant**:
  * Document status changes are routed through legal transition helpers and conditional D1 updates. Older jobs cannot blindly set a document to `ready`, `failed`, or `manual_review` after a newer job has become authoritative.

#### `document_processing_jobs`
* **Purpose**: Tracks step-by-step progress of the serverless document parser queue.
* **Fields**:
  * `id` (text, primary key)
  * `documentId` (text, not null, references `documents.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `jobType` (text, not null)
  * `status` (text, not null, default `"queued"`) - Constrained to `["queued"`, `"processing"`, `"completed"`, `"failed"`, `"canceled"`, `"needs_manual_review"]`
  * `currentStage` (text, default `"queued"`) - Execution stage (`"queued"`, `"content_ingestion"`, `"gemini_extraction"`, `"structured_extraction"`, `"entity_persistence"`, `"structured_skipped"`, `"superseded"`, `"completed"`)
  * `priority` (text, not null, default `"standard"`) - Constrained to `["low"`, `"standard"`, `"high"]`
  * `attempts` (integer, not null, default `0`)
  * `maxAttempts` (integer, not null, default `5`)
  * `lastError` (text, nullable)
  * `traceId` (text, nullable) - OpenTelemetry context propagation ID
  * `queueEnqueuedAt` (integer/timestamp, nullable) - Set after a queue send succeeds or after the scheduled sweep re-enqueues the job
  * `queueEnqueueError` (text, nullable) - Last queue enqueue or sweep claim error
  * `payload` (text/JSON, nullable)
  * `result` (text/JSON, nullable)
  * `queuedAt` (integer/timestamp, not null)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `document_processing_jobs_document_idx` on `documentId`
  * `document_processing_jobs_status_idx` on `status`
  * `document_processing_jobs_type_idx` on `jobType`

#### `document_upload_attempts`
* **Purpose**: Patient-scoped upload idempotency ledger. It records the durable upload attempt state so a client retry or a crash between D1 writes, R2 storage, payment reservation, and queue enqueue can be recovered without duplicate charging.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `billingUserId` (text, nullable, references `user.id` with set null)
  * `actorId` (text, not null, references `user.id` with cascade delete)
  * `idempotencyKey` (text, not null)
  * `documentId` (text, nullable, references `documents.id` with set null)
  * `jobId` (text, nullable, references `document_processing_jobs.id` with set null)
  * `checksum` (text, nullable)
  * `storageKey` (text, nullable)
  * `paymentRecordId` (text, nullable, references `job_payment_records.id` with set null)
  * `status` (text, not null, default `"initializing"`) - Constrained to `["initializing"`, `"binary_stored"`, `"queued"`, `"recovered"`, `"failed"]`
  * `lastError` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `document_upload_attempts_patient_key_unique` (Unique index on `patientId`, `idempotencyKey`)
  * `document_upload_attempts_status_idx` on `status`
  * `document_upload_attempts_job_idx` on `jobId`

#### `document_insights`
* **Purpose**: High-value clinical data extracted from reports, linking unstructured text artifacts to structured AI summaries.
* **Fields**:
  * `jobId` (text, primary key, references `document_processing_jobs.id` with cascade delete)
  * `documentId` (text, not null, references `documents.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `summary` (text, nullable)
  * `clinicalImplications` (text, nullable)
  * `highlights` (text, nullable)
  * `extractedText` (text, nullable) - Legacy raw extracted text fallback for rows not yet migrated to R2 artifacts
  * `markdown` (text, nullable) - Legacy markdown fallback for rows not yet migrated to R2 artifacts
  * `extractedTextStorageKey` (text, nullable) - R2 key for raw extracted text artifact
  * `markdownStorageKey` (text, nullable) - R2 key for cleaned markdown artifact
  * `artifactMetadata` (text/JSON, nullable) - Versioned metadata for artifact source, byte counts, and write path
  * `extractionMethod` (text, nullable) - `"gemini_ocr"`, `"tesseract"`, `"pdf_text"`
  * `extractionMetadata` (text/JSON, nullable)
  * `insightMetadata` (text/JSON, nullable)
  * `tokenCount` (integer, nullable)
  * `reviewedAt` (integer/timestamp, nullable)
  * `reviewedBy` (text, nullable, references `user.id` with set null)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `document_insights_patient_idx` on `patientId`
  * `document_insights_document_idx` on `documentId`
  * `document_insights_document_updated_idx` on `(documentId, updatedAt)`
* **Read Path**:
  * Default document list/detail loaders do not select full `extractedText` or `markdown`. The full-text endpoint resolves `markdownStorageKey` and `extractedTextStorageKey` through R2 first and falls back to legacy D1 text columns for rows that have not been backfilled.
* **Write Invariant**:
  * R2 artifact writes and D1 pointer updates are not atomic. Producers write artifact references and preserve legacy fallback behavior; artifact cleanup after replacement is best-effort.

#### `analysis_lineage`
* **Purpose**: Records the exact document insight revisions that fed completed analysis runs. This gives downstream workers a principled invalidation and audit surface without re-querying every historical insight row.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `analysisType` (text, not null) - Constrained to `["guideline_analysis"`, `"second_opinion"`, `"trial_matching_job"`, `"clinical_trial_match"`, `"deep_search_report"`, `"molecular_tumor_board"]`
  * `analysisRunId` (text, not null)
  * `contextHash` (text, not null)
  * `documentId` (text, not null, references `documents.id` with cascade delete)
  * `documentInsightId` (text, not null, references `document_insights.job_id` with cascade delete)
  * `sourceJobId` (text, nullable, references `document_processing_jobs.id` with set null)
  * `createdAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `analysis_lineage_unique` on `(analysisType, analysisRunId, documentInsightId)`
  * `analysis_lineage_patient_context_idx` on `(patientId, contextHash)`
  * `analysis_lineage_document_idx` on `documentId`
  * `analysis_lineage_insight_idx` on `documentInsightId`
* **Reuse Boundary**:
  * Lineage records provenance, not clinical validity. Reuse helpers must stay scoped by patient, context hash, language, and audience where applicable. Deep Search records lineage best-effort after final report persistence and repeats the idempotent lineage write on completed queue redelivery, so at-least-once delivery can backfill provenance without rerunning Gemini. Molecular Tumor Board records lineage best-effort against the prompt-selected pathology and genomics insight rows after report/payment/PDF side effects are complete, using the report `inputHash` as the lineage `contextHash` for provenance grouping only; it is not a patient snapshot hash for cross-worker reuse.
* **Invalidation Surface**:
  * `app/lib/services/analysis-lineage.server.ts` exposes D1-safe impact queries by document id and by exact `documentInsightId`, chunking large `IN` filters to stay below D1 parameter limits.
  * Manual markdown review updates snapshot the exact-insight impact set before mutation side effects, group duplicate lineage rows by `(patientId, contextHash, analysisType, analysisRunId)`, and return `impactedAnalyses` plus `impactedAnalysisCount` from the PATCH response. This gives callers a precise selective-refresh payload while leaving unrelated analyses reusable.

#### `document_recovery_batches`
* **Purpose**: Manages multi-page document recovery and alignment workflows when source files have missing or out-of-order pages.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `recoveredDocumentId` (text, not null, references `documents.id` with cascade delete)
  * `uploadedBy` (text, nullable, references `user.id` with set null)
  * `sourceType` (text, not null, default `"upload"`)
  * `status` (text, not null, default `"queued"`) - Constrained to `["queued"`, `"processing"`, `"completed"`, `"failed"`, `"needs_manual_review"]`
  * `pageCount` (integer, not null)
  * `language` (text, not null, default `"en"`)
  * `priority` (text, not null, default `"standard"`)
  * `paymentRecordId` (text, nullable)
  * `lastError` (text, nullable)
  * `recoveryMetadata` (text/JSON, nullable)
  * `queuedAt` (integer/timestamp, not null)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `document_recovery_batches_document_unique` (Unique index on `recoveredDocumentId`)
  * `document_recovery_batches_patient_idx` on `patientId`
  * `document_recovery_batches_status_idx` on `status`

#### `document_recovery_pages`
* **Purpose**: Holds file fragments representing raw page images processed during document reconstitution.
* **Fields**:
  * `id` (text, primary key)
  * `batchId` (text, not null, references `document_recovery_batches.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `pageNumber` (integer, not null)
  * `storageKey` (text, not null)
  * `checksum` (text, not null)
  * `contentType` (text, not null)
  * `sizeBytes` (integer, not null)
  * `originalFileName` (text, not null)
  * `qualityMetadata` (text/JSON, nullable) - Captures page blur, contrast metrics
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `document_recovery_pages_batch_page_unique` (Unique index on `batchId`, `pageNumber`)
  * `document_recovery_pages_storage_unique` (Unique index on `storageKey`)
  * `document_recovery_pages_batch_idx` on `batchId`

#### `document_entities`
* **Purpose**: Extracted clinical entities (e.g. biomarkers, drugs, mutations) with confidence scores, mapped to ontology trees.
* **Fields**:
  * `id` (text, primary key)
  * `documentId` (text, not null, references `documents.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `jobId` (text, not null, references `document_processing_jobs.id` with cascade delete)
  * `entityType` (text, not null) - E.g. `"gene"`, `"alteration"`, `"therapy"`, `"biomarker"`
  * `value` (text, not null) - Canonical name (e.g. `EGFR`)
  * `confidence` (real/float, nullable) - Probability confidence value between `0.0` and `1.0`
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `document_entities_job_idx` on `jobId`
  * `document_entities_patient_idx` on `patientId`
  * `document_entities_type_idx` on `entityType`

#### `document_audit_entries`
* **Purpose**: Logging records for actions taken on documents (viewed, downloaded, reprocessed, deleted).
* **Fields**:
  * `id` (text, primary key)
  * `documentId` (text, not null, references `documents.id` with cascade delete)
  * `action` (text, not null)
  * `actorId` (text, nullable, references `user.id` with set null)
  * `notes` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `document_audit_document_idx` on `documentId`

#### `document_attachments`
* **Purpose**: Ancillary clinical attachments linked to a primary clinical report.
* **Fields**:
  * `id` (text, primary key)
  * `documentId` (text, not null, references `documents.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `uploadedBy` (text, not null, references `user.id` with set null)
  * `fileName` (text, not null)
  * `fileSize` (integer, not null)
  * `mimeType` (text, not null)
  * `storageKey` (text, not null)
  * `description` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `document_attachments_document_idx` on `documentId`
  * `document_attachments_storage_idx` on `storageKey`

#### `document_annotations`
* **Purpose**: Careteam or clinical annotations overlaid onto specific segments of extracted report text.
* **Fields**:
  * `id` (text, primary key)
  * `documentId` (text, not null, references `documents.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `authorId` (text, nullable, references `user.id` with set null)
  * `excerpt` (text, nullable) - Text selection being annotated
  * `body` (text, not null) - Markdown feedback body
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `document_annotations_document_idx` on `documentId`
  * `document_annotations_patient_idx` on `patientId`

---

### 2.4 Interactive Messaging Subsystem

Enables highly secure communication tunnels linking patients, caregivers, and medical professionals.

#### `message_threads`
* **Purpose**: Dedicated thread connecting a patient and their caregiver.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `caregiverId` (text, not null, references `user.id` with cascade delete)
  * `relationshipId` (text, not null, references `patientCaregivers.id` with cascade delete)
  * `lastMessageAt` (integer/timestamp, nullable)
  * `lastMessagePreview` (text, nullable)
  * `unreadCountPatient` (integer, not null, default `0`)
  * `unreadCountCaregiver` (integer, not null, default `0`)
  * `archivedByPatient` (integer/boolean, not null, default `false`)
  * `archivedByCaregiver` (integer/boolean, not null, default `false`)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `message_threads_relationship_unique` (Unique index on `relationshipId`)
  * `message_threads_patient_idx`, `message_threads_caregiver_idx`

#### `messages`
* **Purpose**: Individual messages containing conversation content.
* **Fields**:
  * `id` (text, primary key)
  * `threadId` (text, not null, references `message_threads.id` with cascade delete)
  * `senderId` (text, not null, references `user.id` with cascade delete)
  * `senderRole` (text, not null) - Constrained to `["patient"`, `"caregiver"]`
  * `content` (text, not null) - Stored as encrypted ciphertext
  * `contentType` (text, not null, default `"text/markdown"`)
  * `readByPatient` (integer/boolean, not null, default `false`)
  * `readByCaregiver` (integer/boolean, not null, default `false`)
  * `readByPatientAt` (integer/timestamp, nullable)
  * `readByCaregiverAt` (integer/timestamp, nullable)
  * `editedAt` (integer/timestamp, nullable)
  * `deletedAt` (integer/timestamp, nullable)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `messages_thread_idx` on `threadId`
  * `messages_created_idx` on `createdAt`
  * `messages_thread_created_composite` on composite `(threadId, createdAt)`

#### `message_attachments`
* **Purpose**: Files (PDFs, images) securely shared inline during chat.
* **Fields**:
  * `id` (text, primary key)
  * `messageId` (text, not null, references `messages.id` with cascade delete)
  * `fileName` (text, not null)
  * `fileSize` (integer, not null)
  * `mimeType` (text, not null)
  * `storageKey` (text, not null)
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `message_attachments_message_idx` on `messageId`
  * `message_attachments_storage_idx` on `storageKey`

---

### 2.5 AI Companion, Contextual Snapshotting, & LLM Cache

Governs live AI assistant conversations, records daily API token utilization, limits model costs, and caches redundant LLM responses.

#### `assistant_sessions`
* **Purpose**: Active multi-turn chat sessions with the patient's personalized clinical companion.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `sessionType` (text, not null, default `"patient"`) - Constrained to `["patient"`, `"careteam"`, `"admin"]`
  * `status` (text, not null, default `"active"`) - Constrained to `["active"`, `"archived"]`
  * `contextVersion` (integer, not null, default `1`)
  * `startedAt` (integer/timestamp, not null)
  * `lastActiveAt` (integer/timestamp, not null)
  * `archivedAt` (integer/timestamp, nullable)
* **Indexes**:
  * `assistant_sessions_patient_idx` on `patientId`
  * `assistant_sessions_status_idx` on `status`

#### `assistant_messages`
* **Purpose**: Historical messages within an assistant conversation session.
* **Fields**:
  * `id` (text, primary key)
  * `sessionId` (text, not null, references `assistantSessions.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `role` (text, not null) - Constrained to `["user"`, `"assistant"`, `"system"]`
  * `content` (text, not null)
  * `tokenCount` (integer, nullable) - Exact token size evaluated after call
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `assistant_messages_session_idx` on `sessionId`
  * `assistant_messages_role_idx` on `role`

#### `assistant_usage_daily`
* **Purpose**: High-frequency tracking of daily user LLM consumption to enforce system budget controls.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `usageDate` (text, not null) - Standard format `YYYY-MM-DD`
  * `prompts` (integer, not null, default `0`)
  * `responses` (integer, not null, default `0`)
  * `tokensPrompt` (integer, not null, default `0`)
  * `tokensCompletion` (integer, not null, default `0`)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `assistant_usage_daily_unique` (Unique index on `patientId` + `usageDate`)
  * `assistant_usage_daily_date_idx` on `usageDate`

#### `assistant_rate_limits`
* **Purpose**: Enforces model-level window rate limits (e.g. 50 calls/hour).
* **Fields**:
  * `id` (text, primary key)
  * `bucketKey` (text, not null)
  * `windowStart` (integer/timestamp, not null)
  * `windowEnd` (integer/timestamp, not null)
  * `allowance` (integer, not null)
  * `used` (integer, not null, default `0`)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `assistant_rate_limits_unique` (Unique index on `bucketKey` + `windowStart` + `windowEnd`)

#### `external_api_rate_limits`
* **Purpose**: Enforce backoff limits on external APIs (ClinicalTrials.gov, Stripe) to prevent edge gateway exhaustion.
* **Fields**:
  * `name` (text, primary key) - Target API name
  * `next_available_at` (integer/timestamp, not null) - Target time to resume requests
  * `created_at` (integer/timestamp, not null)
  * `updated_at` (integer/timestamp, not null)

#### `patient_context_snapshots`
* **Purpose**: Caches structured, de-duplicated aggregations of patient timelines, symptoms, and biomarkers. Serves as the authoritative context injection payload for downstream LLM prompts.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `snapshotLevel` (text, not null) - Target granularity depth
  * `schemaVersion` (integer, not null, default `1`) - Version marker for the snapshot metadata contract
  * `inputHash` (text, not null) - SHA-256 fingerprint representing active database inputs
  * `documentIds` (text, nullable) - Comma-delimited list of source reports
  * `documentCount` (integer, not null)
  * `summary` (text, not null) - The consolidated clinical summary string
  * `metadata` (text/JSON, nullable)
  * `tokenCount` (integer, nullable)
  * `generatedAt` (integer/timestamp, not null)
  * `lastAccessedAt` (integer/timestamp, not null)
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `patient_context_snapshot_unique` (Unique index on `patientId` + `snapshotLevel` + `inputHash`)
  * `patient_context_snapshot_accessed_idx` on `lastAccessedAt`

#### `llm_cache_entries`
* **Purpose**: High-performance, namespace-isolated cache to skip expensive, duplicate LLM processing.
* **Fields**:
  * `cacheKey` (text, primary key) - Formed by SHA-256 hashing the normalized request prompt
  * `namespace` (text, not null) - Target features category (e.g. `"nccn-compliance"`, `"mtb-extraction"`)
  * `payload` (text, not null) - Cached JSON response payload
  * `version` (integer, not null, default `1`)
  * `expiresAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `llm_cache_namespace_idx` on `namespace`
  * `llm_cache_expires_idx` on `expiresAt`

#### `llm_jobs`
* **Purpose**: Standardized worker job coordination queue table matching asynchronous queue requests.
* **Fields**:
  * `id` (text, primary key)
  * `worker` (text, not null) - Target wrangler worker name (e.g. `"molecular-tumor-board"`)
  * `jobType` (text, not null)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `requestedBy` (text, nullable, references `user.id` with set null)
  * `status` (text, not null, default `"queued"`) - Constrained to `["queued"`, `"processing"`, `"completed"`, `"failed"`, `"canceled"]`
  * `phase` (text, not null, default `"default"`)
  * `priority` (text, not null, default `"interactive"`) - Constrained to `["background"`, `"interactive"]`
  * `attempt` (integer, not null, default `0`)
  * `maxAttempts` (integer, not null, default `5`)
  * `sweepAttempts` (integer, not null, default `0`)
  * `traceId` (text, nullable)
  * `idempotencyKey` (text, nullable)
  * `payload` (text/JSON, nullable)
  * `resultRef` (text, nullable) - Reference to generated artifacts (R2 key)
  * `pdfKey` (text, nullable) - Storage key for generated report PDFs
  * `lastError` (text, nullable)
  * `availableAt` (integer/timestamp, not null) - Delayed processing target time
  * `queuedAt` (integer/timestamp, not null)
  * `claimedAt` (integer/timestamp, nullable)
  * `leaseExpiresAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)
  * `legacyTable` (text, nullable)
  * `legacyJobId` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `llm_jobs_worker_status_available_idx` on composite `(worker, status, availableAt)`
  * `llm_jobs_patient_created_idx` on composite `(patientId, createdAt)`
  * `llm_jobs_idempotency_key_unique` (Unique index on `idempotencyKey` where `idempotencyKey` is not null)

#### `ai_tasks`
* **Purpose**: General asynchronous utility tasks executed via Cloudflare Queues.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `taskType` (text, not null)
  * `status` (text, not null, default `"queued"`) - Constrained to `["queued"`, `"processing"`, `"completed"`, `"failed"]`
  * `priority` (text, not null, default `"interactive"`)
  * `attempts` (integer, not null, default `0`)
  * `lastError` (text, nullable)
  * `idempotencyKey` (text, nullable)
  * `payload` (text/JSON, nullable)
  * `traceId` (text, nullable)
  * `queuedAt` (integer/timestamp, not null)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `ai_tasks_idempotency_unique` (Unique index on `idempotencyKey`)
  * `ai_tasks_patient_idx`, `ai_tasks_status_idx`

#### `ai_task_outputs`
* **Purpose**: Completed results of utility AI tasks.
* **Fields**:
  * `taskId` (text, primary key, references `aiTasks.id` with cascade delete)
  * `artifactType` (text, not null)
  * `artifactKey` (text, nullable)
  * `result` (text, not null)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `ai_task_outputs_artifact_idx` on `artifactType`

---

### 2.6 Guidelines, Clinical Trials, & Molecular Tumor Board (MTB)

This domain houses clinical evidence engines, holding matching status records, rule evaluations, and final reports.

#### `clinical_trial_matches`
* **Purpose**: Successfully matched trials for a patient with scores, rationale, and specific criteria highlights.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `nctId` (text, not null) - ClinicalTrials.gov Registry ID
  * `trialTitle` (text, not null)
  * `phase` (text, nullable)
  * `trialStatus` (text, nullable)
  * `sponsor` (text, nullable)
  * `location` (text, nullable)
  * `decision` (text, not null) - E.g. `"Likely Eligible"`, `"Potential Fit"`, `"More Info Needed"`
  * `rankingScore` (integer, not null) - Raw score calculated via 3-phase matching heuristics
  * `rationale` (text, nullable) - AI-generated clinical eligibility rationale
  * `matchedCriteria` (text/JSON, nullable)
  * `missingInformation` (text/JSON, nullable)
  * `contextHash` (text, nullable) - Input snapshot hash active when matching ran
  * `matchedAt` (integer/timestamp, not null)
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `clinical_trial_matches_patient_idx` on `patientId`
  * `clinical_trial_matches_decision_idx` on `decision`
  * `clinical_trial_matches_ranking_idx` on `rankingScore`
  * `clinical_trial_matches_patient_nct_unique` (Unique index on `patientId` + `nctId`)

#### `trial_matching_jobs`
* **Purpose**: Active matching orchestrator jobs running in the background.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `requestedBy` (text, not null, references `user.id` with cascade delete)
  * `snapshotId` (text, nullable, references `patientContextSnapshots.id` with set null)
  * `contextHash` (text, not null)
  * `assessmentLimit` (integer, not null, default `100`)
  * `matchCount` (integer, not null, default `0`)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"queued"`, `"processing"`, `"completed"`, `"failed"]`
  * `traceId` (text, nullable)
  * `queuedAt` (integer/timestamp, nullable)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)
  * `lastError` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `trial_matching_jobs_patient_idx` on `patientId`
  * `trial_matching_jobs_status_idx` on `status`
  * `trial_matching_jobs_active_patient_unique` (Unique index on `patientId` where `status` is in pending, queued, or processing states to block concurrent execution)

#### `trial_search_pdfs`
* **Purpose**: Persisted R2 storage paths for trial matching PDF reports generated for medical professional downloads.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `contextHash` (text, not null)
  * `pdfKey` (text, not null)
  * `matchCount` (integer, not null)
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `trial_search_pdfs_patient_idx` on `patientId`
  * `trial_search_pdfs_patient_context_unique` (Unique index on `patientId` + `contextHash`)

#### `guideline_analysis_runs`
* **Purpose**: Specific guideline checks comparing a patient's records against standards (e.g. NCCN) to generate compliance insights.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `guidelineId` (text, not null)
  * `audience` (text, not null, default `"patient"`) - Constrained to `["patient"`, `"caregiver"]`
  * `snapshotId` (text, not null, references `patientContextSnapshots.id` with cascade delete)
  * `contextHash` (text, not null)
  * `language` (text, not null, default `"en"`)
  * `summary` (text, nullable)
  * `sections` (text/JSON, nullable)
  * `analysis` (text, not null)
  * `pdfKey` (text, nullable)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"completed"`, `"failed"]`
  * `currentStage` (text, default `"initializing"`) - Constrained to `["initializing"`, `"loading_context"`, `"analyzing_compliance"`, `"completed"]`
  * `model` (text, not null)
  * `latencyMs` (integer, not null, default `0`)
  * `metadata` (text/JSON, nullable)
  * `generatedAt` (integer/timestamp, not null)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `guideline_analysis_unique` (Unique index on `patientId` + `guidelineId` + `contextHash` + `language` + `audience`)
  * `guideline_analysis_patient_idx` on `patientId`

#### `second_opinion_reports`
* **Purpose**: Holistic clinical guidance summaries matching patient profile snapshots to standard guidelines.
* **Fields**:
  * `id` (text, primary key)
  * `analysisRunId` (text, nullable, references `guidelineAnalysisRuns.id` with set null)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `guidelineId` (text, not null)
  * `contextHash` (text, not null)
  * `questionHash` (text, not null, default `"default"`) - Captures specific care team concerns
  * `language` (text, not null, default `"en"`)
  * `questions` (text/JSON, nullable)
  * `report` (text, not null)
  * `pdfKey` (text, nullable)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"completed"`, `"failed"]`
  * `currentStage` (text, default `"initializing"`) - Constrained to `["initializing"`, `"loading_analysis"`, `"generating_opinion"`, `"completed"]`
  * `model` (text, not null)
  * `latencyMs` (integer, not null, default `0`)
  * `metadata` (text/JSON, nullable)
  * `generatedAt` (integer/timestamp, not null)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `second_opinion_unique` (Unique index on `patientId` + `guidelineId` + `contextHash` + `questionHash` + `language`)
  * `second_opinion_patient_idx` on `patientId`

#### `user_guideline_selections`
* **Purpose**: Tracks active guideline tree selections for individual patients.
* **Fields**:
  * `patientId` (text, primary key, references `user.id` with cascade delete)
  * `selectedGuidelineId` (text, nullable)
  * `selectedAt` (integer/timestamp, nullable)
  * `updatedAt` (integer/timestamp, not null)

#### `guideline_jobs`
* **Purpose**: Background queue tasks handling guideline evaluations or second opinion reports.
* **Fields**:
  * `id` (text, primary key)
  * `type` (text, not null) - Constrained to `["recommendation"`, `"analysis"`, `"second-opinion"]`
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `guidelineId` (text, nullable)
  * `audience` (text, not null, default `"patient"`) - Constrained to `["patient"`, `"caregiver"]`
  * `contextHash` (text, nullable)
  * `questionHash` (text, nullable)
  * `language` (text, not null, default `"en"`)
  * `status` (text, not null, default `"queued"`) - Constrained to `["queued"`, `"processing"`, `"completed"`, `"failed"]`
  * `attempts` (integer, not null, default `0`)
  * `maxAttempts` (integer, not null, default `5`)
  * `lastError` (text, nullable)
  * `resultId` (text, nullable)
  * `payload` (text/JSON, nullable)
  * `result` (text/JSON, nullable)
  * `pdfKey` (text, nullable)
  * `queuedAt` (integer/timestamp, not null)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)
  * `nextAttemptAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `guideline_jobs_patient_idx` on `patientId`
  * `guideline_jobs_status_idx` on `status`

#### `molecular_tumor_board_reports`
* **Purpose**: Full synthetic Tumor Board reports reviewing genomic alterations, specimen assays, and treatment options.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `pathologyDocumentId` (text, not null)
  * `genomicsDocumentId` (text, not null)
  * `inputHash` (text, not null) - Combined checksum of genomics and pathology files to skip redundant generation
  * `status` (text, not null, default `"queued"`) - Constrained to `["queued"`, `"processing"`, `"completed"`, `"failed"]`
  * `agent` (text, not null) - LLM worker profile name
  * `language` (text, not null, default `"en"`)
  * `promptVersion` (integer, not null, default `1`)
  * `reportMarkdown` (text, nullable) - Extracted summary output conforming to MTB requirements
  * `pdfKey` (text, nullable)
  * `lastError` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `molecular_tumor_board_reports_patient_idx` on `patientId`
  * `molecular_tumor_board_reports_status_idx` on `status`
  * `molecular_tumor_board_reports_hash_idx` on `inputHash`

---

### 2.7 Patient Experience: Symptoms, Timeline, & Biomarkers

Direct patient logs covering longitudinal symptom self-reports, structured biomarker trends, and medical reminders.

#### `timeline_events`
* **Purpose**: Standard events mapped chronologically to populate the interactive patient timeline.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `documentId` (text, nullable, references `documents.id` with cascade delete)
  * `sourceJobId` (text, nullable, references `documentProcessingJobs.id` with set null)
  * `eventType` (text, not null) - E.g. `"diagnosis"`, `"surgery"`, `"lab"`, `"biomarker_alert"`
  * `eventDate` (text, not null) - Standard format `YYYY-MM-DD`
  * `title` (text, not null)
  * `description` (text, not null, default `""`)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `timeline_events_patient_idx` on `patientId`
  * `timeline_events_date_idx` on `eventDate`

#### `biomarker_results`
* **Purpose**: Extracted quantitative values for blood panels, genomic assays, and clinical readings.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `documentId` (text, nullable, references `documents.id` with cascade delete)
  * `sourceJobId` (text, nullable, references `documentProcessingJobs.id` with set null)
  * `biomarker` (text, not null) - Normalised biomarker name (e.g. `"Platelets"`, `"PD-L1"`)
  * `resultType` (text, not null, default `"numeric"`) - Constrained to `["numeric"`, `"qualitative"]`
  * `value` (real/float, nullable) - Numerical result value
  * `stringValue` (text, nullable) - Qualitative result representation
  * `unit` (text, not null, default `""`)
  * `referenceMin` (real/float, nullable) - Minimum standard value
  * `referenceMax` (real/float, nullable) - Maximum standard value
  * `isFlagged` (integer/boolean, default `false`) - Checked true if value lands outside standard reference ranges
  * `observedAt` (text, not null) - Standard ISO date, derived from document date provenance or explicit extraction
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `biomarker_results_patient_idx` on `patientId`
  * `biomarker_results_name_idx` on `biomarker`
  * `biomarker_results_observed_idx` on `observedAt`

#### `patient_self_reports`
* **Purpose**: Self-reported logs capturing medication, diet, exercise, and symptoms.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `recordedAt` (text, not null) - Stored in standardized format `YYYY-MM-DD`
  * `category` (text, not null) - E.g. `"symptom"`, `"medication"`, `"exercise"`
  * `symptom` (text, nullable)
  * `severity` (text, nullable) - E.g. `"mild"`, `"moderate"`, `"severe"`
  * `notes` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `patient_self_reports_patient_idx` on `patientId`
  * `patient_self_reports_recorded_idx` on `recordedAt`

#### `reminder_schedules`
* **Purpose**: Defines reminder configurations for scheduled checks, medications, or clinical activities.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `scheduleType` (text, not null) - E.g. `"medication_reminder"`, `"timeline_review"`
  * `cadence` (text, not null) - E.g. `"daily"`, `"weekly"`
  * `sendMinutes` (integer, not null) - Offset minutes from midnight to dispatch reminder
  * `timezone` (text, not null, default `"UTC"`)
  * `channels` (text, not null) - Comma-separated list of delivery paths (e.g. `"email,sms"`)
  * `active` (integer/boolean, not null, default `true`)
  * `nextRunAt` (integer/timestamp, nullable)
  * `lastRunAt` (integer/timestamp, nullable)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `reminder_schedule_patient_type_unique` (Unique index on `patientId` + `scheduleType`)
  * `reminder_schedule_next_run_idx` on `nextRunAt`

#### `reminder_deliveries`
* **Purpose**: Tracks individual notification dispatches for audit compliance.
* **Fields**:
  * `id` (text, primary key)
  * `scheduleId` (text, not null, references `reminderSchedules.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `channel` (text, not null)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"queued"`, `"sent"`, `"failed"`, `"canceled"]`
  * `scheduledFor` (integer/timestamp, not null)
  * `sentAt` (integer/timestamp, nullable)
  * `deliveryKey` (text, nullable) - Idempotency tracking key for downstream dispatch APIs
  * `dispatchLeaseExpiresAt` (integer/timestamp, nullable)
  * `queueEnqueuedAt` (integer/timestamp, nullable)
  * `payload` (text/JSON, nullable)
  * `error` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `reminder_deliveries_key_unique` (Unique index on `deliveryKey` where `deliveryKey` is not null)
  * `reminder_deliveries_schedule_idx` on `scheduleId`
  * `reminder_deliveries_status_idx` on `status`

---

### 2.8 Deep Search & Evidence Grounding

Governs multi-round web grounding operations, preserving search iterations, findings, and citation directories.

#### `deep_search_reports`
* **Purpose**: Parent report records holding the user's clinical query and final compiled report.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `patientSnapshotId` (text, nullable, references `patientContextSnapshots.id` with set null)
  * `userQuery` (text, not null)
  * `status` (text, not null, default `"queued"`) - Constrained to `["queued"`, `"processing"`, `"completed"`, `"failed"]`
  * `totalRounds` (integer, not null, default `3`)
  * `currentRound` (integer, not null, default `0`)
  * `biomarkerContext` (text, nullable)
  * `fullReport` (text, nullable) - Combined markdown report text
  * `pdfKey` (text, nullable)
  * `citationCount` (integer, not null, default `0`)
  * `model` (text, not null, default `"gemini-3.7-flash"`)
  * `metadata` (text/JSON, nullable)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `deep_search_reports_patient_idx` on `patientId`

#### `deep_search_rounds`
* **Purpose**: Step-by-step records capturing search queries, raw search payload results, and LLM synthesized intermediate findings.
* **Fields**:
  * `id` (text, primary key)
  * `reportId` (text, not null, references `deepSearchReports.id` with cascade delete)
  * `roundNumber` (integer, not null)
  * `queryUsed` (text, not null)
  * `searchResults` (text/JSON, nullable) - Raw search engine grounding payload
  * `rawResponse` (text, nullable)
  * `findingsSummary` (text, nullable)
  * `sourceCount` (integer, not null, default `0`)
  * `completedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `deep_search_round_unique` (Unique index on `reportId` + `roundNumber`)

#### `deep_search_citations`
* **Purpose**: Standardized bibliography cataloging clinical sources retrieved during the grounding loops.
* **Fields**:
  * `id` (text, primary key)
  * `reportId` (text, not null, references `deepSearchReports.id` with cascade delete)
  * `citationKey` (text, not null) - Anchor marker (e.g. `"[1]"`)
  * `sourceTitle` (text, nullable)
  * `sourceUrl` (text, nullable)
  * `publicationDate` (text, nullable)
  * `authors` (text, nullable)
  * `accessedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `deep_search_citation_unique` (Unique index on `reportId` + `citationKey`)

#### `deep_research_requests`
* **Purpose**: Dedicated background research requests mapping deep dive topics.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `requestedBy` (text, not null, references `user.id` with cascade delete)
  * `documentId` (text, nullable, references `documents.id` with cascade delete)
  * `topic` (text, nullable)
  * `status` (text, not null, default `"queued"`) - Constrained to `["queued"`, `"processing"`, `"completed"`, `"failed"`, `"canceled"]`
  * `currentRound` (integer, not null, default `0`)
  * `totalRounds` (integer, not null, default `3`)
  * `priority` (text, not null, default `"standard"`) - Constrained to `["standard"`, `"urgent"]`
  * `metadata` (text/JSON, nullable)
  * `traceId` (text, nullable)
  * `error` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)

#### `deep_research_sections`
* **Purpose**: Compiled sections generated dynamically for a research request.
* **Fields**:
  * `id` (text, primary key)
  * `requestId` (text, not null, references `deepResearchRequests.id` with cascade delete)
  * `sectionKey` (text, not null)
  * `title` (text, not null)
  * `content` (text, not null)
  * `ordering` (integer, not null, default `0`)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

#### `deep_research_trials`
* **Purpose**: Specific clinical trials surfaced during a research deep-dive run.
* **Fields**:
  * `id` (text, primary key)
  * `requestId` (text, not null, references `deepResearchRequests.id` with cascade delete)
  * `nctId` (text, not null)
  * `title` (text, not null)
  * `phase` (text, nullable)
  * `status` (text, nullable)
  * `sponsor` (text, nullable)
  * `location` (text, nullable)
  * `rationale` (text, nullable)
  * `matchLevel` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

---

### 2.9 Data Marketplace, Cryptographic Consent, & Payout Ledgers

Enables de-identified dataset contribution research campaigns, patient consent tracking with cryptographic hashes, and reward ledger batch payments.

#### `data_campaigns`
* **Purpose**: Clinical research campaigns defined by institutional sponsors seeking de-identified patient cohorts.
* **Fields**:
  * `id` (text, primary key)
  * `title` (text, not null)
  * `description` (text, not null)
  * `campaignType` (text, not null) - Constrained to `["academic"`, `"commercial"]`
  * `organizationName` (text, not null)
  * `requestorType` (text, not null, default `"academic"`) - Constrained to `["academic"`, `"commercial"`, `"government"`, `"nonprofit"`, `"internal"]`
  * `usageType` (text, not null, default `"research"`) - Constrained to `["research"`, `"commercial"`, `"mixed"]`
  * `purpose` (text, nullable)
  * `cohortCriteria` (text/JSON, not null, default `"{}"`) - Target demographic/genomic features filters
  * `rewardType` (text, not null, default `"tango_amazon_gift_card"`)
  * `rewardAmountCents` (integer, not null, default `0`) - Reward amount in currency cents (e.g. 5000 = $50.00)
  * `rewardCurrency` (text, not null, default `"USD"`)
  * `startDate` (text, not null)
  * `endDate` (text, nullable)
  * `status` (text, not null, default `"active"`)
  * `eligibilityCriteria` (text, not null) - Human-readable compliance checklist
  * `dataSnapshotVersion` (text, nullable) - Pinpoints schema model requirements
  * `metadata` (text/JSON, nullable)
  * `createdBy` (text, nullable, references `user.id` with set null)
  * `approvedBy` (text, nullable, references `user.id` with set null)
  * `approvedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

#### `patient_consents`
* **Purpose**: Patient opt-in records for research campaigns, locking de-identification rules.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `campaignId` (text, not null, references `dataCampaigns.id` with cascade delete)
  * `consentGiven` (integer/boolean, not null)
  * `consentDate` (integer/timestamp, not null)
  * `consentFormVersion` (text, nullable)
  * `payloadHash` (text, nullable) - Cryptographic seal hash representing active de-identification configs
  * `ipAddress` (text, nullable)
  * `userAgent` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `revokedAt` (integer/timestamp, nullable)
  * `revokeReason` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `patient_consents_unique` (Unique index on `patientId` + `campaignId` to prevent duplicate consent configurations)

#### `consent_events`
* **Purpose**: Append-oriented history of grant and revocation events. Tamper evidence, retention, completeness, and legal sufficiency require deployment controls beyond this table.
* **Fields**:
  * `id` (text, primary key)
  * `consentId` (text, not null, references `patientConsents.id` with cascade delete)
  * `eventType` (text, not null) - Constrained to `["consent_granted"`, `"consent_revoked"]`
  * `payload` (text/JSON, nullable) - Full cryptographic details active when logged
  * `createdAt` (integer/timestamp, not null)

#### `reward_ledger_entries`
* **Purpose**: Financial ledger records tracking compensation owed to patients for validated data exports.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `campaignId` (text, not null, references `dataCampaigns.id` with cascade delete)
  * `consentId` (text, not null, references `patientConsents.id` with cascade delete)
  * `exportId` (text, nullable, references `data_exports.id`)
  * `entryType` (text, not null) - E.g. `"credit"`, `"debit"`
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"paid"`, `"failed"`, `"processing"`, `"canceled"]`
  * `amountCents` (integer, not null)
  * `currency` (text, not null, default `"USD"`)
  * `reference` (text, nullable) - External payment voucher IDs
  * `notes` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `reward_ledger_patient_idx` on `patientId`
  * `reward_ledger_export_unique` (Unique index on `exportId` to block double-allocation of rewards per export)

#### `payment_batches`
* **Purpose**: Collates multiple payout entries together into single transactional runs for payment processors (e.g. Tango Card).
* **Fields**:
  * `id` (text, primary key)
  * `processor` (text, not null) - Payout provider name (e.g. `"tango"`)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"submitting"`, `"submitted"`, `"reconciled"`, `"failed"`, `"canceled"]`
  * `submittedBy` (text, nullable, references `user.id` with set null)
  * `submittedAt` (integer/timestamp, nullable)
  * `submissionLeaseExpiresAt` (integer/timestamp, nullable) - Lock timeout to prevent double-submitting batch calls at the edge
  * `notes` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `retryAttempts` (integer, not null, default `0`)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

#### `payment_batch_items`
* **Purpose**: Line items detailing payout allocations inside a payment batch.
* **Fields**:
  * `id` (text, primary key)
  * `batchId` (text, not null, references `paymentBatches.id` with cascade delete)
  * `ledgerEntryId` (text, not null, references `rewardLedgerEntries.id` with cascade delete)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"processing"`, `"failed"`, `"completed"]`
  * `amountCents` (integer, not null)
  * `currency` (text, not null, default `"USD"`)
  * `errorCode` (text, nullable)
  * `errorMessage` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

#### `payment_records`
* **Purpose**: Completed payouts associated with specific research rewards.
* **Fields**:
  * `id` (text, primary key)
  * `ledgerEntryId` (text, not null, references `rewardLedgerEntries.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `campaignId` (text, not null, references `dataCampaigns.id` with cascade delete)
  * `consentId` (text, nullable, references `patientConsents.id` with set null)
  * `batchId` (text, nullable, references `paymentBatches.id` with set null)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"processing"`, `"completed"`, `"failed"`, `"canceled"]`
  * `paymentMethod` (text, nullable)
  * `processor` (text, nullable)
  * `amountCents` (integer, not null)
  * `currency` (text, not null, default `"USD"`)
  * `reference` (text, nullable)
  * `notes` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `processedBy` (text, nullable, references `user.id` with set null)
  * `processedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `payment_records_ledger_unique` (Unique index on `ledgerEntryId`)

#### `data_exports`
* **Purpose**: Logs de-identified record packets shipped to campaign sponsors.
* **Fields**:
  * `id` (text, primary key)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `campaignId` (text, not null, references `dataCampaigns.id` with cascade delete)
  * `exportDate` (integer/timestamp, not null)
  * `dataTypes` (text, not null) - Comma-delimited list of exported entities
  * `anonymizedData` (text, nullable) - Standard JSON payload sent
  * `exportFormat` (text, not null, default `"json"`)
  * `storageKey` (text, nullable) - R2 file storage pointer
  * `downloadUrl` (text, nullable) - Presigned secure download URL
  * `urlExpiresAt` (integer/timestamp, nullable)
  * `exportedBy` (text, nullable, references `user.id` with set null)
  * `downloadedAt` (integer/timestamp, nullable)
  * `metadata` (text/JSON, nullable)
  * `validationReportKey` (text, nullable)
  * `recordCount` (integer, not null)
  * `paymentStatus` (text, not null, default `"pending"`)
  * `paymentReference` (text, nullable)
  * `createdAt` (integer/timestamp, not null)

#### `campaign_documents`
* **Purpose**: Information documentation PDFs or legal forms linked to research campaigns.
* **Fields**:
  * `id` (text, primary key)
  * `campaignId` (text, not null, references `dataCampaigns.id` with cascade delete)
  * `documentType` (text, not null)
  * `storageKey` (text, not null)
  * `version` (integer, not null, default `1`)
  * `uploadedBy` (text, nullable, references `user.id` with set null)
  * `uploadedAt` (integer/timestamp, not null)

#### `campaign_cohort_filters`
* **Purpose**: Reusable JSON configurations matching target patient demographics for campaigns.
* **Fields**:
  * `id` (text, primary key)
  * `campaignId` (text, not null, references `dataCampaigns.id` with cascade delete)
  * `jsonFilter` (text, not null)
  * `description` (text, nullable)
  * `createdBy` (text, not null, references `user.id` with cascade delete)
  * `createdAt` (integer/timestamp, not null)

#### `campaign_matches`
* **Purpose**: Evaluated patient profile records successfully passing cohort filters.
* **Fields**:
  * `id` (text, primary key)
  * `campaignId` (text, not null, references `dataCampaigns.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `eligibilityStatus` (text, not null, default `"matched"`)
  * `matchReason` (text, nullable)
  * `matchedAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `campaign_matches_unique` (Unique index on `campaignId` + `patientId`)

#### `campaign_export_jobs`
* **Purpose**: Background tasks handling de-identification operations.
* **Fields**:
  * `id` (text, primary key)
  * `campaignId` (text, not null, references `dataCampaigns.id` with cascade delete)
  * `patientId` (text, nullable, references `user.id` with set null)
  * `status` (text, not null) - Stated status states (`"queued"`, `"processing"`, `"completed"`, `"failed"`, `"canceled"`)
  * `requestedBy` (text, nullable, references `user.id` with set null)
  * `priority` (text, not null, default `"standard"`)
  * `recordCount` (integer, nullable)
  * `estimatedSizeBytes` (integer, nullable)
  * `exportUrl` (text, nullable)
  * `validationReportKey` (text, nullable)
  * `encryptionKeyId` (text, nullable)
  * `errorCode` (text, nullable) - Receives `"CONSENT_REVOKED"` on immediate revocation
  * `errorMessage` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `startedAt` (integer/timestamp, nullable)
  * `completedAt` (integer/timestamp, nullable)

#### `campaign_export_results`
* **Purpose**: De-identification audit assessments.
* **Fields**:
  * `jobId` (text, primary key, references `campaignExportJobs.id` with cascade delete)
  * `piiFindings` (text/JSON, nullable) - Violations surfaced by checks
  * `completenessScore` (real/float, nullable)
  * `anonymizationScore` (real/float, nullable)
  * `validationSummary` (text, nullable)
  * `generatedAt` (integer/timestamp, not null)

---

### 2.10 Shared Support, Tasks, & Notifications

Governs joint Careteam Kanban boards, task changes activity logging, and dead-letter queue routing.

#### `todo`
* **Purpose**: Kanban board tasks managing care team routines.
* **Fields**:
  * `id` (text, primary key)
  * `title` (text, not null)
  * `userId` (text, not null, references `user.id` with cascade delete) - Target patient ID
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `createdBy` (text, not null, references `user.id` with cascade delete)
  * `completed` (integer/boolean, not null, default `false`)
  * `dueDate` (integer/timestamp, nullable)
  * `priority` (text, not null, default `"normal"`) - Constrained to `["low"`, `"normal"`, `"high"`, `"urgent"]`
  * `column` (text, not null, default `"todo"`) - Constrained to `["todo"`, `"in_progress"`, `"done"]`
  * `position` (integer, not null, default `0`) - Reordering weights for UI DnD
  * `assigneeId` (text, nullable, references `user.id` with set null)
  * `category` (text, not null, default `"other"`) - Constrained to `["medication"`, `"appointment"`, `"exercise"`, `"diet"`, `"lab_work"`, `"other"]`
  * `notes` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
  * `deletedAt` (integer/timestamp, nullable)
* **Indexes**:
  * `todo_user_idx` on `userId`
  * `todo_patient_idx` on `patientId`
  * `todo_patient_deleted_composite` on composite `(patientId, deletedAt)`
  * `todo_patient_completed_composite` on composite `(patientId, completed)`

#### `task_attachments`
* **Purpose**: Uploaded files linked to tasks.
* **Fields**:
  * `id` (text, primary key)
  * `taskId` (text, not null, references `todo.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `uploadedBy` (text, not null, references `user.id` with set null)
  * `fileName` (text, not null)
  * `fileSize` (integer, not null)
  * `mimeType` (text, not null)
  * `storageKey` (text, not null)
  * `description` (text, nullable)
  * `createdAt` (integer/timestamp, not null)

#### `task_activity_log`
* **Purpose**: Comprehensive change activity log capturing modifications to tasks.
* **Fields**:
  * `id` (text, primary key)
  * `taskId` (text, not null, references `todo.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `actorId` (text, not null, references `user.id` with set null)
  * `action` (text, not null) - Action trigger type (e.g. `"column_changed"`)
  * `fieldChanged` (text, nullable)
  * `oldValue` (text, nullable)
  * `newValue` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)

#### `support_audit_entries`
* **Purpose**: Records supported support-agent reads or actions. This table alone does not establish complete, immutable, or regulation-compliant audit coverage.
* **Fields**:
  * `id` (text, primary key)
  * `actorId` (text, not null, references `user.id` with cascade delete)
  * `patientId` (text, not null, references `user.id` with cascade delete)
  * `resourceType` (text, not null) - Target resource category accessed (e.g. `"documents"`)
  * `resourceId` (text, nullable)
  * `action` (text, not null)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
* **Indexes**:
  * `support_audit_patient_idx` on `patientId`
  * `support_audit_resource_idx` on composite `(resourceType, resourceId)`

#### `integration_dead_letters`
* **Purpose**: Stores messages dropped by queues (Dead-Letter Queue - DLQ) for human triaging.
* **Fields**:
  * `id` (text, primary key)
  * `queueName` (text, not null)
  * `payload` (text, not null)
  * `lastError` (text, nullable)
  * `attempts` (integer, not null, default `0`)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"resolved"]`
  * `acknowledgedBy` (text, nullable, references `user.id` with set null)
  * `acknowledgedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

#### `email_notifications`
* **Purpose**: Outbox queue handling automated transactional email dispatches.
* **Fields**:
  * `id` (text, primary key)
  * `to` (text, not null)
  * `subject` (text, not null)
  * `template` (text, not null) - Target layout key
  * `data` (text/JSON, nullable) - Template parameters
  * `priority` (text, not null, default `"normal"`) - Constrained to `["low"`, `"normal"`, `"high"]`
  * `scheduledAt` (integer/timestamp, nullable)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"processing"`, `"sent"`, `"failed"`, `"cancelled"]`
  * `retryCount` (integer, not null, default `0`)
  * `idempotencyKey` (text, nullable)
  * `leaseExpiresAt` (integer/timestamp, nullable)
  * `lastError` (text, nullable)
  * `providerMessageId` (text, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, nullable)
  * `sentAt` (integer/timestamp, nullable)
* **Indexes**:
  * `email_notifications_idempotency_unique` (Unique index on `idempotencyKey` where `idempotencyKey` is not null)
  * `email_notifications_status_idx` on `status`

#### `notification_preferences`
* **Purpose**: User-specific configuration control over notification delivery pathways.
* **Fields**:
  * `userId` (text, primary key, references `user.id` with cascade delete)
  * `email` (text, not null)
  * `enabled` (integer/boolean, not null, default `true`)
  * `categories` (text/JSON, not null, default `"{}"`) - Granular controls per message type
  * `frequency` (text, not null, default `"daily"`) - Constrained to `["immediate"`, `"daily"`, `"weekly"`, `"never"]`
  * `digestTime` (text, not null, default `"09:00"`)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

---

### 2.11 Stripe Billing & Computational Credit Ledger

Coordinates the computational billing platform, pay-as-you-go packages, and Stripe payment webhooks.

#### `stripe_customers`
* **Purpose**: Maps user profiles to Stripe Customer IDs.
* **Fields**:
  * `id` (text, primary key)
  * `userId` (text, not null, unique, references `user.id` with cascade delete)
  * `stripeCustomerId` (text, not null, unique)
  * `email` (text, not null)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `stripe_customers_user_idx` on `userId`
  * `stripe_customers_stripe_idx` on `stripeCustomerId`

#### `credit_balances`
* **Purpose**: Primary computational credit balance wallets.
* **Fields**:
  * `userId` (text, primary key, references `user.id` with cascade delete)
  * `balance` (integer, not null, default `0`) - Instantly available credits
  * `reservedBalance` (integer, not null, default `0`) - Held credits locked by processing jobs
  * `lifetimePurchased` (integer, not null, default `0`)
  * `lifetimeUsed` (integer, not null, default `0`)
  * `freeTrialUsed` (integer, not null, default `0`) - Total trial credits used out of default 3 credits
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

#### `credit_transactions`
* **Purpose**: Idempotent append-oriented transaction log for credit ledger modifications. It is protected by application/database invariants but is not cryptographically immutable.
* **Write mode**: Legacy rows default to `mutation_mode = legacy`. New wallet mutations opt into `trigger_v1`; a single ledger insert validates lineage and balances and applies the wallet mutation through SQLite triggers. Usage, release, and refund rows identify their reservation with `source_transaction_id`.
* **Fields**:
  * `id` (text, primary key)
  * `userId` (text, not null, references `user.id` with cascade delete)
  * `type` (text, not null) - Constrained to `CREDIT_TRANSACTION_TYPES` (`"purchase"`, `"free_trial"`, `"usage"`, `"refund"`, `"adjustment"`, `"reservation"`, `"release"`)
  * `amount` (integer, not null) - Positives represent wallet top-ups, negatives represent usage holds
  * `balanceAfter` (integer, not null) - Wallet balance *after* the change was applied
  * `serviceType` (text, nullable) - Constrained to `SERVICE_TYPE_VALUES` (e.g. `"second_opinion"`)
  * `jobId` (text, nullable)
  * `stripeSessionId` (text, nullable)
  * `stripePaymentIntentId` (text, nullable)
  * `description` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
* **Indexes & Constraints**:
  * `credit_transactions_user_idx` on `userId`
  * `credit_transactions_stripe_session_unique` (Unique index on `stripeSessionId` where `stripeSessionId` is not null to block double-allocation of purchased credits)

#### `stripe_checkout_sessions`
* **Purpose**: Tracks Stripe checkout session payment progress.
* **Fields**:
  * `id` (text, primary key) - Stripe ID (`cs_xxx`)
  * `userId` (text, not null, references `user.id` with cascade delete)
  * `stripeCustomerId` (text, nullable)
  * `status` (text, not null, default `"pending"`) - Constrained to `["pending"`, `"completed"`, `"expired"`, `"failed"]`
  * `creditsPurchased` (integer, not null)
  * `amountCents` (integer, not null)
  * `currency` (text, not null, default `"usd"`)
  * `paymentIntentId` (text, nullable)
  * `metadata` (text/JSON, nullable)
  * `expiresAt` (integer/timestamp, not null)
  * `completedAt` (integer/timestamp, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)

#### `job_payment_records`
* **Purpose**: Relational link coordinating processing jobs with their credit reservation balances.
* **Fields**:
  * `id` (text, primary key)
  * `userId` (text, not null, references `user.id` with cascade delete)
  * `serviceType` (text, not null) - Target service category
  * `jobId` (text, not null) - Reference ID from matching job table (e.g. `trial_matching_jobs.id`)
  * `paymentStatus` (text, not null) - Constrained to `["free_admin"`, `"free_trial"`, `"reserved"`, `"charged"`, `"refunded"]`
  * `reservationTransactionId` (text, nullable, references `creditTransactions.id`)
  * `creditsCharged` (integer, not null, default `0`)
  * `metadata` (text/JSON, nullable)
  * `createdAt` (integer/timestamp, not null)
  * `updatedAt` (integer/timestamp, not null)
* **Indexes**:
  * `job_payment_records_job_idx` on `jobId`
  * `job_payment_records_unique` (Unique index on composite `(serviceType, jobId)`)

---

## 3. Specialized Workers Map

To maintain edge execution boundaries and satisfy compute timeout profiles, Polaris isolates functionality across dedicated Wrangler deployment targets. The current repository has 23 `wrangler*.jsonc` configs during the analytics consolidation cutover window: the merged analytics dispatcher is canonical, and the five legacy analytics monitor configs remain only for overlap deployment and rollback until the cutover is complete.

| Worker Name / Target | Config File | Entrypoint Path | Purpose & Bound Services |
| :--- | :--- | :--- | :--- |
| **React Router Edge Application** | `wrangler.jsonc` | `app/entry.server.tsx` | Entrypoint routing authenticated client requests, SSE threads, API updates, and R2 uploads. |
| **Gemini Secure Proxy** | `wrangler.gemini-proxy.jsonc` | `workers/gemini-proxy/index.ts` | Secures upstream `generativelanguage.googleapis.com` API keys, handles token timing audits, and controls query timeouts (exactly 110 seconds). |
| **Trial Matcher** | `wrangler.trials.jsonc` | `workers/trial-matcher/index.ts` | Consumes matching queues. Executes 3-phase patient parsing against ClinicalTrials.gov with geographic heuristics. |
| **NCCN Guideline Analyzer** | `wrangler.guideline.jsonc` | `workers/guideline/index.ts` | Evaluates clinical files against NCCN structures, mapping abbreviations and calculating confidence metrics. Records lineage for completed analysis runs. |
| **Molecular Tumor Board** | `wrangler.molecular-tumor-board.jsonc` | `workers/molecular-tumor-board/index.ts` | Evaluates genomics OCR profiles using latest document insight artifacts and a two-pass `MTB_QUALITY_PROFILE_V5` feedback loop with translation capability. Records lineage for the selected pathology/genomics insight revisions. |
| **Deep Search** | `wrangler.deep-search.jsonc` | `workers/deep-search/index.ts` | Iterative Google-search-grounded research engine. Reuses fresh guideline context to skip redundant broad scans, records lineage, and builds bibliographies. |
| **Second Opinion** | `wrangler.second-opinion.jsonc` | `workers/second-opinion/index.ts` | Generates long-form clinical summaries linking guideline compliance. Records lineage and can reuse existing trial-match context for the same snapshot. |
| **Export Coordinator** | `wrangler.exports.jsonc` | `workers/exports/index.ts` | Dispatches de-identification exports, redacts details, and performs date-shifting tasks. |
| **Notification Engine** | `wrangler.notifications.jsonc` | `workers/notifications/index.ts` | Coordinates transactional email templates and text alerts. |
| **Stripe Payments** | `wrangler.payments.jsonc` | `workers/payments/index.ts` | Integrates Stripe webhooks to manage customer subscriptions. |
| **Payout Ledger** | `wrangler.payouts.jsonc` | `workers/payouts/index.ts` | Aggregates reward payouts, processing batches to Tango card APIs. |
| **PDF Renderer** | `wrangler.pdf.jsonc` | `workers/pdf/index.ts` | Standardizes HTML-to-PDF formatting for reports. |
| **Structured Document Ingest** | `wrangler.doc.jsonc` | `workers/doc/index.ts` | Drives guarded document job claims, operator-approved clinical-document AI processing, OCR/extraction, manual-review outcomes, R2 artifact writes, AI follow-up recovery, and the 5-minute stranded-enqueue sweep. The worker still fails closed to manual review when `PHI_AI_PROCESSING_APPROVED` is absent or not exactly `true`. |
| **Maintenance Cleanups** | `wrangler.cleanup.jsonc` | `workers/cleanup/index.ts` | Cron worker removing old sessions, unlinked documents, and expired link tokens. |
| **Cohort Filter Search** | `wrangler.cohorts.jsonc` | `workers/cohorts/index.ts` | Evaluates complex campaign filters against de-identified patients. |
| **Pro Reports Builder** | `wrangler.pro-reports.jsonc` | `workers/pro-reports/index.ts` | Generates patient-education reports and source-bound HIS/EMR drafts for professional caregivers. HIS/EMR output is schema-validated, stored in R2, and must retain the deterministic clinician-review warning. |
| **General AI Helper** | `wrangler.ai.jsonc` | `workers/ai/index.ts` | NLP tasks for inline document assistant tools. |
| **Analytics Monitor Dispatcher** | `wrangler.analytics.jsonc` | `workers/analytics/index.ts` | Canonical monitor worker. Dispatches cost checks hourly, document-ingestion checks every 15 minutes, and queue reliability, smoke, and streaming checks every 30 minutes. Also routes manual fetch checks under `/cost`, `/queue`, `/smoke`, `/stream`, and `/doc-ingestion`. |
| **Legacy Analytics Monitor Configs** | `wrangler.analytics-{cost,stream,doc-ingestion,queue,smoke}.jsonc` | `workers/analytics/*-monitor.ts` | Temporary overlap deployment targets with the same Analytics Engine and Email bindings as the merged dispatcher. Delete after the merged `polaris-analytics` worker has run through a full observed cron cycle in the target environment. |

---

## 4. Client Web Architecture

Polaris implements a modern edge-rendered React application framework built on **React Router v7** and Vite.

```
app/
├── components/       # Reusable Presentation Components (Radix UI + TailwindCSS)
├── hooks/            # Shared react hooks (e.g. use-toast.ts)
├── lib/
│   ├── database/     # Drizzle ORM Schema, connection clients
│   ├── services/     # Core service files running on the Edge server
│   └── constants/    # Hardened constant variables (roles, service configs)
├── routes/           # Nested route file definitions
└── styles/           # TailwindCSS styling entry points
```

### 4.1 Client Architecture Components

* **React Router v7 Dynamic Loading**: Uses unified route definitions inside `app/routes.ts` specifying hierarchical layouts, index handlers, and child endpoints. Utilizes the framework's Vite compiler to optimize chunk bundle size.
* **Targeted Polling & Terminal Revalidation**: The frontend polls lightweight `api/poll/*` endpoints for job signatures, document status, and current stages. During processing, document pages merge the poll payload into local UI state; a full route revalidation is deferred until a pending job reaches a terminal state.
* **Radix UI & TailwindCSS Styling**: Enforces responsive, accessible UI blocks using headless primitives, styled with dynamic CSS tokens matching the modern aesthetics.
* **Conform + Zod Form Validations**: Client-side form captures are validated using strict Zod schemas inside `@conform-to/react` to deliver zero-latency typing evaluations before dispatching serverless payload writes.

---

## 5. AI Prompt & Orchestration Pipelines

This section defines the exact mechanics, prompting strategies, and mathematical constraints of Polaris's AI pipelines.

### 5.1 Three-Phase Heuristic & LLM Clinical Trial Matching

1. **Phase 1: Semantic Vector Extraction**:
   * Patient medical histories aggregated into a unified summary (under 24,000 characters) are parsed by `gemini-3.7-flash` using a strict output JSON schema:
     ```typescript
     type TrialSearchTerms = {
       primaryCondition: string;
       cancerSubtype?: string;
       biomarkers: string[];
       mutations: string[];
       exactVariants: string[];
       demographics: { age: number; sex: "M" | "F" | "All" };
       exclusionKeywords: string[];
     };
     ```
   * If a fresh completed guideline analysis exists for the same `contextHash`, the worker includes a bounded guideline seed in search-term and assessment prompts. Cache fingerprints include the seed so seeded and unseeded LLM responses do not collide.
   * Synthesizes search strings to execute REST API queries against ClinicalTrials.gov.
2. **Phase 1: Pre-Assessment Heuristic Evaluation**:
   * Evaluates retrieved trials. Broad trials (e.g., solid tumors) are penalized by applying a **`BASKET_TRIAL_DISEASE_MATCH_FACTOR` of `0.7`** to prioritize trials matching the patient's specific subtype.
   * If a subtype is present in the patient's file but missing from the trial's target conditions, the system applies a **`SUBTYPE_MISSING_MATCH_FACTOR` penalty of `0.92`**.
   * Geographic tier matching scores locations: `city` (tier 1: 4 points), `region` (tier 2: 3 points), `country` (tier 3: 2 points).
3. **Phase 2: Batch Criterion Findings**:
   * Trial Candidates are bundled into prompts sent to `gemini-3.7-flash` to relate protocol criteria to Patient Snapshot evidence. The response records support, conflicts, and unknowns for qualified human review; it does not perform Enrollment Verification.
4. **Phase 3: Candidate Ranking Heuristic**:
   * The internal review-priority score merges assessment signals (`0.7` weight) and heuristic relevance (`0.3` weight) out of 100 points. It is not an eligibility probability:
     $$\text{Fit Score} = \text{Condition Match} (40\text{pts}) + \text{Subtype Match} (30\text{pts}) + \text{Biomarker Match} (12\text{pts}) + \text{Mutation Match} (18\text{pts}) + \text{Variant Bonus} (8\text{pts}) + \text{Targeted Therapy Context} (4\text{pts}) + \text{Location match} (\text{up to } 4\text{pts}) + \text{Recruitment Status} (\text{up to } 25\text{pts})$$

---

### 5.2 Molecular Tumor Board (MTB) Quality Correction Loop

The MTB worker implements a two-pass synthesis pipeline that ensures all reports meet clinical rigor standards before they are delivered to users.

```mermaid
graph TD
    Start[Genomics & Pathology Input] --> Pass1[Pass 1: Extract Structured Alterations]
    Pass1 --> Pass2[Pass 2: Synthesize Narrative Report]
    Pass2 --> Verify{Validates against MTB_QUALITY_PROFILE_V5?}

    Verify -->|Pass| Translate[Translate Prose, freeze English clinical terms]
    Verify -->|Fail| Correct[Trigger Quality Correction Prompt]

    Correct --> Pass2Revision[Pass 2 Revision]
    Pass2Revision --> VerifyRevision{Validates against MTB_QUALITY_PROFILE_V5?}

    VerifyRevision -->|Pass| Translate
    VerifyRevision -->|Fail| Fallback[Select higher-scoring draft]
    Fallback --> Translate
    Translate --> Save[Save final PDF & MD to D1/R2]
```

1. **Pass 1: Structured Extraction**: Pulls alteration tables (SNVs, indels, CNVs), platform assay specifications, and clinical biomarkers from uploaded reports.
2. **Pass 2: Report Narrative Synthesis**: Synthesizes a structured clinical summary grounded with search results.
3. **`MTB_QUALITY_PROFILE_V5` Verification**: The generated report must meet strict length and structure requirements:
   * **Minimum Word Count**: 700 words.
   * **Minimum Citations**: 8 inline citations.
   * **Minimum References**: 6 unique reference links.
   * **Required Sections**: The report must contain exactly **13 required sections**, each meeting individual minimum word counts:
     1. *Patient-Friendly Bottom Line* ($\ge 30$ words)
     2. *What We Read In Your Reports (Facts Only)* ($\ge 25$ words)
     3. *Key Takeaways* ($\ge 45$ words)
     4. *Variant-by-Variant Interpretation* ($\ge 90$ words)
     5. *Pathways and Tumor Biology* ($\ge 70$ words)
     6. *Treatment Implications* ($\ge 90$ words)
     7. *Immunotherapy Assessment* ($\ge 55$ words)
     8. *Cell Therapy Assessment* ($\ge 45$ words)
     9. *Hereditary / Germline Considerations* ($\ge 45$ words)
     10. *Clinical Trials* ($\ge 70$ words)
     11. *Suggested Next Steps + Questions for Your Care Team* ($\ge 55$ words)
     12. *Missing Data / Uncertainty* ($\ge 45$ words)
     13. *References* ($\ge 1$ list item)
4. **Correction Trigger**: If a report fails any threshold, the worker triggers a **Quality Correction Prompt** detailing the exact deficiencies. The model generates a revised draft, and the higher-scoring report is kept.
5. **Terminology-Frozen Translation**: Converts narrative text into the patient's preferred language while strictly preserving English medical terms (e.g. *EGFR*, *Olaparib*), trial identifiers, and citation keys.
6. **Lineage Recording**: The worker captures the exact pathology and genomics insight IDs used to build the prompt. After the final report row, output artifact, payment finalization, and PDF enqueue are complete, it schedules a best-effort `analysis_lineage` write with `waitUntil`. Failures are logged without regressing the completed report, payment state, or PDF delivery. Because MTB does not run from `patient_context_snapshots`, its lineage `contextHash` is the report `inputHash`, not a reusable snapshot hash.

---

### 5.3 Deep Search Grounds & Evidence Grounding

The deep search worker uses an iterative grounding model powered by Google Search to research complex clinical questions. The default path runs three rounds; when a completed guideline analysis exists for the same patient snapshot context hash and language, the worker includes a bounded guideline seed in round and final-report prompts and downshifts to the focused deep-dive plus validation rounds.

1. **Round 1: Landscape Scan**: Searches clinical trials, expert consensus guidelines, and drug approvals (within the last 36 months) matching the patient's primary diagnosis. Skipped when a fresh guideline seed already supplies the treatment-path landscape.
2. **Round 2: Deep Dive**: Gathers efficacy data (e.g., ORR, PFS, OS), cohort sizes, and biomarker response rates for therapies surfaced in Round 1.
3. **Round 3: Safety & Verification**: Cross-references findings against real-world registries and late-breaking clinical updates to document side effect profiles and quality-of-life impact.
4. **Progress & Lineage**: Persists the actual round count to `deep_search_reports.totalRounds/currentRound`, so seeded runs show `2/2` instead of `3/3`, and records `analysis_lineage` for the latest document insights tied to the snapshot.
5. **Citation Directory**: Builds a structured bibliography mapping every claim in the final report to its source URL, publication date, and author credentials.

---

### 5.4 NCCN Guideline Normalization & Alias Tokenization

To match unstructured patient files to standardized NCCN guideline trees, Polaris uses a lookup engine that normalizes nomenclature and abbreviations.

1. **Nomenclature Normalization**: Strips diacritics, removes NCCN stop words (e.g., "adult", "early", "locally advanced"), resolves ampersands, and trims whitespace.
2. **Legacy Alias Mappings**: Resolves common medical abbreviations to canonical guideline IDs:
   * `PDAC` $\rightarrow$ *"Pancreatic Adenocarcinoma"*
   * `RCC` $\rightarrow$ *"Kidney Cancer"*
   * `AML` $\rightarrow$ *"Acute Myeloid Leukemia"*
   * `NSCLC` $\rightarrow$ *"Non-Small Cell Lung Cancer"*
3. **Primary Site Prioritization**: If multiple diagnoses or metastatic sites are detected, the engine applies site priority rules to identify the primary tumor site, ensuring the correct guideline hierarchy is evaluated.

---

## 6. Stripe Checkout & Credit Ledgers

Polaris manages pay-as-you-go credit wallets and subscriptions using a strict, multi-state ledger system that ensures transactional integrity.

```mermaid
stateDiagram-v2
    [*] --> FreeTrial: User registers
    [*] --> Purchase: Stripe checkout complete

    FreeTrial --> Reservation: Queued job (Hold credits)
    Purchase --> Reservation: Queued job (Hold credits)
    Adjustment --> Reservation: Queued job (Hold credits)

    Reservation --> Usage: Job completed (Deduct credits)
    Reservation --> Release: Job canceled (Release hold)
    Reservation --> Refund: Job failed (Revert deduction)

    Usage --> [*]
    Release --> [*]
    Refund --> [*]
```

### 6.1 Transaction State Transitions

* **`purchase`**: Top-up transaction triggered by Stripe checkout webhooks. Links the transaction to a `stripeSessionId` and `stripePaymentIntentId` to prevent duplicate credit allocation.
* **`free_trial`**: Automatically credits 3 free trial tokens to new users upon registration.
* **`reservation`**: Locks credits (deducting from `balance` and adding to `reservedBalance`) when a job is queued to prevent double-spending.
* **`release`**: Returns locked credits to the available balance if a job is canceled before it begins.
* **`usage`**: Deducts credits from the reserved balance upon successful job completion.
* **`refund`**: Reverts the deduction and returns credits if a job fails during processing.
* **`adjustment`**: Allows administrators to manually adjust credit balances.

### 6.2 Deductions & Rates

Ledger holds are determined by the computational cost of the target service:
* **`document_ingestion`**: 1 credit per page
* **`second_opinion`**: 5 credits
* **`deep_search`**: 5 credits
* **`molecular_tumor_board`**: 10 credits

### 6.3 Idempotency Controls

* **Stripe Webhooks**: Handlers track processing state using the unique Stripe session ID as an idempotency key. A unique index constraint on `credit_transactions.stripeSessionId` blocks duplicate transactions.
* **D1 Job Payments**: Leverages `job_payment_records` and `credit_transactions` unique indexes to ensure a single background job can never reserve or charge more than its allowed credit allocation.

---

## 7. Consent receipts and research release controls

These controls provide workflow evidence and release boundaries. They do not by themselves establish legal consent validity, de-identification, or regulatory compliance.

### 7.1 Cryptographic Consent Seals

Opting in to a research campaign generates a versioned **`polarisConsentReceipt`** that records the application's view of the agreement at that time:

1. **Canonical JSON Serialization**: The consent details are organized into a structured receipt, and the JSON key-value pairs are alphabetically sorted to ensure consistent serialization.
2. **SHA-256 Hashing**: The canonical JSON string is hashed to create an integrity reference. This is not a digital signature and does not prove identity, authority, comprehension, or legal validity.
3. **Opt-Out handling**: Opting out updates consent state, records an event, and requests cancellation of related jobs. The approved deployment enables research export explicitly, while the scheduler and worker continue to fail closed without the release flag and recheck consent before persistence.

### 7.2 De-identification & PHI Redaction

Research export is operator-enabled in the checked-in deployment configuration. That activation records release authorization; it does not by itself establish HIPAA Safe Harbor or expert-determination de-identification:

1. **Pattern-based redaction**: A limited regex pass covers selected English/US identifier formats but does not reliably cover multilingual names, all identifiers, or every free-text field.
2. **Date shifting**: A deterministic patient-specific offset reduces exact-date reuse but is not sufficient de-identification by itself.
3. **Validation requirement**: The release flag may be enabled only after the deployment owner approves the multilingual leakage/identifier validation evidence. That evidence remains external to this repository and must be retained with the release record.
