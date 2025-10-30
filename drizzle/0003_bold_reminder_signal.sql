CREATE TABLE `reminder_schedules` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`schedule_type` text NOT NULL,
	`cadence` text NOT NULL,
	`send_minutes` integer NOT NULL,
	`timezone` text DEFAULT 'UTC' NOT NULL,
	`channels` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`next_run_at` integer,
	`last_run_at` integer,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reminder_schedule_patient_type_unique` ON `reminder_schedules` (`patient_id`,`schedule_type`);
--> statement-breakpoint
CREATE INDEX `reminder_schedule_next_run_idx` ON `reminder_schedules` (`next_run_at`);
--> statement-breakpoint
CREATE INDEX `reminder_schedule_active_idx` ON `reminder_schedules` (`active`);
--> statement-breakpoint
CREATE TABLE `reminder_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`schedule_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`channel` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`scheduled_for` integer NOT NULL,
	`sent_at` integer,
	`payload` text,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`schedule_id`) REFERENCES `reminder_schedules`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reminder_deliveries_schedule_idx` ON `reminder_deliveries` (`schedule_id`);
--> statement-breakpoint
CREATE INDEX `reminder_deliveries_status_idx` ON `reminder_deliveries` (`status`);
--> statement-breakpoint
CREATE INDEX `reminder_deliveries_scheduled_idx` ON `reminder_deliveries` (`scheduled_for`);
