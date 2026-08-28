CREATE TABLE `clinical_rework_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`resolver_version` integer NOT NULL,
	`phase` text DEFAULT 'inventory' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`admin_user_id` text NOT NULL,
	`patient_id` text,
	`item_count` integer DEFAULT 0 NOT NULL,
	`metadata` text,
	`started_at` integer,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`admin_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `clinical_rework_batches_status_idx` ON `clinical_rework_batches` (`status`,`phase`);--> statement-breakpoint
CREATE INDEX `clinical_rework_batches_patient_idx` ON `clinical_rework_batches` (`patient_id`);--> statement-breakpoint
CREATE TABLE `clinical_rework_items` (
	`id` text PRIMARY KEY NOT NULL,
	`batch_id` text NOT NULL,
	`artifact_type` text NOT NULL,
	`artifact_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`original_snapshot_id` text,
	`original_snapshot_hash` text,
	`original_payment_record_id` text,
	`archive_id` text NOT NULL,
	`archive_r2_key` text,
	`archive_checksum` text,
	`referenced_r2_keys` text,
	`original_parameters` text,
	`replacement_id` text NOT NULL,
	`replacement_payment_record_id` text,
	`state` text DEFAULT 'inventoried' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`error_code` text,
	`leased_until` integer,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`batch_id`) REFERENCES `clinical_rework_batches`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`original_snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`original_payment_record_id`) REFERENCES `job_payment_records`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`replacement_payment_record_id`) REFERENCES `job_payment_records`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clinical_rework_items_artifact_unique` ON `clinical_rework_items` (`artifact_type`,`artifact_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `clinical_rework_items_archive_unique` ON `clinical_rework_items` (`archive_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `clinical_rework_items_replacement_unique` ON `clinical_rework_items` (`replacement_id`);--> statement-breakpoint
CREATE INDEX `clinical_rework_items_batch_state_idx` ON `clinical_rework_items` (`batch_id`,`state`);--> statement-breakpoint
CREATE INDEX `clinical_rework_items_patient_idx` ON `clinical_rework_items` (`patient_id`);