ALTER TABLE `trial_candidate_assessment_discovery_decisions` ADD `study_scope` text;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_discovery_decisions` ADD `scope_reasons_json` text;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_discovery_decisions` ADD `scope_policy_version` text;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_discovery_decisions` ADD `registry_evidence_refs_json` text;--> statement-breakpoint
CREATE TABLE `patient_evidence_review_events` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`assessment_id` text NOT NULL,
	`evidence_id` text NOT NULL,
	`source_id` text NOT NULL,
	`source_digest` text NOT NULL,
	`decision` text NOT NULL,
	`reason` text NOT NULL,
	`replacement_kind` text,
	`replacement_value` text,
	`prior_event_id` text,
	`idempotency_key` text NOT NULL,
	`reviewed_by` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assessment_id`) REFERENCES `trial_candidate_assessments`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE UNIQUE INDEX `patient_evidence_review_patient_key_unique` ON `patient_evidence_review_events` (`patient_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `patient_evidence_review_source_idx` ON `patient_evidence_review_events` (`patient_id`,`source_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `patient_evidence_review_assessment_idx` ON `patient_evidence_review_events` (`assessment_id`);--> statement-breakpoint
CREATE TRIGGER `patient_evidence_review_events_no_update`
BEFORE UPDATE ON `patient_evidence_review_events`
BEGIN SELECT RAISE(ABORT, 'patient evidence review events are immutable'); END;
