CREATE TABLE `trial_matching_jobs` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `requested_by` text NOT NULL,
  `snapshot_id` text,
  `context_hash` text NOT NULL,
  `assessment_limit` integer NOT NULL DEFAULT 5,
  `match_count` integer NOT NULL DEFAULT 0,
  `status` text NOT NULL DEFAULT 'pending',
  `trace_id` text,
  `queued_at` integer,
  `started_at` integer,
  `completed_at` integer,
  `last_error` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE set null
);

CREATE INDEX `trial_matching_jobs_patient_idx`
  ON `trial_matching_jobs` (`patient_id`);

CREATE INDEX `trial_matching_jobs_status_idx`
  ON `trial_matching_jobs` (`status`);
