ALTER TABLE `document_insights` ADD `extracted_text_storage_key` text;
--> statement-breakpoint
ALTER TABLE `document_insights` ADD `markdown_storage_key` text;
--> statement-breakpoint
ALTER TABLE `document_insights` ADD `artifact_metadata` text;
--> statement-breakpoint
ALTER TABLE `patient_context_snapshots` ADD `schema_version` integer DEFAULT 1 NOT NULL;
