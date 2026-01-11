ALTER TABLE `campaign_export_jobs` ADD COLUMN `patient_id` text REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null;
--> statement-breakpoint
CREATE INDEX `campaign_export_jobs_patient_idx` ON `campaign_export_jobs` (`patient_id`);

