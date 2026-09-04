CREATE TABLE `case_refresh_history_inventory` (
	`id` text PRIMARY KEY NOT NULL,
	`cohort_id` text NOT NULL,
	`source_type` text NOT NULL,
	`source_id` text NOT NULL,
	`patient_id` text,
	`disposition` text NOT NULL,
	`representation_type` text NOT NULL,
	`representation_id` text,
	`fingerprint` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`cohort_id`) REFERENCES `case_refresh_migration_cohorts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `case_refresh_history_inventory_source_unique` ON `case_refresh_history_inventory` (`source_type`,`source_id`);--> statement-breakpoint
CREATE INDEX `case_refresh_history_inventory_cohort_idx` ON `case_refresh_history_inventory` (`cohort_id`,`disposition`);--> statement-breakpoint
CREATE TABLE `case_refresh_migration_cohorts` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`phase` text DEFAULT 'inventory' NOT NULL,
	`admin_user_id` text NOT NULL,
	`cursor` text,
	`high_water_mark` integer NOT NULL,
	`scanned_count` integer DEFAULT 0 NOT NULL,
	`represented_count` integer DEFAULT 0 NOT NULL,
	`review_blocked_count` integer DEFAULT 0 NOT NULL,
	`consecutive_zero_scans` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`started_at` integer,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`admin_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `case_refresh_migration_cohorts_status_idx` ON `case_refresh_migration_cohorts` (`status`,`phase`);