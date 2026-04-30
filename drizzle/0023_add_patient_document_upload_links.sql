CREATE TABLE `patient_document_upload_links` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `caregiver_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `token_ciphertext` text NOT NULL,
  `token_hint` text NOT NULL,
  `status` text DEFAULT 'active' NOT NULL,
  `agreement_version` text,
  `agreement_accepted_at` integer,
  `agreement_accepted_ip` text,
  `agreement_accepted_user_agent` text,
  `last_used_at` integer,
  `revoked_at` integer,
  `revoked_by` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`caregiver_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`revoked_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_document_upload_links_token_hash_unique` ON `patient_document_upload_links` (`token_hash`);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_document_upload_links_active_patient_unique` ON `patient_document_upload_links` (`patient_id`) WHERE `status` = 'active';
--> statement-breakpoint
CREATE INDEX `patient_document_upload_links_patient_idx` ON `patient_document_upload_links` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `patient_document_upload_links_caregiver_idx` ON `patient_document_upload_links` (`caregiver_id`);
--> statement-breakpoint
CREATE INDEX `patient_document_upload_links_status_idx` ON `patient_document_upload_links` (`status`);
