CREATE TABLE `run_all_child_dependencies` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`child_job_id` text NOT NULL,
	`prerequisite_child_job_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`run_id`) REFERENCES `run_all_runs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`child_job_id`) REFERENCES `run_all_child_jobs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`prerequisite_child_job_id`) REFERENCES `run_all_child_jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `run_all_child_dependencies_run_idx` ON `run_all_child_dependencies` (`run_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `run_all_child_dependencies_edge_unique` ON `run_all_child_dependencies` (`child_job_id`,`prerequisite_child_job_id`);--> statement-breakpoint
CREATE TABLE `run_all_events` (
	`event_id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`child_job_id` text,
	`job_id` text,
	`worker` text NOT NULL,
	`from_state` text,
	`to_state` text NOT NULL,
	`phase` text,
	`attempt` integer,
	`maximum_attempts` integer,
	`next_retry_at` integer,
	`result_reference` text,
	`sanitized_error_code` text,
	`source` text DEFAULT 'worker' NOT NULL,
	`occurred_at` integer NOT NULL,
	`accepted_at` integer NOT NULL,
	FOREIGN KEY (`run_id`) REFERENCES `run_all_runs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`child_job_id`) REFERENCES `run_all_child_jobs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `run_all_events_run_occurred_idx` ON `run_all_events` (`run_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `run_all_events_job_idx` ON `run_all_events` (`job_id`);--> statement-breakpoint
ALTER TABLE `run_all_child_jobs` ADD `execution_attempt` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `run_all_child_jobs` ADD `max_execution_attempts` integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE `run_all_child_jobs` ADD `sanitized_error_code` text;--> statement-breakpoint
ALTER TABLE `run_all_child_jobs` ADD `result_reference` text;--> statement-breakpoint
ALTER TABLE `run_all_runs` ADD `orchestration_version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `run_all_runs` ADD `patient_snapshot_id` text;--> statement-breakpoint
ALTER TABLE `run_all_runs` ADD `patient_snapshot_hash` text;--> statement-breakpoint
ALTER TABLE `run_all_runs` ADD `condition_key` text;--> statement-breakpoint
ALTER TABLE `run_all_runs` ADD `condition_label` text;--> statement-breakpoint
ALTER TABLE `run_all_runs` ADD `revision` integer DEFAULT 0 NOT NULL;