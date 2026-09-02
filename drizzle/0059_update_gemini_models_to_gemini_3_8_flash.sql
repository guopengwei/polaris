-- Update the deep-search default while preserving existing model provenance.
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_deep_search_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`patient_snapshot_id` text,
	`user_query` text NOT NULL,
	`prompt_version` integer DEFAULT 1 NOT NULL,
	`schema_version` integer DEFAULT 1 NOT NULL,
	`generation_key` text,
	`status` text DEFAULT 'queued' NOT NULL,
	`total_rounds` integer DEFAULT 3 NOT NULL,
	`current_round` integer DEFAULT 0 NOT NULL,
	`biomarker_context` text,
	`full_report` text,
	`report_manifest` text,
	`pdf_key` text,
	`citation_count` integer DEFAULT 0 NOT NULL,
	`model` text DEFAULT 'gemini-3.8-flash' NOT NULL,
	`metadata` text,
	`started_at` integer,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
INSERT INTO `__new_deep_search_reports`("id", "patient_id", "patient_snapshot_id", "user_query", "prompt_version", "schema_version", "generation_key", "status", "total_rounds", "current_round", "biomarker_context", "full_report", "report_manifest", "pdf_key", "citation_count", "model", "metadata", "started_at", "completed_at", "created_at", "updated_at") SELECT "id", "patient_id", "patient_snapshot_id", "user_query", "prompt_version", "schema_version", "generation_key", "status", "total_rounds", "current_round", "biomarker_context", "full_report", "report_manifest", "pdf_key", "citation_count", "model", "metadata", "started_at", "completed_at", "created_at", "updated_at" FROM `deep_search_reports`;--> statement-breakpoint
DROP TABLE `deep_search_reports`;--> statement-breakpoint
ALTER TABLE `__new_deep_search_reports` RENAME TO `deep_search_reports`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `deep_search_reports_patient_idx` ON `deep_search_reports` (`patient_id`);--> statement-breakpoint
CREATE INDEX `deep_search_reports_status_idx` ON `deep_search_reports` (`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `deep_search_reports_generation_key_unique` ON `deep_search_reports` (`generation_key`) WHERE "deep_search_reports"."generation_key" IS NOT NULL;
