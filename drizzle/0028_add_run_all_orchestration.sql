CREATE TABLE `run_all_runs` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `requested_by` text NOT NULL,
  `billing_user_id` text NOT NULL,
  `audience` text DEFAULT 'caregiver' NOT NULL,
  `language` text DEFAULT 'en' NOT NULL,
  `recommended_guideline_id` text,
  `status` text DEFAULT 'planning' NOT NULL,
  `trace_id` text,
  `last_error` text,
  `started_at` integer,
  `completed_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`billing_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `run_all_runs_patient_idx`
  ON `run_all_runs` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `run_all_runs_status_idx`
  ON `run_all_runs` (`status`);
--> statement-breakpoint
CREATE UNIQUE INDEX `run_all_runs_active_patient_unique`
  ON `run_all_runs` (`patient_id`)
  WHERE `status` in (
    'planning',
    'waiting_for_recommendation',
    'dispatching',
    'processing'
  );
--> statement-breakpoint
CREATE TABLE `run_all_child_jobs` (
  `id` text PRIMARY KEY NOT NULL,
  `run_id` text NOT NULL,
  `tool` text NOT NULL,
  `service_type` text,
  `job_id` text NOT NULL,
  `status` text DEFAULT 'planned' NOT NULL,
  `requires_payment` integer DEFAULT true NOT NULL,
  `payment_record_id` text,
  `credits_required` integer DEFAULT 9 NOT NULL,
  `dependency_tool` text,
  `payload` text,
  `dispatch_attempts` integer DEFAULT 0 NOT NULL,
  `max_dispatch_attempts` integer DEFAULT 5 NOT NULL,
  `next_attempt_at` integer,
  `last_error` text,
  `dispatched_at` integer,
  `completed_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`run_id`) REFERENCES `run_all_runs`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`payment_record_id`) REFERENCES `job_payment_records`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `run_all_child_jobs_run_idx`
  ON `run_all_child_jobs` (`run_id`);
--> statement-breakpoint
CREATE INDEX `run_all_child_jobs_status_retry_idx`
  ON `run_all_child_jobs` (`status`, `next_attempt_at`);
--> statement-breakpoint
CREATE INDEX `run_all_child_jobs_job_idx`
  ON `run_all_child_jobs` (`job_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `run_all_child_jobs_run_tool_unique`
  ON `run_all_child_jobs` (`run_id`, `tool`);
--> statement-breakpoint
CREATE UNIQUE INDEX `run_all_child_jobs_service_job_unique`
  ON `run_all_child_jobs` (`service_type`, `job_id`)
  WHERE `service_type` IS NOT NULL;
