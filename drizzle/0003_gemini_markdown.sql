ALTER TABLE `document_insights` ADD COLUMN `markdown` text;
ALTER TABLE `document_insights` ADD COLUMN `extraction_method` text;
ALTER TABLE `document_insights` ADD COLUMN `extraction_metadata` text;
ALTER TABLE `document_insights` ADD COLUMN `reviewed_at` integer;
ALTER TABLE `document_insights` ADD COLUMN `reviewed_by` text REFERENCES `user`(`id`);
