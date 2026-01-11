ALTER TABLE `reward_ledger_entries` ADD COLUMN `export_id` text;
--> statement-breakpoint
CREATE UNIQUE INDEX `reward_ledger_export_unique` ON `reward_ledger_entries` (`export_id`);

