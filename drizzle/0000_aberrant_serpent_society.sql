CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`accountId` text NOT NULL,
	`providerId` text NOT NULL,
	`userId` text NOT NULL,
	`accessToken` text,
	`refreshToken` text,
	`idToken` text,
	`accessTokenExpiresAt` integer,
	`refreshTokenExpiresAt` integer,
	`scope` text,
	`password` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`userId`);--> statement-breakpoint
CREATE INDEX `account_providerId_accountId_idx` ON `account` (`providerId`,`accountId`);--> statement-breakpoint
CREATE TABLE `ai_task_outputs` (
	`task_id` text PRIMARY KEY NOT NULL,
	`artifact_type` text NOT NULL,
	`artifact_key` text,
	`result` text NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `ai_tasks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_task_outputs_artifact_idx` ON `ai_task_outputs` (`artifact_type`);--> statement-breakpoint
CREATE TABLE `ai_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`task_type` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`priority` text DEFAULT 'interactive' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`idempotency_key` text,
	`payload` text,
	`trace_id` text,
	`queued_at` integer NOT NULL,
	`started_at` integer,
	`completed_at` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ai_tasks_idempotency_unique` ON `ai_tasks` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `ai_tasks_patient_idx` ON `ai_tasks` (`patient_id`);--> statement-breakpoint
CREATE INDEX `ai_tasks_status_idx` ON `ai_tasks` (`status`);--> statement-breakpoint
CREATE TABLE `assistant_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`token_count` integer,
	`metadata` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `assistant_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `assistant_messages_session_idx` ON `assistant_messages` (`session_id`);--> statement-breakpoint
CREATE INDEX `assistant_messages_patient_idx` ON `assistant_messages` (`patient_id`);--> statement-breakpoint
CREATE INDEX `assistant_messages_role_idx` ON `assistant_messages` (`role`);--> statement-breakpoint
CREATE TABLE `assistant_rate_limits` (
	`id` text PRIMARY KEY NOT NULL,
	`bucket_key` text NOT NULL,
	`window_start` integer NOT NULL,
	`window_end` integer NOT NULL,
	`allowance` integer NOT NULL,
	`used` integer DEFAULT 0 NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assistant_rate_limits_unique` ON `assistant_rate_limits` (`bucket_key`,`window_start`,`window_end`);--> statement-breakpoint
CREATE TABLE `assistant_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`session_type` text DEFAULT 'patient' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`context_version` integer DEFAULT 1 NOT NULL,
	`started_at` integer NOT NULL,
	`last_active_at` integer NOT NULL,
	`archived_at` integer,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `assistant_sessions_patient_idx` ON `assistant_sessions` (`patient_id`);--> statement-breakpoint
CREATE INDEX `assistant_sessions_status_idx` ON `assistant_sessions` (`status`);--> statement-breakpoint
CREATE TABLE `assistant_usage_daily` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`usage_date` text NOT NULL,
	`prompts` integer DEFAULT 0 NOT NULL,
	`responses` integer DEFAULT 0 NOT NULL,
	`tokens_prompt` integer DEFAULT 0 NOT NULL,
	`tokens_completion` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assistant_usage_daily_unique` ON `assistant_usage_daily` (`patient_id`,`usage_date`);--> statement-breakpoint
CREATE INDEX `assistant_usage_daily_date_idx` ON `assistant_usage_daily` (`usage_date`);--> statement-breakpoint
CREATE TABLE `biomarker_results` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`document_id` text,
	`source_job_id` text,
	`biomarker` text NOT NULL,
	`result_type` text DEFAULT 'numeric' NOT NULL,
	`value` real,
	`string_value` text,
	`unit` text DEFAULT '' NOT NULL,
	`reference_min` real,
	`reference_max` real,
	`is_flagged` integer DEFAULT false,
	`observed_at` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`source_job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `biomarker_results_patient_idx` ON `biomarker_results` (`patient_id`);--> statement-breakpoint
CREATE INDEX `biomarker_results_name_idx` ON `biomarker_results` (`biomarker`);--> statement-breakpoint
CREATE INDEX `biomarker_results_observed_idx` ON `biomarker_results` (`observed_at`);--> statement-breakpoint
CREATE INDEX `biomarker_results_type_idx` ON `biomarker_results` (`result_type`);--> statement-breakpoint
CREATE TABLE `campaign_cohort_filters` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`json_filter` text NOT NULL,
	`description` text,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `campaign_cohort_filters_campaign_idx` ON `campaign_cohort_filters` (`campaign_id`);--> statement-breakpoint
CREATE TABLE `campaign_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`document_type` text NOT NULL,
	`storage_key` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`uploaded_by` text,
	`uploaded_at` integer NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `campaign_documents_campaign_idx` ON `campaign_documents` (`campaign_id`);--> statement-breakpoint
CREATE TABLE `campaign_export_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`status` text NOT NULL,
	`requested_by` text,
	`priority` text DEFAULT 'standard' NOT NULL,
	`record_count` integer,
	`estimated_size_bytes` integer,
	`export_url` text,
	`validation_report_key` text,
	`encryption_key_id` text,
	`error_code` text,
	`error_message` text,
	`created_at` integer NOT NULL,
	`started_at` integer,
	`completed_at` integer,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `campaign_export_jobs_campaign_idx` ON `campaign_export_jobs` (`campaign_id`);--> statement-breakpoint
CREATE INDEX `campaign_export_jobs_status_idx` ON `campaign_export_jobs` (`status`);--> statement-breakpoint
CREATE TABLE `campaign_export_results` (
	`job_id` text PRIMARY KEY NOT NULL,
	`pii_findings` text,
	`completeness_score` real,
	`anonymization_score` real,
	`validation_summary` text,
	`generated_at` integer NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `campaign_export_jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `campaign_matches` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`eligibility_status` text DEFAULT 'matched' NOT NULL,
	`match_reason` text,
	`matched_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `campaign_matches_campaign_idx` ON `campaign_matches` (`campaign_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `campaign_matches_unique` ON `campaign_matches` (`campaign_id`,`patient_id`);--> statement-breakpoint
CREATE TABLE `care_team_members` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`member_email` text NOT NULL,
	`member_name` text,
	`relationship` text,
	`role` text NOT NULL,
	`status` text DEFAULT 'invited' NOT NULL,
	`invited_by` text,
	`invited_at` integer NOT NULL,
	`responded_at` integer,
	`revoked_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`invited_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `care_team_members_patient_idx` ON `care_team_members` (`patient_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `care_team_unique_invite` ON `care_team_members` (`patient_id`,`member_email`);--> statement-breakpoint
CREATE TABLE `caregiver_role_events` (
	`id` text PRIMARY KEY NOT NULL,
	`relationship_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`event_type` text NOT NULL,
	`payload` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`relationship_id`) REFERENCES `patient_caregivers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `caregiver_role_events_relationship_idx` ON `caregiver_role_events` (`relationship_id`);--> statement-breakpoint
CREATE INDEX `caregiver_role_events_actor_idx` ON `caregiver_role_events` (`actor_id`);--> statement-breakpoint
CREATE INDEX `caregiver_role_events_type_idx` ON `caregiver_role_events` (`event_type`);--> statement-breakpoint
CREATE TABLE `clinical_trial_matches` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`nct_id` text NOT NULL,
	`trial_title` text NOT NULL,
	`trial_status` text,
	`location` text,
	`decision` text NOT NULL,
	`ranking_score` integer NOT NULL,
	`rationale` text,
	`matched_criteria` text,
	`missing_information` text,
	`context_hash` text,
	`matched_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `clinical_trial_matches_patient_idx` ON `clinical_trial_matches` (`patient_id`);--> statement-breakpoint
CREATE INDEX `clinical_trial_matches_decision_idx` ON `clinical_trial_matches` (`decision`);--> statement-breakpoint
CREATE INDEX `clinical_trial_matches_ranking_idx` ON `clinical_trial_matches` (`ranking_score`);--> statement-breakpoint
CREATE TABLE `consent_events` (
	`id` text PRIMARY KEY NOT NULL,
	`consent_id` text NOT NULL,
	`event_type` text NOT NULL,
	`payload` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`consent_id`) REFERENCES `patient_consents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `consent_events_consent_idx` ON `consent_events` (`consent_id`);--> statement-breakpoint
CREATE TABLE `credit_balances` (
	`user_id` text PRIMARY KEY NOT NULL,
	`balance` integer DEFAULT 0 NOT NULL,
	`reserved_balance` integer DEFAULT 0 NOT NULL,
	`lifetime_purchased` integer DEFAULT 0 NOT NULL,
	`lifetime_used` integer DEFAULT 0 NOT NULL,
	`free_trial_used` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `credit_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`balance_after` integer NOT NULL,
	`service_type` text,
	`job_id` text,
	`stripe_session_id` text,
	`stripe_payment_intent_id` text,
	`description` text,
	`metadata` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `credit_transactions_user_idx` ON `credit_transactions` (`user_id`);--> statement-breakpoint
CREATE INDEX `credit_transactions_type_idx` ON `credit_transactions` (`type`);--> statement-breakpoint
CREATE INDEX `credit_transactions_job_idx` ON `credit_transactions` (`job_id`);--> statement-breakpoint
CREATE INDEX `credit_transactions_created_idx` ON `credit_transactions` (`created_at`);--> statement-breakpoint
CREATE TABLE `data_campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`campaign_type` text NOT NULL,
	`organization_name` text NOT NULL,
	`requestor_type` text DEFAULT 'academic' NOT NULL,
	`usage_type` text DEFAULT 'research' NOT NULL,
	`purpose` text,
	`cohort_criteria` text DEFAULT '{}' NOT NULL,
	`reward_type` text DEFAULT 'tango_amazon_gift_card' NOT NULL,
	`reward_amount_cents` integer DEFAULT 0 NOT NULL,
	`reward_currency` text DEFAULT 'USD' NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text,
	`status` text DEFAULT 'active' NOT NULL,
	`eligibility_criteria` text NOT NULL,
	`data_snapshot_version` text,
	`metadata` text,
	`created_by` text,
	`approved_by` text,
	`approved_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `data_campaigns_status_idx` ON `data_campaigns` (`status`);--> statement-breakpoint
CREATE INDEX `data_campaigns_start_idx` ON `data_campaigns` (`start_date`);--> statement-breakpoint
CREATE TABLE `data_exports` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`campaign_id` text NOT NULL,
	`export_date` integer NOT NULL,
	`data_types` text NOT NULL,
	`anonymized_data` text,
	`export_format` text DEFAULT 'json' NOT NULL,
	`storage_key` text,
	`download_url` text,
	`url_expires_at` integer,
	`exported_by` text,
	`downloaded_at` integer,
	`metadata` text,
	`validation_report_key` text,
	`record_count` integer NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`payment_reference` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exported_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `data_exports_patient_idx` ON `data_exports` (`patient_id`);--> statement-breakpoint
CREATE INDEX `data_exports_campaign_idx` ON `data_exports` (`campaign_id`);--> statement-breakpoint
CREATE TABLE `deep_research_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`requested_by` text NOT NULL,
	`document_id` text,
	`topic` text,
	`status` text DEFAULT 'queued' NOT NULL,
	`current_round` integer DEFAULT 0 NOT NULL,
	`total_rounds` integer DEFAULT 3 NOT NULL,
	`priority` text DEFAULT 'standard' NOT NULL,
	`metadata` text,
	`trace_id` text,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`started_at` integer,
	`completed_at` integer,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `deep_research_requests_patient_idx` ON `deep_research_requests` (`patient_id`);--> statement-breakpoint
CREATE INDEX `deep_research_requests_status_idx` ON `deep_research_requests` (`status`);--> statement-breakpoint
CREATE TABLE `deep_research_sections` (
	`id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`section_key` text NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`ordering` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `deep_research_requests`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `deep_research_sections_request_idx` ON `deep_research_sections` (`request_id`);--> statement-breakpoint
CREATE INDEX `deep_research_sections_key_idx` ON `deep_research_sections` (`section_key`);--> statement-breakpoint
CREATE TABLE `deep_research_trials` (
	`id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`nct_id` text NOT NULL,
	`title` text NOT NULL,
	`phase` text,
	`status` text,
	`sponsor` text,
	`location` text,
	`rationale` text,
	`match_level` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `deep_research_requests`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `deep_research_trials_request_idx` ON `deep_research_trials` (`request_id`);--> statement-breakpoint
CREATE INDEX `deep_research_trials_nct_idx` ON `deep_research_trials` (`nct_id`);--> statement-breakpoint
CREATE TABLE `deep_search_citations` (
	`id` text PRIMARY KEY NOT NULL,
	`report_id` text NOT NULL,
	`citation_key` text NOT NULL,
	`source_title` text,
	`source_url` text,
	`publication_date` text,
	`authors` text,
	`accessed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`report_id`) REFERENCES `deep_search_reports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `deep_search_citation_unique` ON `deep_search_citations` (`report_id`,`citation_key`);--> statement-breakpoint
CREATE INDEX `deep_search_citation_report_idx` ON `deep_search_citations` (`report_id`);--> statement-breakpoint
CREATE TABLE `deep_search_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`patient_snapshot_id` text,
	`user_query` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`total_rounds` integer DEFAULT 3 NOT NULL,
	`current_round` integer DEFAULT 0 NOT NULL,
	`biomarker_context` text,
	`full_report` text,
	`citation_count` integer DEFAULT 0 NOT NULL,
	`model` text DEFAULT 'gemini-3-pro-preview' NOT NULL,
	`metadata` text,
	`started_at` integer,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `deep_search_reports_patient_idx` ON `deep_search_reports` (`patient_id`);--> statement-breakpoint
CREATE INDEX `deep_search_reports_status_idx` ON `deep_search_reports` (`status`);--> statement-breakpoint
CREATE TABLE `deep_search_rounds` (
	`id` text PRIMARY KEY NOT NULL,
	`report_id` text NOT NULL,
	`round_number` integer NOT NULL,
	`query_used` text NOT NULL,
	`search_results` text,
	`raw_response` text,
	`findings_summary` text,
	`source_count` integer DEFAULT 0 NOT NULL,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`report_id`) REFERENCES `deep_search_reports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `deep_search_round_unique` ON `deep_search_rounds` (`report_id`,`round_number`);--> statement-breakpoint
CREATE INDEX `deep_search_round_report_idx` ON `deep_search_rounds` (`report_id`);--> statement-breakpoint
CREATE TABLE `document_annotations` (
	`id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`author_id` text,
	`excerpt` text,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `document_annotations_document_idx` ON `document_annotations` (`document_id`);--> statement-breakpoint
CREATE INDEX `document_annotations_patient_idx` ON `document_annotations` (`patient_id`);--> statement-breakpoint
CREATE TABLE `document_attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`uploaded_by` text NOT NULL,
	`file_name` text NOT NULL,
	`file_size` integer NOT NULL,
	`mime_type` text NOT NULL,
	`storage_key` text NOT NULL,
	`description` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `document_attachments_document_idx` ON `document_attachments` (`document_id`);--> statement-breakpoint
CREATE INDEX `document_attachments_patient_idx` ON `document_attachments` (`patient_id`);--> statement-breakpoint
CREATE INDEX `document_attachments_storage_idx` ON `document_attachments` (`storage_key`);--> statement-breakpoint
CREATE TABLE `document_audit_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`action` text NOT NULL,
	`actor_id` text,
	`notes` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `document_audit_document_idx` ON `document_audit_entries` (`document_id`);--> statement-breakpoint
CREATE TABLE `document_entities` (
	`id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`job_id` text NOT NULL,
	`entity_type` text NOT NULL,
	`value` text NOT NULL,
	`confidence` real,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `document_entities_job_idx` ON `document_entities` (`job_id`);--> statement-breakpoint
CREATE INDEX `document_entities_patient_idx` ON `document_entities` (`patient_id`);--> statement-breakpoint
CREATE INDEX `document_entities_type_idx` ON `document_entities` (`entity_type`);--> statement-breakpoint
CREATE TABLE `document_insights` (
	`job_id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`summary` text,
	`highlights` text,
	`extracted_text` text,
	`markdown` text,
	`extraction_method` text,
	`extraction_metadata` text,
	`insight_metadata` text,
	`token_count` integer,
	`reviewed_at` integer,
	`reviewed_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reviewed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `document_insights_patient_idx` ON `document_insights` (`patient_id`);--> statement-breakpoint
CREATE INDEX `document_insights_document_idx` ON `document_insights` (`document_id`);--> statement-breakpoint
CREATE TABLE `document_processing_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`job_type` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`current_stage` text DEFAULT 'queued',
	`priority` text DEFAULT 'standard' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`max_attempts` integer DEFAULT 5 NOT NULL,
	`last_error` text,
	`trace_id` text,
	`payload` text,
	`result` text,
	`queued_at` integer NOT NULL,
	`started_at` integer,
	`completed_at` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `document_processing_jobs_document_idx` ON `document_processing_jobs` (`document_id`);--> statement-breakpoint
CREATE INDEX `document_processing_jobs_status_idx` ON `document_processing_jobs` (`status`);--> statement-breakpoint
CREATE INDEX `document_processing_jobs_type_idx` ON `document_processing_jobs` (`job_type`);--> statement-breakpoint
CREATE TABLE `documents` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`title` text,
	`document_type` text,
	`source_type` text DEFAULT 'upload' NOT NULL,
	`storage_key` text NOT NULL,
	`checksum` text NOT NULL,
	`content_type` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`language` text DEFAULT 'en' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`priority` text DEFAULT 'standard' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`uploaded_by` text,
	`uploaded_at` integer NOT NULL,
	`archived_at` integer,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `documents_storage_unique` ON `documents` (`storage_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `documents_patient_checksum_unique` ON `documents` (`patient_id`,`checksum`);--> statement-breakpoint
CREATE INDEX `documents_patient_idx` ON `documents` (`patient_id`);--> statement-breakpoint
CREATE INDEX `documents_status_idx` ON `documents` (`status`);--> statement-breakpoint
CREATE INDEX `documents_patient_id_composite` ON `documents` (`patient_id`,`id`);--> statement-breakpoint
CREATE INDEX `documents_patient_status_composite` ON `documents` (`patient_id`,`status`);--> statement-breakpoint
CREATE INDEX `documents_patient_uploaded_composite` ON `documents` (`patient_id`,`uploaded_at`);--> statement-breakpoint
CREATE TABLE `email_notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`to` text NOT NULL,
	`subject` text NOT NULL,
	`template` text NOT NULL,
	`data` text,
	`priority` text DEFAULT 'normal' NOT NULL,
	`scheduled_at` integer,
	`status` text DEFAULT 'pending' NOT NULL,
	`retry_count` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` integer NOT NULL,
	`sent_at` integer
);
--> statement-breakpoint
CREATE INDEX `email_notifications_to_idx` ON `email_notifications` (`to`);--> statement-breakpoint
CREATE INDEX `email_notifications_status_idx` ON `email_notifications` (`status`);--> statement-breakpoint
CREATE INDEX `email_notifications_priority_idx` ON `email_notifications` (`priority`);--> statement-breakpoint
CREATE INDEX `email_notifications_scheduled_at_idx` ON `email_notifications` (`scheduled_at`);--> statement-breakpoint
CREATE INDEX `email_notifications_created_at_idx` ON `email_notifications` (`created_at`);--> statement-breakpoint
CREATE TABLE `external_api_rate_limits` (
	`name` text PRIMARY KEY NOT NULL,
	`next_available_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `guideline_analysis_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`guideline_id` text NOT NULL,
	`snapshot_id` text NOT NULL,
	`context_hash` text NOT NULL,
	`summary` text,
	`sections` text,
	`analysis` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`current_stage` text DEFAULT 'initializing',
	`model` text NOT NULL,
	`latency_ms` integer DEFAULT 0 NOT NULL,
	`metadata` text,
	`generated_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guideline_analysis_unique` ON `guideline_analysis_runs` (`patient_id`,`guideline_id`,`context_hash`);--> statement-breakpoint
CREATE INDEX `guideline_analysis_patient_idx` ON `guideline_analysis_runs` (`patient_id`);--> statement-breakpoint
CREATE INDEX `guideline_analysis_guideline_idx` ON `guideline_analysis_runs` (`guideline_id`);--> statement-breakpoint
CREATE TABLE `guideline_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`patient_id` text NOT NULL,
	`guideline_id` text,
	`context_hash` text,
	`question_hash` text,
	`language` text DEFAULT 'en' NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`max_attempts` integer DEFAULT 5 NOT NULL,
	`last_error` text,
	`result_id` text,
	`payload` text,
	`result` text,
	`queued_at` integer NOT NULL,
	`started_at` integer,
	`completed_at` integer,
	`next_attempt_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guideline_jobs_patient_idx` ON `guideline_jobs` (`patient_id`);--> statement-breakpoint
CREATE INDEX `guideline_jobs_status_idx` ON `guideline_jobs` (`status`);--> statement-breakpoint
CREATE INDEX `guideline_jobs_guideline_idx` ON `guideline_jobs` (`guideline_id`);--> statement-breakpoint
CREATE TABLE `integration_dead_letters` (
	`id` text PRIMARY KEY NOT NULL,
	`queue_name` text NOT NULL,
	`payload` text NOT NULL,
	`last_error` text,
	`attempts` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`acknowledged_by` text,
	`acknowledged_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`acknowledged_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `integration_dead_letters_queue_idx` ON `integration_dead_letters` (`queue_name`);--> statement-breakpoint
CREATE INDEX `integration_dead_letters_status_idx` ON `integration_dead_letters` (`status`);--> statement-breakpoint
CREATE TABLE `job_payment_records` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`service_type` text NOT NULL,
	`job_id` text NOT NULL,
	`payment_status` text NOT NULL,
	`reservation_transaction_id` text,
	`credits_charged` integer DEFAULT 0 NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `job_payment_records_user_idx` ON `job_payment_records` (`user_id`);--> statement-breakpoint
CREATE INDEX `job_payment_records_job_idx` ON `job_payment_records` (`job_id`);--> statement-breakpoint
CREATE INDEX `job_payment_records_service_idx` ON `job_payment_records` (`service_type`);--> statement-breakpoint
CREATE UNIQUE INDEX `job_payment_records_unique` ON `job_payment_records` (`service_type`,`job_id`);--> statement-breakpoint
CREATE TABLE `llm_cache_entries` (
	`cache_key` text PRIMARY KEY NOT NULL,
	`namespace` text NOT NULL,
	`payload` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`expires_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `llm_cache_namespace_idx` ON `llm_cache_entries` (`namespace`);--> statement-breakpoint
CREATE INDEX `llm_cache_expires_idx` ON `llm_cache_entries` (`expires_at`);--> statement-breakpoint
CREATE TABLE `message_attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`file_name` text NOT NULL,
	`file_size` integer NOT NULL,
	`mime_type` text NOT NULL,
	`storage_key` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`message_id`) REFERENCES `messages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `message_attachments_message_idx` ON `message_attachments` (`message_id`);--> statement-breakpoint
CREATE INDEX `message_attachments_storage_idx` ON `message_attachments` (`storage_key`);--> statement-breakpoint
CREATE TABLE `message_threads` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`caregiver_id` text NOT NULL,
	`relationship_id` text NOT NULL,
	`last_message_at` integer,
	`last_message_preview` text,
	`unread_count_patient` integer DEFAULT 0 NOT NULL,
	`unread_count_caregiver` integer DEFAULT 0 NOT NULL,
	`archived_by_patient` integer DEFAULT false NOT NULL,
	`archived_by_caregiver` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`caregiver_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`relationship_id`) REFERENCES `patient_caregivers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `message_threads_relationship_unique` ON `message_threads` (`relationship_id`);--> statement-breakpoint
CREATE INDEX `message_threads_patient_idx` ON `message_threads` (`patient_id`);--> statement-breakpoint
CREATE INDEX `message_threads_caregiver_idx` ON `message_threads` (`caregiver_id`);--> statement-breakpoint
CREATE INDEX `message_threads_last_message_idx` ON `message_threads` (`last_message_at`);--> statement-breakpoint
CREATE TABLE `messages` (
	`id` text PRIMARY KEY NOT NULL,
	`thread_id` text NOT NULL,
	`sender_id` text NOT NULL,
	`sender_role` text NOT NULL,
	`content` text NOT NULL,
	`content_type` text DEFAULT 'text/markdown' NOT NULL,
	`read_by_patient` integer DEFAULT false NOT NULL,
	`read_by_caregiver` integer DEFAULT false NOT NULL,
	`read_by_patient_at` integer,
	`read_by_caregiver_at` integer,
	`edited_at` integer,
	`deleted_at` integer,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`thread_id`) REFERENCES `message_threads`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `messages_thread_idx` ON `messages` (`thread_id`);--> statement-breakpoint
CREATE INDEX `messages_sender_idx` ON `messages` (`sender_id`);--> statement-breakpoint
CREATE INDEX `messages_created_idx` ON `messages` (`created_at`);--> statement-breakpoint
CREATE INDEX `messages_thread_created_composite` ON `messages` (`thread_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `messages_thread_deleted_composite` ON `messages` (`thread_id`,`deleted_at`);--> statement-breakpoint
CREATE TABLE `notification_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	`categories` text DEFAULT '{}' NOT NULL,
	`frequency` text DEFAULT 'daily' NOT NULL,
	`digest_time` text DEFAULT '09:00' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `notification_preferences_email_idx` ON `notification_preferences` (`email`);--> statement-breakpoint
CREATE INDEX `notification_preferences_enabled_idx` ON `notification_preferences` (`enabled`);--> statement-breakpoint
CREATE TABLE `patient_attention_events` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`caregiver_id` text,
	`reason` text NOT NULL,
	`severity` text DEFAULT 'medium' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`metadata` text,
	`detected_at` integer NOT NULL,
	`cleared_at` integer,
	`expires_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`caregiver_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `patient_attention_patient_status_idx` ON `patient_attention_events` (`patient_id`,`status`);--> statement-breakpoint
CREATE INDEX `patient_attention_reason_idx` ON `patient_attention_events` (`reason`);--> statement-breakpoint
CREATE INDEX `patient_attention_severity_idx` ON `patient_attention_events` (`severity`);--> statement-breakpoint
CREATE INDEX `patient_attention_updated_idx` ON `patient_attention_events` (`updated_at`);--> statement-breakpoint
CREATE TABLE `patient_caregivers` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`caregiver_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`relationship` text,
	`access_level` text DEFAULT 'view' NOT NULL,
	`role` text DEFAULT 'view' NOT NULL,
	`feature_flags` text,
	`invitation_expires_at` integer,
	`last_accessed_at` integer,
	`invited_by` text,
	`invited_at` integer NOT NULL,
	`accepted_at` integer,
	`revoked_at` integer,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`caregiver_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`invited_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_caregivers_unique` ON `patient_caregivers` (`patient_id`,`caregiver_id`);--> statement-breakpoint
CREATE INDEX `patient_caregivers_patient_idx` ON `patient_caregivers` (`patient_id`);--> statement-breakpoint
CREATE INDEX `patient_caregivers_caregiver_idx` ON `patient_caregivers` (`caregiver_id`);--> statement-breakpoint
CREATE INDEX `patient_caregivers_status_idx` ON `patient_caregivers` (`status`);--> statement-breakpoint
CREATE INDEX `patient_caregivers_role_idx` ON `patient_caregivers` (`role`);--> statement-breakpoint
CREATE INDEX `patient_caregivers_invite_exp_idx` ON `patient_caregivers` (`invitation_expires_at`);--> statement-breakpoint
CREATE TABLE `patient_consents` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`campaign_id` text NOT NULL,
	`consent_given` integer NOT NULL,
	`consent_date` integer NOT NULL,
	`consent_form_version` text,
	`payload_hash` text,
	`ip_address` text,
	`user_agent` text,
	`metadata` text,
	`revoked_at` integer,
	`revoke_reason` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_consents_unique` ON `patient_consents` (`patient_id`,`campaign_id`);--> statement-breakpoint
CREATE INDEX `patient_consents_status_idx` ON `patient_consents` (`consent_given`);--> statement-breakpoint
CREATE TABLE `patient_context_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`snapshot_level` text NOT NULL,
	`input_hash` text NOT NULL,
	`document_ids` text,
	`document_count` integer NOT NULL,
	`summary` text NOT NULL,
	`metadata` text,
	`token_count` integer,
	`generated_at` integer NOT NULL,
	`last_accessed_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_context_snapshot_unique` ON `patient_context_snapshots` (`patient_id`,`snapshot_level`,`input_hash`);--> statement-breakpoint
CREATE INDEX `patient_context_snapshot_accessed_idx` ON `patient_context_snapshots` (`last_accessed_at`);--> statement-breakpoint
CREATE TABLE `patient_profiles` (
	`patient_id` text PRIMARY KEY NOT NULL,
	`preferred_name` text,
	`preferred_language` text,
	`date_of_birth` text,
	`primary_diagnosis` text,
	`diagnosis_stage` text,
	`care_facility` text,
	`oncology_lead` text,
	`metadata` text,
	`care_plan_version` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `patient_profiles_dob_idx` ON `patient_profiles` (`date_of_birth`);--> statement-breakpoint
CREATE INDEX `patient_profiles_care_plan_idx` ON `patient_profiles` (`care_plan_version`);--> statement-breakpoint
CREATE TABLE `patient_self_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`recorded_at` text NOT NULL,
	`category` text NOT NULL,
	`symptom` text,
	`severity` text,
	`notes` text,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `patient_self_reports_patient_idx` ON `patient_self_reports` (`patient_id`);--> statement-breakpoint
CREATE INDEX `patient_self_reports_recorded_idx` ON `patient_self_reports` (`recorded_at`);--> statement-breakpoint
CREATE TABLE `payment_batch_items` (
	`id` text PRIMARY KEY NOT NULL,
	`batch_id` text NOT NULL,
	`ledger_entry_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`amount_cents` integer NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`error_code` text,
	`error_message` text,
	`metadata` text,
	`updated_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`batch_id`) REFERENCES `payment_batches`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`ledger_entry_id`) REFERENCES `reward_ledger_entries`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `payment_batch_items_batch_idx` ON `payment_batch_items` (`batch_id`);--> statement-breakpoint
CREATE INDEX `payment_batch_items_status_idx` ON `payment_batch_items` (`status`);--> statement-breakpoint
CREATE TABLE `payment_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`processor` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`submitted_by` text,
	`submitted_at` integer,
	`notes` text,
	`metadata` text,
	`retry_attempts` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`submitted_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `payment_batches_status_idx` ON `payment_batches` (`status`);--> statement-breakpoint
CREATE TABLE `payment_records` (
	`id` text PRIMARY KEY NOT NULL,
	`ledger_entry_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`campaign_id` text NOT NULL,
	`consent_id` text,
	`batch_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`payment_method` text,
	`processor` text,
	`amount_cents` integer NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`reference` text,
	`notes` text,
	`metadata` text,
	`processed_by` text,
	`processed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`ledger_entry_id`) REFERENCES `reward_ledger_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`consent_id`) REFERENCES `patient_consents`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`batch_id`) REFERENCES `payment_batches`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`processed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_records_ledger_unique` ON `payment_records` (`ledger_entry_id`);--> statement-breakpoint
CREATE INDEX `payment_records_patient_idx` ON `payment_records` (`patient_id`);--> statement-breakpoint
CREATE INDEX `payment_records_status_idx` ON `payment_records` (`status`);--> statement-breakpoint
CREATE TABLE `rateLimit` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text,
	`count` integer,
	`lastRequest` integer
);
--> statement-breakpoint
CREATE INDEX `rateLimit_key_idx` ON `rateLimit` (`key`);--> statement-breakpoint
CREATE INDEX `rateLimit_last_request_idx` ON `rateLimit` (`lastRequest`);--> statement-breakpoint
CREATE INDEX `rateLimit_count_idx` ON `rateLimit` (`count`);--> statement-breakpoint
CREATE TABLE `reminder_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`schedule_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`channel` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`scheduled_for` integer NOT NULL,
	`sent_at` integer,
	`payload` text,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`schedule_id`) REFERENCES `reminder_schedules`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reminder_deliveries_schedule_idx` ON `reminder_deliveries` (`schedule_id`);--> statement-breakpoint
CREATE INDEX `reminder_deliveries_status_idx` ON `reminder_deliveries` (`status`);--> statement-breakpoint
CREATE INDEX `reminder_deliveries_scheduled_idx` ON `reminder_deliveries` (`scheduled_for`);--> statement-breakpoint
CREATE TABLE `reminder_schedules` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`schedule_type` text NOT NULL,
	`cadence` text NOT NULL,
	`send_minutes` integer NOT NULL,
	`timezone` text DEFAULT 'UTC' NOT NULL,
	`channels` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`next_run_at` integer,
	`last_run_at` integer,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reminder_schedule_patient_type_unique` ON `reminder_schedules` (`patient_id`,`schedule_type`);--> statement-breakpoint
CREATE INDEX `reminder_schedule_next_run_idx` ON `reminder_schedules` (`next_run_at`);--> statement-breakpoint
CREATE INDEX `reminder_schedule_active_idx` ON `reminder_schedules` (`active`);--> statement-breakpoint
CREATE TABLE `reward_ledger_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`campaign_id` text NOT NULL,
	`consent_id` text NOT NULL,
	`entry_type` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`amount_cents` integer NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`reference` text,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`consent_id`) REFERENCES `patient_consents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reward_ledger_patient_idx` ON `reward_ledger_entries` (`patient_id`);--> statement-breakpoint
CREATE INDEX `reward_ledger_campaign_idx` ON `reward_ledger_entries` (`campaign_id`);--> statement-breakpoint
CREATE INDEX `reward_ledger_status_idx` ON `reward_ledger_entries` (`status`);--> statement-breakpoint
CREATE TABLE `second_opinion_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`analysis_run_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`guideline_id` text NOT NULL,
	`context_hash` text NOT NULL,
	`question_hash` text DEFAULT 'default' NOT NULL,
	`language` text DEFAULT 'en' NOT NULL,
	`questions` text,
	`report` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`current_stage` text DEFAULT 'initializing',
	`model` text NOT NULL,
	`latency_ms` integer DEFAULT 0 NOT NULL,
	`metadata` text,
	`generated_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`analysis_run_id`) REFERENCES `guideline_analysis_runs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `second_opinion_unique` ON `second_opinion_reports` (`patient_id`,`guideline_id`,`context_hash`,`question_hash`,`language`);--> statement-breakpoint
CREATE INDEX `second_opinion_patient_idx` ON `second_opinion_reports` (`patient_id`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expiresAt` integer NOT NULL,
	`token` text NOT NULL,
	`ipAddress` text,
	`userAgent` text,
	`userId` text NOT NULL,
	`impersonatedBy` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "session_expires_after_created" CHECK("session"."expiresAt" >= "session"."createdAt")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`userId`);--> statement-breakpoint
CREATE INDEX `session_token_idx` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_expires_at_idx` ON `session` (`expiresAt`);--> statement-breakpoint
CREATE TABLE `stripe_checkout_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`stripe_customer_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`credits_purchased` integer NOT NULL,
	`amount_cents` integer NOT NULL,
	`currency` text DEFAULT 'usd' NOT NULL,
	`payment_intent_id` text,
	`metadata` text,
	`expires_at` integer NOT NULL,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `stripe_checkout_sessions_user_idx` ON `stripe_checkout_sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `stripe_checkout_sessions_status_idx` ON `stripe_checkout_sessions` (`status`);--> statement-breakpoint
CREATE TABLE `stripe_customers` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`stripe_customer_id` text NOT NULL,
	`email` text NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stripe_customers_user_id_unique` ON `stripe_customers` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `stripe_customers_stripe_customer_id_unique` ON `stripe_customers` (`stripe_customer_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `stripe_customers_user_idx` ON `stripe_customers` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `stripe_customers_stripe_idx` ON `stripe_customers` (`stripe_customer_id`);--> statement-breakpoint
CREATE TABLE `support_audit_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text,
	`action` text NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `support_audit_patient_idx` ON `support_audit_entries` (`patient_id`);--> statement-breakpoint
CREATE INDEX `support_audit_actor_idx` ON `support_audit_entries` (`actor_id`);--> statement-breakpoint
CREATE INDEX `support_audit_resource_idx` ON `support_audit_entries` (`resource_type`,`resource_id`);--> statement-breakpoint
CREATE TABLE `task_activity_log` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`action` text NOT NULL,
	`field_changed` text,
	`old_value` text,
	`new_value` text,
	`metadata` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `todo`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `task_activity_task_idx` ON `task_activity_log` (`task_id`);--> statement-breakpoint
CREATE INDEX `task_activity_patient_idx` ON `task_activity_log` (`patient_id`);--> statement-breakpoint
CREATE INDEX `task_activity_actor_idx` ON `task_activity_log` (`actor_id`);--> statement-breakpoint
CREATE INDEX `task_activity_created_idx` ON `task_activity_log` (`created_at`);--> statement-breakpoint
CREATE TABLE `task_attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`uploaded_by` text NOT NULL,
	`file_name` text NOT NULL,
	`file_size` integer NOT NULL,
	`mime_type` text NOT NULL,
	`storage_key` text NOT NULL,
	`description` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `todo`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `task_attachments_task_idx` ON `task_attachments` (`task_id`);--> statement-breakpoint
CREATE INDEX `task_attachments_patient_idx` ON `task_attachments` (`patient_id`);--> statement-breakpoint
CREATE INDEX `task_attachments_storage_idx` ON `task_attachments` (`storage_key`);--> statement-breakpoint
CREATE TABLE `timeline_events` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`document_id` text,
	`source_job_id` text,
	`event_type` text NOT NULL,
	`event_date` text NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`source_job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `timeline_events_patient_idx` ON `timeline_events` (`patient_id`);--> statement-breakpoint
CREATE INDEX `timeline_events_type_idx` ON `timeline_events` (`event_type`);--> statement-breakpoint
CREATE INDEX `timeline_events_date_idx` ON `timeline_events` (`event_date`);--> statement-breakpoint
CREATE TABLE `todo` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`user_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`created_by` text NOT NULL,
	`completed` integer DEFAULT false NOT NULL,
	`due_date` integer,
	`priority` text DEFAULT 'normal' NOT NULL,
	`column` text DEFAULT 'todo' NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`assignee_id` text,
	`category` text DEFAULT 'other' NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignee_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `todo_user_idx` ON `todo` (`user_id`);--> statement-breakpoint
CREATE INDEX `todo_patient_idx` ON `todo` (`patient_id`);--> statement-breakpoint
CREATE INDEX `todo_due_date_idx` ON `todo` (`due_date`);--> statement-breakpoint
CREATE INDEX `todo_priority_idx` ON `todo` (`priority`);--> statement-breakpoint
CREATE INDEX `todo_completed_idx` ON `todo` (`completed`);--> statement-breakpoint
CREATE INDEX `todo_column_idx` ON `todo` (`column`);--> statement-breakpoint
CREATE INDEX `todo_patient_deleted_composite` ON `todo` (`patient_id`,`deleted_at`);--> statement-breakpoint
CREATE INDEX `todo_patient_completed_composite` ON `todo` (`patient_id`,`completed`);--> statement-breakpoint
CREATE INDEX `todo_patient_due_composite` ON `todo` (`patient_id`,`due_date`);--> statement-breakpoint
CREATE TABLE `trial_matching_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`requested_by` text NOT NULL,
	`snapshot_id` text,
	`context_hash` text NOT NULL,
	`assessment_limit` integer DEFAULT 5 NOT NULL,
	`match_count` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`trace_id` text,
	`queued_at` integer,
	`started_at` integer,
	`completed_at` integer,
	`last_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `trial_matching_jobs_patient_idx` ON `trial_matching_jobs` (`patient_id`);--> statement-breakpoint
CREATE INDEX `trial_matching_jobs_status_idx` ON `trial_matching_jobs` (`status`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`emailVerified` integer NOT NULL,
	`image` text,
	`role` text NOT NULL,
	`banned` integer DEFAULT false NOT NULL,
	`banReason` text,
	`banExpires` integer,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	CONSTRAINT "user_email_format_check" CHECK(
        instr("user"."email", '@') > 1
        AND instr(substr("user"."email", instr("user"."email", '@') + 1), '.') > 1
      )
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE INDEX `user_email_idx` ON `user` (`email`);--> statement-breakpoint
CREATE INDEX `user_role_idx` ON `user` (`role`);--> statement-breakpoint
CREATE TABLE `user_guideline_selections` (
	`patient_id` text PRIMARY KEY NOT NULL,
	`selected_guideline_id` text,
	`selected_at` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `user_guideline_selection_patient_idx` ON `user_guideline_selections` (`patient_id`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expiresAt` integer NOT NULL,
	`createdAt` integer,
	`updatedAt` integer
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);