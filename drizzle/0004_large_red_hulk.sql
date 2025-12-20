CREATE TABLE `molecular_tumor_board_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`pathology_document_id` text NOT NULL,
	`genomics_document_id` text NOT NULL,
	`input_hash` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`agent` text NOT NULL,
	`language` text DEFAULT 'en' NOT NULL,
	`prompt_version` integer DEFAULT 1 NOT NULL,
	`report_markdown` text,
	`last_error` text,
	`metadata` text,
	`started_at` integer,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `molecular_tumor_board_reports_patient_idx` ON `molecular_tumor_board_reports` (`patient_id`);--> statement-breakpoint
CREATE INDEX `molecular_tumor_board_reports_status_idx` ON `molecular_tumor_board_reports` (`status`);--> statement-breakpoint
CREATE INDEX `molecular_tumor_board_reports_hash_idx` ON `molecular_tumor_board_reports` (`input_hash`);--> statement-breakpoint
DROP INDEX `guideline_analysis_unique`;--> statement-breakpoint
CREATE UNIQUE INDEX `guideline_analysis_unique` ON `guideline_analysis_runs` (`patient_id`,`guideline_id`,`context_hash`,`language`);
