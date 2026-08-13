CREATE TABLE `analysis_report_upgrade_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`engine` text NOT NULL,
	`legacy_artifact_id` text NOT NULL,
	`target_prompt_version` integer NOT NULL,
	`target_schema_version` integer NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`job_id` text,
	`payment_record_id` text,
	`last_error` text,
	`consumed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`payment_record_id`) REFERENCES `job_payment_records`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_report_upgrade_grants_version_unique` ON `analysis_report_upgrade_grants` (`engine`,`legacy_artifact_id`,`target_prompt_version`,`target_schema_version`);--> statement-breakpoint
CREATE INDEX `analysis_report_upgrade_grants_patient_status_idx` ON `analysis_report_upgrade_grants` (`patient_id`,`status`);--> statement-breakpoint
CREATE INDEX `analysis_report_upgrade_grants_job_idx` ON `analysis_report_upgrade_grants` (`job_id`);--> statement-breakpoint
DROP INDEX `clinical_trial_matches_patient_nct_unique`;--> statement-breakpoint
ALTER TABLE `clinical_trial_matches` ADD `criteria_assessments` text;--> statement-breakpoint
ALTER TABLE `clinical_trial_matches` ADD `score_breakdown` text;--> statement-breakpoint
ALTER TABLE `clinical_trial_matches` ADD `registry_updated_at` integer;--> statement-breakpoint
ALTER TABLE `clinical_trial_matches` ADD `prompt_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `clinical_trial_matches` ADD `schema_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `clinical_trial_matches_patient_nct_context_version_unique` ON `clinical_trial_matches` (`patient_id`,`nct_id`,`context_hash`,`prompt_version`,`schema_version`);--> statement-breakpoint
CREATE UNIQUE INDEX `clinical_trial_matches_legacy_patient_nct_version_unique` ON `clinical_trial_matches` (`patient_id`,`nct_id`,`prompt_version`,`schema_version`) WHERE `context_hash` IS NULL;--> statement-breakpoint
DROP INDEX `trial_matching_jobs_active_patient_unique`;--> statement-breakpoint
ALTER TABLE `trial_matching_jobs` ADD `prompt_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `trial_matching_jobs` ADD `schema_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `trial_matching_jobs` ADD `generation_key` text;--> statement-breakpoint
ALTER TABLE `trial_matching_jobs` ADD `report_manifest` text;--> statement-breakpoint
ALTER TABLE `trial_matching_jobs` ADD `language` text DEFAULT 'en' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `trial_matching_jobs_active_patient_version_unique` ON `trial_matching_jobs` (`patient_id`,`prompt_version`,`schema_version`) WHERE "trial_matching_jobs"."status" in ('pending', 'queued', 'processing');--> statement-breakpoint
CREATE UNIQUE INDEX `trial_matching_jobs_generation_key_unique` ON `trial_matching_jobs` (`generation_key`) WHERE "trial_matching_jobs"."generation_key" IS NOT NULL;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_trial_search_pdfs` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`context_hash` text NOT NULL,
	`prompt_version` integer DEFAULT 1 NOT NULL,
	`schema_version` integer DEFAULT 1 NOT NULL,
	`pdf_key` text NOT NULL,
	`match_count` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
INSERT INTO `__new_trial_search_pdfs` (`id`, `patient_id`, `context_hash`, `pdf_key`, `match_count`, `created_at`) SELECT `id`, `patient_id`, `context_hash`, `pdf_key`, `match_count`, `created_at` FROM `trial_search_pdfs`;--> statement-breakpoint
DROP TABLE `trial_search_pdfs`;--> statement-breakpoint
ALTER TABLE `__new_trial_search_pdfs` RENAME TO `trial_search_pdfs`;--> statement-breakpoint
CREATE INDEX `trial_search_pdfs_patient_idx` ON `trial_search_pdfs` (`patient_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_search_pdfs_patient_context_unique` ON `trial_search_pdfs` (`patient_id`,`context_hash`,`prompt_version`,`schema_version`);--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
DROP INDEX `guideline_analysis_unique`;--> statement-breakpoint
ALTER TABLE `guideline_analysis_runs` ADD `prompt_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `guideline_analysis_runs` ADD `schema_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `guideline_analysis_runs` ADD `generation_key` text;--> statement-breakpoint
ALTER TABLE `guideline_analysis_runs` ADD `report_manifest` text;--> statement-breakpoint
CREATE UNIQUE INDEX `guideline_analysis_generation_key_unique` ON `guideline_analysis_runs` (`generation_key`) WHERE "guideline_analysis_runs"."generation_key" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `guideline_analysis_unique` ON `guideline_analysis_runs` (`patient_id`,`guideline_id`,`context_hash`,`language`,`audience`,`prompt_version`,`schema_version`);--> statement-breakpoint
DROP INDEX `second_opinion_unique`;--> statement-breakpoint
ALTER TABLE `second_opinion_reports` ADD `prompt_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `second_opinion_reports` ADD `schema_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `second_opinion_reports` ADD `generation_key` text;--> statement-breakpoint
ALTER TABLE `second_opinion_reports` ADD `report_manifest` text;--> statement-breakpoint
CREATE UNIQUE INDEX `second_opinion_generation_key_unique` ON `second_opinion_reports` (`generation_key`) WHERE "second_opinion_reports"."generation_key" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `second_opinion_unique` ON `second_opinion_reports` (`patient_id`,`guideline_id`,`context_hash`,`question_hash`,`language`,`prompt_version`,`schema_version`);--> statement-breakpoint
ALTER TABLE `deep_search_reports` ADD `prompt_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `deep_search_reports` ADD `schema_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `deep_search_reports` ADD `generation_key` text;--> statement-breakpoint
ALTER TABLE `deep_search_reports` ADD `report_manifest` text;--> statement-breakpoint
CREATE UNIQUE INDEX `deep_search_reports_generation_key_unique` ON `deep_search_reports` (`generation_key`) WHERE "deep_search_reports"."generation_key" IS NOT NULL;--> statement-breakpoint
ALTER TABLE `guideline_jobs` ADD `prompt_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `guideline_jobs` ADD `schema_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `guideline_jobs` ADD `generation_key` text;--> statement-breakpoint
CREATE UNIQUE INDEX `guideline_jobs_generation_key_unique` ON `guideline_jobs` (`generation_key`) WHERE "guideline_jobs"."generation_key" IS NOT NULL;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `prompt_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `schema_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `molecular_tumor_board_reports` ADD `schema_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `molecular_tumor_board_reports` ADD `generation_key` text;--> statement-breakpoint
ALTER TABLE `molecular_tumor_board_reports` ADD `report_manifest` text;--> statement-breakpoint
CREATE UNIQUE INDEX `molecular_tumor_board_reports_generation_key_unique` ON `molecular_tumor_board_reports` (`generation_key`) WHERE "molecular_tumor_board_reports"."generation_key" IS NOT NULL;
