ALTER TABLE campaign_export_jobs ADD COLUMN execution_token TEXT;
--> statement-breakpoint
ALTER TABLE campaign_export_jobs ADD COLUMN execution_attempts INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE campaign_export_jobs ADD COLUMN lease_expires_at INTEGER;
--> statement-breakpoint
ALTER TABLE campaign_export_jobs ADD COLUMN available_at INTEGER;
