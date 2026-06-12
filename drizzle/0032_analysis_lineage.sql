CREATE TABLE `analysis_lineage` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `analysis_type` text NOT NULL,
  `analysis_run_id` text NOT NULL,
  `context_hash` text NOT NULL,
  `document_id` text NOT NULL,
  `document_insight_id` text NOT NULL,
  `source_job_id` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`document_insight_id`) REFERENCES `document_insights`(`job_id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`source_job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_lineage_unique`
  ON `analysis_lineage` (`analysis_type`, `analysis_run_id`, `document_insight_id`);
--> statement-breakpoint
CREATE INDEX `analysis_lineage_patient_context_idx`
  ON `analysis_lineage` (`patient_id`, `context_hash`);
--> statement-breakpoint
CREATE INDEX `analysis_lineage_document_idx`
  ON `analysis_lineage` (`document_id`);
--> statement-breakpoint
CREATE INDEX `analysis_lineage_insight_idx`
  ON `analysis_lineage` (`document_insight_id`);
