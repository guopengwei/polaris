ALTER TABLE `trial_match_assessment_batches` ADD `attempts` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `trial_match_assessment_batches` ADD `lease_token` text;--> statement-breakpoint
ALTER TABLE `trial_match_assessment_batches` ADD `lease_expires_at` integer;--> statement-breakpoint
ALTER TABLE `trial_match_assessment_batches` ADD `next_retry_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `trial_match_assessment_batches` ADD `failure_code` text;--> statement-breakpoint
ALTER TABLE `trial_match_assessment_batches` ADD `result_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `trial_match_assessment_batches` ADD `duration_ms` integer;