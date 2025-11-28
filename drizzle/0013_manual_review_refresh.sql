ALTER TABLE `documents` ADD COLUMN `language` text DEFAULT 'en' NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS `documents_patient_checksum_unique`
  ON `documents` (`patient_id`, `checksum`);
