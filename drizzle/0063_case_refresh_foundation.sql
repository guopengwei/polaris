CREATE TABLE `analysis_admission_reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`refresh_item_id` text NOT NULL,
	`release_set_id` text NOT NULL,
	`worker` text NOT NULL,
	`weight` integer NOT NULL,
	`state` text DEFAULT 'active' NOT NULL,
	`lease_token` text NOT NULL,
	`lease_expires_at` integer NOT NULL,
	`released_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`refresh_item_id`) REFERENCES `case_refresh_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_admission_reservations_item_unique` ON `analysis_admission_reservations` (`refresh_item_id`);--> statement-breakpoint
CREATE INDEX `analysis_admission_reservations_capacity_idx` ON `analysis_admission_reservations` (`release_set_id`,`worker`,`state`,`lease_expires_at`);--> statement-breakpoint
CREATE TABLE `analysis_artifact_provenance` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`report_family` text NOT NULL,
	`artifact_kind` text NOT NULL,
	`artifact_id` text NOT NULL,
	`snapshot_id` text,
	`release_set_id` text,
	`release_contract_id` text,
	`model` text NOT NULL,
	`prompt_version` integer NOT NULL,
	`schema_version` integer NOT NULL,
	`policy_version` text NOT NULL,
	`refresh_item_id` text,
	`supersedes_provenance_id` text,
	`result_validated_at` integer,
	`pdf_validated_at` integer,
	`generated_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`release_contract_id`) REFERENCES `release_contracts`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`refresh_item_id`) REFERENCES `case_refresh_items`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`supersedes_provenance_id`) REFERENCES `analysis_artifact_provenance`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_artifact_provenance_identity_unique` ON `analysis_artifact_provenance` (`artifact_kind`,`artifact_id`);--> statement-breakpoint
