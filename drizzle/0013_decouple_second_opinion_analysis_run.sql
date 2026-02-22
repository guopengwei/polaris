PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_second_opinion_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`analysis_run_id` text,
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
	FOREIGN KEY (`analysis_run_id`) REFERENCES `guideline_analysis_runs`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_second_opinion_reports`(
	"id",
	"analysis_run_id",
	"patient_id",
	"guideline_id",
	"context_hash",
	"question_hash",
	"language",
	"questions",
	"report",
	"status",
	"current_stage",
	"model",
	"latency_ms",
	"metadata",
	"generated_at",
	"created_at",
	"updated_at"
) SELECT
	"id",
	"analysis_run_id",
	"patient_id",
	"guideline_id",
	"context_hash",
	"question_hash",
	"language",
	"questions",
	"report",
	"status",
	"current_stage",
	"model",
	"latency_ms",
	"metadata",
	"generated_at",
	"created_at",
	"updated_at"
FROM `second_opinion_reports`;--> statement-breakpoint
DROP TABLE `second_opinion_reports`;--> statement-breakpoint
ALTER TABLE `__new_second_opinion_reports` RENAME TO `second_opinion_reports`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `second_opinion_unique` ON `second_opinion_reports` (`patient_id`,`guideline_id`,`context_hash`,`question_hash`,`language`);--> statement-breakpoint
CREATE INDEX `second_opinion_patient_idx` ON `second_opinion_reports` (`patient_id`);
