CREATE TABLE `trial_criterion_review_batch_publications` (
	`id` text PRIMARY KEY NOT NULL,
	`assessment_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`candidate_id` text NOT NULL,
	`expected_event_count` integer NOT NULL,
	`event_digest` text NOT NULL,
	`reassessment_queued_at` integer,
	`published_at` integer NOT NULL,
	FOREIGN KEY (`assessment_id`) REFERENCES `trial_candidate_assessments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `trial_criterion_review_batch_assessment_idx` ON `trial_criterion_review_batch_publications` (`assessment_id`,`published_at`);--> statement-breakpoint
CREATE INDEX `trial_criterion_review_batch_patient_idx` ON `trial_criterion_review_batch_publications` (`patient_id`);--> statement-breakpoint
CREATE TABLE `trial_criterion_review_events` (
	`id` text PRIMARY KEY NOT NULL,
	`batch_id` text NOT NULL,
	`assessment_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`candidate_id` text NOT NULL,
	`criterion_id` text NOT NULL,
	`decision` text NOT NULL,
	`original_state` text NOT NULL,
	`replacement_state` text,
	`reason` text NOT NULL,
	`registry_digest` text NOT NULL,
	`patient_manifest_digest` text NOT NULL,
	`prior_event_id` text,
	`reviewer_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`assessment_id`) REFERENCES `trial_candidate_assessments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reviewer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_criterion_review_patient_key_unique` ON `trial_criterion_review_events` (`patient_id`,`idempotency_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_criterion_review_batch_criterion_unique` ON `trial_criterion_review_events` (`batch_id`,`criterion_id`);--> statement-breakpoint
CREATE INDEX `trial_criterion_review_lineage_idx` ON `trial_criterion_review_events` (`patient_id`,`candidate_id`,`criterion_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `eligibility_assessment_state` text;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `eligibility_assessed_criteria` integer;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `eligibility_total_criteria` integer;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `automatic_supported_count` integer;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `automatic_possible_exclusion_count` integer;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `automatic_unknown_count` integer;
