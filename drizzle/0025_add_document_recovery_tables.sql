CREATE TABLE `document_recovery_batches` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `recovered_document_id` text NOT NULL,
  `uploaded_by` text,
  `source_type` text DEFAULT 'upload' NOT NULL,
  `status` text DEFAULT 'queued' NOT NULL,
  `page_count` integer NOT NULL,
  `language` text DEFAULT 'en' NOT NULL,
  `priority` text DEFAULT 'standard' NOT NULL,
  `payment_record_id` text,
  `last_error` text,
  `recovery_metadata` text,
  `queued_at` integer NOT NULL,
  `started_at` integer,
  `completed_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`recovered_document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_recovery_batches_document_unique`
  ON `document_recovery_batches` (`recovered_document_id`);
--> statement-breakpoint
CREATE INDEX `document_recovery_batches_patient_idx`
  ON `document_recovery_batches` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `document_recovery_batches_status_idx`
  ON `document_recovery_batches` (`status`);
--> statement-breakpoint
CREATE TABLE `document_recovery_pages` (
  `id` text PRIMARY KEY NOT NULL,
  `batch_id` text NOT NULL,
  `patient_id` text NOT NULL,
  `page_number` integer NOT NULL,
  `storage_key` text NOT NULL,
  `checksum` text NOT NULL,
  `content_type` text NOT NULL,
  `size_bytes` integer NOT NULL,
  `original_file_name` text NOT NULL,
  `quality_metadata` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`batch_id`) REFERENCES `document_recovery_batches`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_recovery_pages_batch_page_unique`
  ON `document_recovery_pages` (`batch_id`, `page_number`);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_recovery_pages_storage_unique`
  ON `document_recovery_pages` (`storage_key`);
--> statement-breakpoint
CREATE INDEX `document_recovery_pages_batch_idx`
  ON `document_recovery_pages` (`batch_id`);
--> statement-breakpoint
CREATE INDEX `document_recovery_pages_patient_idx`
  ON `document_recovery_pages` (`patient_id`);
