ALTER TABLE `patient_caregivers` ADD COLUMN `role` text DEFAULT 'view' NOT NULL;
--> statement-breakpoint
ALTER TABLE `patient_caregivers` ADD COLUMN `feature_flags` text;
--> statement-breakpoint
ALTER TABLE `patient_caregivers` ADD COLUMN `invitation_expires_at` integer;
--> statement-breakpoint
ALTER TABLE `patient_caregivers` ADD COLUMN `last_accessed_at` integer;
--> statement-breakpoint
CREATE INDEX `patient_caregivers_role_idx` ON `patient_caregivers` (`role`);
--> statement-breakpoint
CREATE INDEX `patient_caregivers_invite_exp_idx` ON `patient_caregivers` (`invitation_expires_at`);
--> statement-breakpoint
CREATE TABLE `caregiver_role_events` (
  `id` text PRIMARY KEY NOT NULL,
  `relationship_id` text NOT NULL,
  `actor_id` text NOT NULL,
  `event_type` text NOT NULL,
  `payload` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`relationship_id`) REFERENCES `patient_caregivers`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `caregiver_role_events_relationship_idx` ON `caregiver_role_events` (`relationship_id`);
--> statement-breakpoint
CREATE INDEX `caregiver_role_events_actor_idx` ON `caregiver_role_events` (`actor_id`);
--> statement-breakpoint
CREATE INDEX `caregiver_role_events_type_idx` ON `caregiver_role_events` (`event_type`);
--> statement-breakpoint
CREATE TABLE `patient_attention_events` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `caregiver_id` text,
  `reason` text NOT NULL,
  `severity` text DEFAULT 'medium' NOT NULL,
  `status` text DEFAULT 'open' NOT NULL,
  `metadata` text,
  `detected_at` integer NOT NULL,
  `cleared_at` integer,
  `expires_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`caregiver_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `patient_attention_patient_status_idx` ON `patient_attention_events` (`patient_id`,`status`);
--> statement-breakpoint
CREATE INDEX `patient_attention_reason_idx` ON `patient_attention_events` (`reason`);
--> statement-breakpoint
CREATE INDEX `patient_attention_severity_idx` ON `patient_attention_events` (`severity`);
--> statement-breakpoint
CREATE INDEX `patient_attention_updated_idx` ON `patient_attention_events` (`updated_at`);
