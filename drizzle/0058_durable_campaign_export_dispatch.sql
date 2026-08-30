ALTER TABLE `campaign_export_jobs` ADD `payload` text;--> statement-breakpoint
ALTER TABLE `campaign_export_jobs` ADD `queue_enqueued_at` integer;--> statement-breakpoint
ALTER TABLE `campaign_export_jobs` ADD `dispatch_attempts` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `campaign_export_jobs` ADD `last_dispatch_error` text;--> statement-breakpoint
ALTER TABLE `campaign_export_jobs` ADD `updated_at` integer;--> statement-breakpoint
CREATE INDEX `campaign_export_jobs_dispatch_idx` ON `campaign_export_jobs` (`status`,`queue_enqueued_at`,`created_at`);
