ALTER TABLE `llm_jobs` ADD `dispatch_generation` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `dispatch_attempts` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `dispatch_pending_at` integer;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `queue_enqueued_at` integer;--> statement-breakpoint
ALTER TABLE `llm_jobs` ADD `last_dispatch_error` text;--> statement-breakpoint
CREATE INDEX `llm_jobs_worker_dispatch_pending_idx` ON `llm_jobs` (`worker`,`status`,`queue_enqueued_at`,`dispatch_pending_at`);