CREATE INDEX `analysis_artifact_provenance_patient_family_idx` ON `analysis_artifact_provenance` (`patient_id`,`report_family`,`generated_at`);--> statement-breakpoint
CREATE TABLE `case_refresh_dependencies` (
	`id` text PRIMARY KEY NOT NULL,
	`refresh_id` text NOT NULL,
	`item_id` text NOT NULL,
	`prerequisite_item_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`refresh_id`) REFERENCES `case_refreshes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `case_refresh_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`prerequisite_item_id`) REFERENCES `case_refresh_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `case_refresh_dependencies_edge_unique` ON `case_refresh_dependencies` (`item_id`,`prerequisite_item_id`);--> statement-breakpoint
CREATE INDEX `case_refresh_dependencies_refresh_idx` ON `case_refresh_dependencies` (`refresh_id`);--> statement-breakpoint
CREATE TABLE `case_refresh_events` (
	`event_id` text PRIMARY KEY NOT NULL,
	`refresh_id` text NOT NULL,
	`refresh_item_id` text,
	`actor_id` text,
	`event_type` text NOT NULL,
	`from_state` text,
	`to_state` text,
	`revision` integer NOT NULL,
	`reason_code` text,
	`failure_code` text,
	`occurred_at` integer NOT NULL,
	`accepted_at` integer NOT NULL,
	FOREIGN KEY (`refresh_id`) REFERENCES `case_refreshes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`refresh_item_id`) REFERENCES `case_refresh_items`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `case_refresh_events_refresh_idx` ON `case_refresh_events` (`refresh_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `case_refresh_events_item_idx` ON `case_refresh_events` (`refresh_item_id`);--> statement-breakpoint
CREATE TABLE `case_refresh_items` (
	`id` text PRIMARY KEY NOT NULL,
	`refresh_id` text NOT NULL,
	`sequence` integer NOT NULL,
	`work_type` text NOT NULL,
	`source_artifact_kind` text,
	`source_artifact_id` text,
	`superseded_artifact_kind` text,
	`superseded_artifact_id` text,
	`canonical_job_id` text,
	`result_artifact_kind` text,
	`result_artifact_id` text,
	`retry_generation` integer DEFAULT 1 NOT NULL,
	`payment_record_id` text,
	`admission_weight` integer NOT NULL,
	`status` text DEFAULT 'planned' NOT NULL,
	`terminal_reason` text,
	`failure_category` text,
	`failure_code` text,
	`failure_phase` text,
	`failure_retryable` integer,
	`diagnostic_fingerprint` text,
	`revision` integer DEFAULT 1 NOT NULL,
	`started_at` integer,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`refresh_id`) REFERENCES `case_refreshes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`canonical_job_id`) REFERENCES `llm_jobs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `case_refresh_items_work_unique` ON `case_refresh_items` (`refresh_id`,`work_type`);--> statement-breakpoint
CREATE UNIQUE INDEX `case_refresh_items_job_unique` ON `case_refresh_items` (`canonical_job_id`);--> statement-breakpoint
CREATE INDEX `case_refresh_items_status_idx` ON `case_refresh_items` (`status`,`updated_at`);--> statement-breakpoint
CREATE TABLE `case_refreshes` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`trigger` text NOT NULL,
	`actor_kind` text NOT NULL,
	`actor_id` text,
	`billing_owner_id` text NOT NULL,
	`snapshot_id` text NOT NULL,
	`release_set_id` text NOT NULL,
	`policy_version` text NOT NULL,
	`status` text DEFAULT 'planned' NOT NULL,
	`idempotency_key` text NOT NULL,
	`blocker_fingerprint` text,
	`exclusion_fingerprint` text,
	`reason_code` text,
	`dispatch_generation` integer DEFAULT 1 NOT NULL,
	`dispatch_pending_at` integer,
	`queue_enqueued_at` integer,
	`dispatch_attempts` integer DEFAULT 0 NOT NULL,
	`last_dispatch_error` text,
	`revision` integer DEFAULT 1 NOT NULL,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`billing_owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `case_refreshes_idempotency_unique` ON `case_refreshes` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `case_refreshes_patient_status_idx` ON `case_refreshes` (`patient_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `case_refreshes_release_status_idx` ON `case_refreshes` (`release_set_id`,`status`);--> statement-breakpoint
CREATE TABLE `clinical_review_events` (
	`event_id` text PRIMARY KEY NOT NULL,
	`task_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`event_type` text NOT NULL,
	`from_state` text,
	`to_state` text NOT NULL,
	`revision` integer NOT NULL,
	`reason_code` text NOT NULL,
	`occurred_at` integer NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `clinical_review_tasks`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `clinical_review_events_task_idx` ON `clinical_review_events` (`task_id`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `clinical_review_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`refresh_id` text,
	`refresh_item_id` text,
	`kind` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`assigned_to` text,
	`input_fingerprint` text NOT NULL,
	`policy_version` text NOT NULL,
	`evidence_references` text DEFAULT '[]' NOT NULL,
	`resolution_code` text,
	`resolution` text,
	`exclusion_reason` text,
	`revision` integer DEFAULT 1 NOT NULL,
	`claimed_at` integer,
	`resolved_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`refresh_id`) REFERENCES `case_refreshes`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`refresh_item_id`) REFERENCES `case_refresh_items`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`assigned_to`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clinical_review_tasks_input_unique` ON `clinical_review_tasks` (`patient_id`,`kind`,`input_fingerprint`,`policy_version`);--> statement-breakpoint
CREATE INDEX `clinical_review_tasks_queue_idx` ON `clinical_review_tasks` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `clinical_review_tasks_patient_idx` ON `clinical_review_tasks` (`patient_id`,`status`);--> statement-breakpoint
CREATE TABLE `patient_analysis_state` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`report_family` text NOT NULL,
	`currentness` text DEFAULT 'not_started' NOT NULL,
	`artifact_provenance_id` text,
	`artifact_id` text,
	`refresh_id` text,
	`refresh_item_id` text,
	`snapshot_id` text,
	`release_set_id` text,
	`reason_code` text,
	`generated_at` integer,
	`revision` integer DEFAULT 1 NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`artifact_provenance_id`) REFERENCES `analysis_artifact_provenance`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`refresh_id`) REFERENCES `case_refreshes`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`refresh_item_id`) REFERENCES `case_refresh_items`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_analysis_state_family_unique` ON `patient_analysis_state` (`patient_id`,`report_family`);--> statement-breakpoint
CREATE INDEX `patient_analysis_state_currentness_idx` ON `patient_analysis_state` (`currentness`,`updated_at`);--> statement-breakpoint
CREATE TABLE `release_contracts` (
	`id` text PRIMARY KEY NOT NULL,
	`release_set_id` text NOT NULL,
	`report_family` text NOT NULL,
	`model` text NOT NULL,
	`prompt_version` integer NOT NULL,
	`schema_version` integer NOT NULL,
	`policy_version` text NOT NULL,
	`requires_pdf` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `release_contracts_family_unique` ON `release_contracts` (`release_set_id`,`report_family`);--> statement-breakpoint
CREATE INDEX `release_contracts_family_idx` ON `release_contracts` (`report_family`);--> statement-breakpoint
CREATE TABLE `release_set_members` (
	`id` text PRIMARY KEY NOT NULL,
	`release_set_id` text NOT NULL,
	`worker_name` text NOT NULL,
	`worker_version_id` text NOT NULL,
	`wrangler_config_digest` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`verified_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `release_set_members_worker_unique` ON `release_set_members` (`release_set_id`,`worker_name`);--> statement-breakpoint
CREATE INDEX `release_set_members_status_idx` ON `release_set_members` (`release_set_id`,`status`);--> statement-breakpoint
CREATE TABLE `release_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`git_sha` text NOT NULL,
	`lockfile_digest` text NOT NULL,
	`migration_high_water_mark` text NOT NULL,
	`manifest_digest` text NOT NULL,
	`manifest_signature` text,
	`status` text DEFAULT 'prepared' NOT NULL,
	`prepared_by` text,
	`activated_by` text,
	`prepared_at` integer,
	`activated_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`prepared_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`activated_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `release_sets_active_unique` ON `release_sets` (`status`) WHERE "release_sets"."status" = 'active';--> statement-breakpoint
CREATE UNIQUE INDEX `release_sets_manifest_digest_unique` ON `release_sets` (`manifest_digest`);--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `refresh_item_id` text;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `owner_kind` text;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `owner_id` text;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `release_set_id` text REFERENCES release_sets(id);--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `policy_version` text;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `failure_category` text;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `failure_code` text;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `failure_phase` text;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `failure_retryable` integer;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `diagnostic_fingerprint` text;--> statement-breakpoint
CREATE INDEX `llm_jobs_refresh_item_idx` ON `llm_jobs` (`refresh_item_id`);--> statement-breakpoint
CREATE INDEX `llm_jobs_release_status_idx` ON `llm_jobs` (`release_set_id`,`status`);