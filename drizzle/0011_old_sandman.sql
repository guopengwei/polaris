CREATE TABLE `payment_records` (
	`id` text PRIMARY KEY NOT NULL,
	`ledger_entry_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`campaign_id` text NOT NULL,
	`consent_id` text,
	`batch_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`payment_method` text,
	`processor` text,
	`amount_cents` integer NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`reference` text,
	`notes` text,
	`metadata` text,
	`processed_by` text,
	`processed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`ledger_entry_id`) REFERENCES `reward_ledger_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`campaign_id`) REFERENCES `data_campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`consent_id`) REFERENCES `patient_consents`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`batch_id`) REFERENCES `payment_batches`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`processed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_records_ledger_unique` ON `payment_records` (`ledger_entry_id`);--> statement-breakpoint
CREATE INDEX `payment_records_patient_idx` ON `payment_records` (`patient_id`);--> statement-breakpoint
CREATE INDEX `payment_records_status_idx` ON `payment_records` (`status`);--> statement-breakpoint
ALTER TABLE `data_campaigns` ADD `requestor_type` text DEFAULT 'academic' NOT NULL;--> statement-breakpoint
ALTER TABLE `data_campaigns` ADD `usage_type` text DEFAULT 'research' NOT NULL;--> statement-breakpoint
ALTER TABLE `data_campaigns` ADD `purpose` text;--> statement-breakpoint
ALTER TABLE `data_campaigns` ADD `cohort_criteria` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `data_exports` ADD `export_format` text DEFAULT 'json' NOT NULL;--> statement-breakpoint
ALTER TABLE `data_exports` ADD `storage_key` text;--> statement-breakpoint
ALTER TABLE `data_exports` ADD `download_url` text;--> statement-breakpoint
ALTER TABLE `data_exports` ADD `url_expires_at` integer;--> statement-breakpoint
ALTER TABLE `data_exports` ADD `exported_by` text REFERENCES user(id);--> statement-breakpoint
ALTER TABLE `data_exports` ADD `downloaded_at` integer;--> statement-breakpoint
ALTER TABLE `data_exports` ADD `metadata` text;--> statement-breakpoint
ALTER TABLE `data_exports` ADD `validation_report_key` text;--> statement-breakpoint
ALTER TABLE `patient_consents` ADD `ip_address` text;--> statement-breakpoint
ALTER TABLE `patient_consents` ADD `user_agent` text;