CREATE TABLE `deep_search_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `patient_snapshot_id` text,
  `user_query` text NOT NULL,
  `status` text DEFAULT 'queued' NOT NULL,
  `total_rounds` integer DEFAULT 3 NOT NULL,
  `biomarker_context` text,
  `full_report` text,
  `citation_count` integer DEFAULT 0 NOT NULL,
  `model` text DEFAULT 'gemini-2.5-flash' NOT NULL,
  `metadata` text,
  `started_at` integer,
  `completed_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action,
  FOREIGN KEY (`patient_snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON DELETE set null ON UPDATE no action
);
CREATE INDEX `deep_search_reports_patient_idx` ON `deep_search_reports` (`patient_id`);
CREATE INDEX `deep_search_reports_status_idx` ON `deep_search_reports` (`status`);

CREATE TABLE `deep_search_rounds` (
  `id` text PRIMARY KEY NOT NULL,
  `report_id` text NOT NULL,
  `round_number` integer NOT NULL,
  `query_used` text NOT NULL,
  `search_results` text,
  `findings_summary` text,
  `source_count` integer DEFAULT 0 NOT NULL,
  `completed_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`report_id`) REFERENCES `deep_search_reports`(`id`) ON DELETE cascade ON UPDATE no action
);
CREATE UNIQUE INDEX `deep_search_round_unique` ON `deep_search_rounds` (`report_id`,`round_number`);
CREATE INDEX `deep_search_round_report_idx` ON `deep_search_rounds` (`report_id`);

CREATE TABLE `deep_search_citations` (
  `id` text PRIMARY KEY NOT NULL,
  `report_id` text NOT NULL,
  `citation_key` text NOT NULL,
  `source_title` text,
  `source_url` text,
  `publication_date` text,
  `authors` text,
  `accessed_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`report_id`) REFERENCES `deep_search_reports`(`id`) ON DELETE cascade ON UPDATE no action
);
CREATE UNIQUE INDEX `deep_search_citation_unique` ON `deep_search_citations` (`report_id`,`citation_key`);
CREATE INDEX `deep_search_citation_report_idx` ON `deep_search_citations` (`report_id`);
