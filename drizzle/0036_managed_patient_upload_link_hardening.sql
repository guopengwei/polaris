CREATE TABLE `patient_document_upload_submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`upload_link_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`billing_user_id` text,
	`principal_type` text DEFAULT 'anonymous_upload_link' NOT NULL,
	`agreement_version` text NOT NULL,
	`agreement_accepted_at` integer NOT NULL,
	`agreement_accepted_ip` text,
	`agreement_accepted_user_agent` text,
	`byte_count` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`document_id` text,
	`failure_code` text,
	`claimed_at` integer,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`upload_link_id`) REFERENCES `patient_document_upload_links`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`billing_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `patient_document_upload_submissions_link_idx` ON `patient_document_upload_submissions` (`upload_link_id`);--> statement-breakpoint
CREATE INDEX `patient_document_upload_submissions_status_idx` ON `patient_document_upload_submissions` (`status`);--> statement-breakpoint
CREATE INDEX `patient_document_upload_submissions_document_idx` ON `patient_document_upload_submissions` (`document_id`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_document_upload_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`billing_user_id` text,
	`actor_id` text,
	`idempotency_key` text NOT NULL,
	`document_id` text,
	`job_id` text,
	`checksum` text,
	`storage_key` text,
	`payment_record_id` text,
	`status` text DEFAULT 'initializing' NOT NULL,
	`last_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`billing_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`payment_record_id`) REFERENCES `job_payment_records`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
INSERT INTO `__new_document_upload_attempts`("id", "patient_id", "billing_user_id", "actor_id", "idempotency_key", "document_id", "job_id", "checksum", "storage_key", "payment_record_id", "status", "last_error", "created_at", "updated_at") SELECT "id", "patient_id", "billing_user_id", "actor_id", "idempotency_key", "document_id", "job_id", "checksum", "storage_key", "payment_record_id", "status", "last_error", "created_at", "updated_at" FROM `document_upload_attempts`;--> statement-breakpoint
DROP TABLE `document_upload_attempts`;--> statement-breakpoint
ALTER TABLE `__new_document_upload_attempts` RENAME TO `document_upload_attempts`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `document_upload_attempts_patient_key_unique` ON `document_upload_attempts` (`patient_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `document_upload_attempts_status_idx` ON `document_upload_attempts` (`status`);--> statement-breakpoint
CREATE INDEX `document_upload_attempts_job_idx` ON `document_upload_attempts` (`job_id`);--> statement-breakpoint
ALTER TABLE `patient_document_upload_links` ADD `expires_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `patient_document_upload_links` ADD `max_uses` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `patient_document_upload_links` ADD `use_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `patient_document_upload_links` ADD `max_bytes` integer DEFAULT 20971520 NOT NULL;--> statement-breakpoint
ALTER TABLE `patient_document_upload_links` ADD `used_bytes` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `patient_document_upload_links` ADD `consumed_at` integer;--> statement-breakpoint
UPDATE `patient_document_upload_links`
SET
	`status` = 'revoked',
	`revoked_at` = unixepoch(),
	`updated_at` = unixepoch()
WHERE `status` = 'active';--> statement-breakpoint
CREATE INDEX `patient_document_upload_links_expiry_idx` ON `patient_document_upload_links` (`status`,`expires_at`);
