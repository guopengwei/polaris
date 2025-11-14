-- Migration: Update document_id foreign keys to CASCADE DELETE
-- This ensures timeline events, biomarkers, and research requests are deleted when documents are deleted

PRAGMA foreign_keys=OFF;
--> statement-breakpoint

-- Recreate timeline_events with CASCADE DELETE on document_id
CREATE TABLE `timeline_events_new` (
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
INSERT INTO `timeline_events_new` SELECT * FROM `timeline_events`;
--> statement-breakpoint
DROP TABLE `timeline_events`;
--> statement-breakpoint
ALTER TABLE `timeline_events_new` RENAME TO `timeline_events`;
--> statement-breakpoint
CREATE INDEX `timeline_events_patient_idx` ON `timeline_events` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `timeline_events_type_idx` ON `timeline_events` (`event_type`);
--> statement-breakpoint
CREATE INDEX `timeline_events_date_idx` ON `timeline_events` (`event_date`);
--> statement-breakpoint

-- Recreate biomarker_results with CASCADE DELETE on document_id
CREATE TABLE `biomarker_results_new` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`document_id` text,
	`source_job_id` text,
	`biomarker` text NOT NULL,
	`value` real NOT NULL,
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
INSERT INTO `biomarker_results_new` SELECT * FROM `biomarker_results`;
--> statement-breakpoint
DROP TABLE `biomarker_results`;
--> statement-breakpoint
ALTER TABLE `biomarker_results_new` RENAME TO `biomarker_results`;
--> statement-breakpoint
CREATE INDEX `biomarker_results_patient_idx` ON `biomarker_results` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `biomarker_results_name_idx` ON `biomarker_results` (`biomarker`);
--> statement-breakpoint
CREATE INDEX `biomarker_results_observed_idx` ON `biomarker_results` (`observed_at`);
--> statement-breakpoint

-- Recreate deep_research_requests with CASCADE DELETE on document_id
CREATE TABLE `deep_research_requests_new` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`requested_by` text NOT NULL,
	`document_id` text,
	`topic` text,
	`status` text DEFAULT 'queued' NOT NULL,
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
INSERT INTO `deep_research_requests_new` SELECT * FROM `deep_research_requests`;
--> statement-breakpoint
DROP TABLE `deep_research_requests`;
--> statement-breakpoint
ALTER TABLE `deep_research_requests_new` RENAME TO `deep_research_requests`;
--> statement-breakpoint
CREATE INDEX `deep_research_requests_patient_idx` ON `deep_research_requests` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `deep_research_requests_status_idx` ON `deep_research_requests` (`status`);
--> statement-breakpoint

PRAGMA foreign_keys=ON;
