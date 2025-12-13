-- Add language to guideline_analysis_runs and make uniqueness language-aware

ALTER TABLE `guideline_analysis_runs`
  ADD COLUMN `language` text NOT NULL DEFAULT 'en';

DROP INDEX IF EXISTS `guideline_analysis_unique`;

CREATE UNIQUE INDEX `guideline_analysis_unique`
  ON `guideline_analysis_runs` (`patient_id`, `guideline_id`, `context_hash`, `language`);

