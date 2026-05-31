ALTER TABLE `biomarker_results`
  ADD COLUMN `category` text NOT NULL DEFAULT 'other_relevant';

ALTER TABLE `biomarker_results`
  ADD COLUMN `relevance_reasons` text NOT NULL DEFAULT '[]';

ALTER TABLE `biomarker_results`
  ADD COLUMN `source_panel` text;

ALTER TABLE `biomarker_results`
  ADD COLUMN `clinical_note` text;

CREATE INDEX `biomarker_results_category_idx`
  ON `biomarker_results` (`category`);
