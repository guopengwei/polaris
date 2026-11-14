-- Change only the default, retaining historical model provenance and child rows.
-- Avoid rebuilding the parent table: D1 keeps foreign keys enabled and a DROP
-- would cascade to rounds/citations and invalidate triggers referencing reports.
ALTER TABLE `deep_search_reports` ADD COLUMN `model_hydrogen` text DEFAULT 'gemini-4-hydrogen' NOT NULL;--> statement-breakpoint
UPDATE `deep_search_reports` SET `model_hydrogen` = `model`;--> statement-breakpoint
ALTER TABLE `deep_search_reports` DROP COLUMN `model`;--> statement-breakpoint
ALTER TABLE `deep_search_reports` RENAME COLUMN `model_hydrogen` TO `model`;
