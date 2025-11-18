CREATE TABLE `guideline_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`patient_id` text NOT NULL,
	`guideline_id` text,
	`context_hash` text,
	`question_hash` text,
	`status` text DEFAULT 'queued' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`max_attempts` integer DEFAULT 5 NOT NULL,
	`last_error` text,
	`result_id` text,
	`payload` text,
	`result` text,
	`queued_at` integer NOT NULL,
	`started_at` integer,
	`completed_at` integer,
	`next_attempt_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guideline_jobs_patient_idx` ON `guideline_jobs` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `guideline_jobs_status_idx` ON `guideline_jobs` (`status`);
--> statement-breakpoint
CREATE INDEX `guideline_jobs_guideline_idx` ON `guideline_jobs` (`guideline_id`);
