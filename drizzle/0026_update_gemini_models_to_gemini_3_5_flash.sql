-- Update stored Gemini model values and deep_search_reports default to gemini-3.5-flash

-- Recreate deep_search_reports to update the default model value (SQLite cannot ALTER COLUMN DEFAULT)
PRAGMA foreign_keys=OFF;

CREATE TABLE `deep_search_reports_new` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `patient_snapshot_id` text,
  `user_query` text NOT NULL,
  `status` text DEFAULT 'queued' NOT NULL,
  `total_rounds` integer DEFAULT 3 NOT NULL,
  `current_round` integer DEFAULT 0 NOT NULL,
  `biomarker_context` text,
  `full_report` text,
  `pdf_key` text,
  `citation_count` integer DEFAULT 0 NOT NULL,
  `model` text DEFAULT 'gemini-3.5-flash' NOT NULL,
  `metadata` text,
  `started_at` integer,
  `completed_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`patient_snapshot_id`) REFERENCES `patient_context_snapshots`(`id`) ON UPDATE no action ON DELETE set null
);

INSERT INTO `deep_search_reports_new`
SELECT
  `id`,
  `patient_id`,
  `patient_snapshot_id`,
  `user_query`,
  `status`,
  `total_rounds`,
  `current_round`,
  `biomarker_context`,
  `full_report`,
  `pdf_key`,
  `citation_count`,
  `model`,
  `metadata`,
  `started_at`,
  `completed_at`,
  `created_at`,
  `updated_at`
FROM `deep_search_reports`;

DROP TABLE `deep_search_reports`;
ALTER TABLE `deep_search_reports_new` RENAME TO `deep_search_reports`;

CREATE INDEX `deep_search_reports_patient_idx`
  ON `deep_search_reports` (`patient_id`);
CREATE INDEX `deep_search_reports_status_idx`
  ON `deep_search_reports` (`status`);

PRAGMA foreign_keys=ON;

-- Rewrite persisted Gemini model values to the current production model.
UPDATE `deep_search_reports`
  SET `model` = 'gemini-3.5-flash'
  WHERE `model` LIKE 'gemini-%' AND `model` <> 'gemini-3.5-flash';

UPDATE `guideline_analysis_runs`
  SET `model` = 'gemini-3.5-flash'
  WHERE `model` LIKE 'gemini-%' AND `model` <> 'gemini-3.5-flash';

UPDATE `second_opinion_reports`
  SET `model` = 'gemini-3.5-flash'
  WHERE `model` LIKE 'gemini-%' AND `model` <> 'gemini-3.5-flash';

UPDATE `molecular_tumor_board_reports`
  SET `agent` = 'gemini-3.5-flash'
  WHERE `agent` LIKE 'gemini-%' AND `agent` <> 'gemini-3.5-flash';
