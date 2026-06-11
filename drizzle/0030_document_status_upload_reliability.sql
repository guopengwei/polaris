ALTER TABLE `documents` ADD `status_version` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `document_processing_jobs` ADD `queue_enqueued_at` integer;
--> statement-breakpoint
ALTER TABLE `document_processing_jobs` ADD `queue_enqueue_error` text;
--> statement-breakpoint
CREATE TABLE `document_upload_attempts` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `billing_user_id` text,
  `actor_id` text NOT NULL,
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
  FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE set null,
  FOREIGN KEY (`job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE set null,
  FOREIGN KEY (`payment_record_id`) REFERENCES `job_payment_records`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_upload_attempts_patient_key_unique`
  ON `document_upload_attempts` (`patient_id`, `idempotency_key`);
--> statement-breakpoint
CREATE INDEX `document_upload_attempts_status_idx`
  ON `document_upload_attempts` (`status`);
--> statement-breakpoint
CREATE INDEX `document_upload_attempts_job_idx`
  ON `document_upload_attempts` (`job_id`);
