CREATE TABLE `patient_condition_decisions` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`label` text NOT NULL,
	`provenance` text NOT NULL,
	`source_document_id` text,
	`source_job_id` text,
	`reviewer_authority` text NOT NULL,
	`actor_id` text NOT NULL,
	`supersedes_decision_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `patient_resolution_commands`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `patient_condition_decision_history` ON `patient_condition_decisions` (`patient_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `patient_resolution_commands` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`issue_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`reviewer_authority` text NOT NULL,
	`decision` text NOT NULL,
	`evidence_references` text NOT NULL,
	`source_revision` integer NOT NULL,
	`source_fingerprint` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`command_hash` text NOT NULL,
	`command_kind` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_resolution_idempotency` ON `patient_resolution_commands` (`patient_id`,`idempotency_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `patient_resolution_revision` ON `patient_resolution_commands` (`issue_id`,`source_revision`) WHERE "patient_resolution_commands"."command_kind" <> 'draft';--> statement-breakpoint
CREATE INDEX `patient_resolution_retry_window` ON `patient_resolution_commands` (`patient_id`,`command_kind`,`created_at`);--> statement-breakpoint
CREATE TABLE `patient_resolution_phases` (
	`id` text PRIMARY KEY NOT NULL,
	`command_id` text NOT NULL,
	`phase` text NOT NULL,
	`snapshot_id` text,
	`refresh_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`command_id`) REFERENCES `patient_resolution_commands`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_resolution_phase_once` ON `patient_resolution_phases` (`command_id`,`phase`);--> statement-breakpoint
ALTER TABLE `clinical_review_tasks` ADD `reason_code` text;--> statement-breakpoint
ALTER TABLE `clinical_review_tasks` ADD `source_document_id` text;--> statement-breakpoint
ALTER TABLE `clinical_review_tasks` ADD `reviewer_authority` text;--> statement-breakpoint
ALTER TABLE `clinical_review_tasks` ADD `supersedes_task_id` text;--> statement-breakpoint
CREATE TRIGGER patient_resolution_commands_no_update BEFORE UPDATE ON patient_resolution_commands BEGIN SELECT RAISE(ABORT, 'resolution_commands_append_only'); END;
--> statement-breakpoint
CREATE TRIGGER patient_resolution_commands_no_delete BEFORE DELETE ON patient_resolution_commands BEGIN SELECT RAISE(ABORT, 'resolution_commands_append_only'); END;
--> statement-breakpoint
CREATE TRIGGER patient_resolution_phases_no_update BEFORE UPDATE ON patient_resolution_phases BEGIN SELECT RAISE(ABORT, 'resolution_phases_append_only'); END;
--> statement-breakpoint
CREATE TRIGGER patient_resolution_phases_no_delete BEFORE DELETE ON patient_resolution_phases BEGIN SELECT RAISE(ABORT, 'resolution_phases_append_only'); END;
