-- Raise trial matching assessment limit default to 100 and normalize existing rows.
PRAGMA foreign_keys=OFF;

CREATE TABLE `trial_matching_jobs_new` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `requested_by` text NOT NULL,
  `snapshot_id` text,
  `context_hash` text NOT NULL,
  `assessment_limit` integer DEFAULT 100 NOT NULL,
  `match_count` integer DEFAULT 0 NOT NULL,
  `status` text DEFAULT 'pending' NOT NULL,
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

INSERT INTO `trial_matching_jobs_new` (
  `id`,
  `patient_id`,
  `requested_by`,
  `snapshot_id`,
  `context_hash`,
  `assessment_limit`,
  `match_count`,
  `status`,
  `trace_id`,
  `queued_at`,
  `started_at`,
  `completed_at`,
  `last_error`,
  `created_at`,
  `updated_at`
) SELECT
  `id`,
  `patient_id`,
  `requested_by`,
  `snapshot_id`,
  `context_hash`,
  CASE
    WHEN `assessment_limit` IS NULL THEN 100
    WHEN `assessment_limit` <= 0 THEN 1
    WHEN `assessment_limit` = 5 THEN 100
    WHEN `assessment_limit` > 100 THEN 100
    ELSE `assessment_limit`
  END,
  `match_count`,
  `status`,
  `trace_id`,
  `queued_at`,
  `started_at`,
  `completed_at`,
  `last_error`,
  `created_at`,
  `updated_at`
FROM `trial_matching_jobs`;

DROP TABLE `trial_matching_jobs`;
ALTER TABLE `trial_matching_jobs_new` RENAME TO `trial_matching_jobs`;

CREATE INDEX `trial_matching_jobs_patient_idx`
  ON `trial_matching_jobs` (`patient_id`);
CREATE INDEX `trial_matching_jobs_status_idx`
  ON `trial_matching_jobs` (`status`);

PRAGMA foreign_keys=ON;
