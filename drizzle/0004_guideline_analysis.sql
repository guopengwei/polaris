CREATE TABLE `guideline_analysis_runs` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `guideline_id` text NOT NULL,
  `snapshot_id` text NOT NULL,
  `context_hash` text NOT NULL,
  `summary` text,
  `sections` text,
  `analysis` text NOT NULL,
  `status` text DEFAULT 'completed' NOT NULL,
  `model` text NOT NULL,
  `latency_ms` integer DEFAULT 0 NOT NULL,
  `metadata` text,
  `generated_at` integer NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action,
  FOREIGN KEY (`snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON DELETE cascade ON UPDATE no action
);
CREATE UNIQUE INDEX `guideline_analysis_unique` ON `guideline_analysis_runs` (`patient_id`,`guideline_id`,`context_hash`);
CREATE INDEX `guideline_analysis_patient_idx` ON `guideline_analysis_runs` (`patient_id`);
CREATE INDEX `guideline_analysis_guideline_idx` ON `guideline_analysis_runs` (`guideline_id`);

CREATE TABLE `second_opinion_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `analysis_run_id` text NOT NULL,
  `patient_id` text NOT NULL,
  `guideline_id` text NOT NULL,
  `context_hash` text NOT NULL,
  `question_hash` text DEFAULT 'default' NOT NULL,
  `questions` text,
  `report` text NOT NULL,
  `status` text DEFAULT 'completed' NOT NULL,
  `model` text NOT NULL,
  `latency_ms` integer DEFAULT 0 NOT NULL,
  `metadata` text,
  `generated_at` integer NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`analysis_run_id`) REFERENCES `guideline_analysis_runs`(`id`) ON DELETE cascade ON UPDATE no action,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action
);
CREATE UNIQUE INDEX `second_opinion_unique` ON `second_opinion_reports` (`patient_id`,`guideline_id`,`context_hash`,`question_hash`);
CREATE INDEX `second_opinion_patient_idx` ON `second_opinion_reports` (`patient_id`);
