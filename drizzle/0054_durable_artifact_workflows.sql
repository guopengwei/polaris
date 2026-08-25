CREATE TABLE `artifact_deletion_items` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`artifact_type` text NOT NULL,
	`artifact_key` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`completed_at` integer,
	FOREIGN KEY (`job_id`) REFERENCES `artifact_deletion_jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `artifact_deletion_items_job_key_unique` ON `artifact_deletion_items` (`job_id`,`artifact_key`);--> statement-breakpoint
CREATE INDEX `artifact_deletion_items_job_status_idx` ON `artifact_deletion_items` (`job_id`,`status`);--> statement-breakpoint
CREATE TABLE `artifact_deletion_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`source_type` text NOT NULL,
	`source_id` text NOT NULL,
	`status` text DEFAULT 'preparing' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_attempt_at` integer,
	`last_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`completed_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `artifact_deletion_jobs_source_unique` ON `artifact_deletion_jobs` (`source_type`,`source_id`);--> statement-breakpoint
CREATE INDEX `artifact_deletion_jobs_status_retry_idx` ON `artifact_deletion_jobs` (`status`,`next_attempt_at`);--> statement-breakpoint
CREATE TABLE `trial_match_checkpoints` (
	`job_id` text PRIMARY KEY NOT NULL,
	`phase` text NOT NULL,
	`cursor` integer DEFAULT 0 NOT NULL,
	`schema_version` integer NOT NULL,
	`artifact_key` text NOT NULL,
	`sha256` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`status` text DEFAULT 'ready' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_match_checkpoints_artifact_key_unique` ON `trial_match_checkpoints` (`artifact_key`);--> statement-breakpoint
CREATE INDEX `trial_match_checkpoints_status_updated_idx` ON `trial_match_checkpoints` (`status`,`updated_at`);