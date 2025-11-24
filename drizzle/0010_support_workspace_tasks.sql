CREATE TABLE `document_attachments` (
  `id` text PRIMARY KEY NOT NULL,
  `document_id` text NOT NULL,
  `patient_id` text NOT NULL,
  `uploaded_by` text NOT NULL,
  `file_name` text NOT NULL,
  `file_size` integer NOT NULL,
  `mime_type` text NOT NULL,
  `storage_key` text NOT NULL,
  `description` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `document_attachments_document_idx` ON `document_attachments` (`document_id`);
--> statement-breakpoint
CREATE INDEX `document_attachments_patient_idx` ON `document_attachments` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `document_attachments_storage_idx` ON `document_attachments` (`storage_key`);
--> statement-breakpoint
CREATE TABLE `support_audit_entries` (
  `id` text PRIMARY KEY NOT NULL,
  `actor_id` text NOT NULL,
  `patient_id` text NOT NULL,
  `resource_type` text NOT NULL,
  `resource_id` text,
  `action` text NOT NULL,
  `metadata` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `support_audit_patient_idx` ON `support_audit_entries` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `support_audit_actor_idx` ON `support_audit_entries` (`actor_id`);
--> statement-breakpoint
CREATE INDEX `support_audit_resource_idx` ON `support_audit_entries` (`resource_type`,`resource_id`);
--> statement-breakpoint
ALTER TABLE `todo` ADD COLUMN `column` text DEFAULT 'todo' NOT NULL;
--> statement-breakpoint
ALTER TABLE `todo` ADD COLUMN `position` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `todo` ADD COLUMN `assignee_id` text REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null;
--> statement-breakpoint
CREATE INDEX `todo_column_idx` ON `todo` (`column`);
--> statement-breakpoint
CREATE TABLE `task_attachments` (
  `id` text PRIMARY KEY NOT NULL,
  `task_id` text NOT NULL,
  `patient_id` text NOT NULL,
  `uploaded_by` text NOT NULL,
  `file_name` text NOT NULL,
  `file_size` integer NOT NULL,
  `mime_type` text NOT NULL,
  `storage_key` text NOT NULL,
  `description` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`task_id`) REFERENCES `todo`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `task_attachments_task_idx` ON `task_attachments` (`task_id`);
--> statement-breakpoint
CREATE INDEX `task_attachments_patient_idx` ON `task_attachments` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `task_attachments_storage_idx` ON `task_attachments` (`storage_key`);
--> statement-breakpoint
CREATE TABLE `task_activity_log` (
  `id` text PRIMARY KEY NOT NULL,
  `task_id` text NOT NULL,
  `patient_id` text NOT NULL,
  `actor_id` text NOT NULL,
  `action` text NOT NULL,
  `field_changed` text,
  `old_value` text,
  `new_value` text,
  `metadata` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`task_id`) REFERENCES `todo`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `task_activity_task_idx` ON `task_activity_log` (`task_id`);
--> statement-breakpoint
CREATE INDEX `task_activity_patient_idx` ON `task_activity_log` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `task_activity_actor_idx` ON `task_activity_log` (`actor_id`);
--> statement-breakpoint
CREATE INDEX `task_activity_created_idx` ON `task_activity_log` (`created_at`);
