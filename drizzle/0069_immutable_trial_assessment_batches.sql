CREATE TABLE `trial_match_assessment_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`batch_index` integer NOT NULL,
	`input_artifact_key` text NOT NULL,
	`input_sha256` text NOT NULL,
	`input_size_bytes` integer NOT NULL,
	`result_artifact_key` text,
	`result_sha256` text,
	`result_size_bytes` integer,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `trial_match_manifests`(`job_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_match_assessment_batches_job_index_unique` ON `trial_match_assessment_batches` (`job_id`,`batch_index`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_match_assessment_batches_input_key_unique` ON `trial_match_assessment_batches` (`input_artifact_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_match_assessment_batches_result_key_unique` ON `trial_match_assessment_batches` (`result_artifact_key`);--> statement-breakpoint
CREATE INDEX `trial_match_assessment_batches_status_idx` ON `trial_match_assessment_batches` (`job_id`,`status`);--> statement-breakpoint
CREATE TABLE `trial_match_manifests` (
	`job_id` text PRIMARY KEY NOT NULL,
	`schema_version` integer DEFAULT 1 NOT NULL,
	`search_artifact_key` text NOT NULL,
	`search_sha256` text NOT NULL,
	`search_size_bytes` integer NOT NULL,
	`current_batch_index` integer DEFAULT 0 NOT NULL,
	`total_batches` integer NOT NULL,
	`status` text DEFAULT 'ready' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_match_manifests_search_key_unique` ON `trial_match_manifests` (`search_artifact_key`);--> statement-breakpoint
CREATE INDEX `trial_match_manifests_status_idx` ON `trial_match_manifests` (`status`,`updated_at`);