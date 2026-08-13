CREATE TABLE `trial_candidate_assessments` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`snapshot_id` text NOT NULL,
	`contract_version` text NOT NULL,
	`lifecycle` text NOT NULL,
	`payload` text NOT NULL,
	`payload_digest` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `trial_candidate_assessments_patient_idx` ON `trial_candidate_assessments` (`patient_id`);--> statement-breakpoint
CREATE INDEX `trial_candidate_assessments_snapshot_idx` ON `trial_candidate_assessments` (`snapshot_id`);--> statement-breakpoint
CREATE INDEX `trial_candidate_assessments_lifecycle_idx` ON `trial_candidate_assessments` (`lifecycle`);--> statement-breakpoint
CREATE TABLE `trial_candidate_review_dispositions` (
	`id` text PRIMARY KEY NOT NULL,
	`idempotency_key` text NOT NULL,
	`assessment_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`actor_role` text NOT NULL,
	`candidate_id` text,
	`disposition` text NOT NULL,
	`reason` text NOT NULL,
	`prior_event_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`assessment_id`) REFERENCES `trial_candidate_assessments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_candidate_review_dispositions_idempotency_key_unique` ON `trial_candidate_review_dispositions` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `trial_candidate_dispositions_assessment_idx` ON `trial_candidate_review_dispositions` (`assessment_id`);--> statement-breakpoint
CREATE INDEX `trial_candidate_dispositions_patient_idx` ON `trial_candidate_review_dispositions` (`patient_id`);
--> statement-breakpoint
CREATE TRIGGER `trial_candidate_assessments_no_update`
BEFORE UPDATE ON `trial_candidate_assessments`
BEGIN SELECT RAISE(ABORT, 'trial candidate assessments are immutable'); END;
--> statement-breakpoint
CREATE TRIGGER `trial_candidate_dispositions_no_update`
BEFORE UPDATE ON `trial_candidate_review_dispositions`
BEGIN SELECT RAISE(ABORT, 'review dispositions are append-only'); END;
