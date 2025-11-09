-- Drop old todo table (marked as legacy in schema)
DROP TABLE IF EXISTS `todo`;

-- Create new enhanced todo table with patient-centric features
CREATE TABLE `todo` (
  `id` text PRIMARY KEY NOT NULL,
  `title` text NOT NULL,
  `user_id` text NOT NULL,
  `patient_id` text NOT NULL,
  `created_by` text NOT NULL,
  `completed` integer DEFAULT 0 NOT NULL,
  `due_date` integer,
  `priority` text DEFAULT 'normal' NOT NULL,
  `category` text DEFAULT 'other' NOT NULL,
  `notes` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `deleted_at` integer,
  FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);

-- Create indexes for better query performance
CREATE INDEX `todo_user_idx` ON `todo` (`user_id`);
CREATE INDEX `todo_patient_idx` ON `todo` (`patient_id`);
CREATE INDEX `todo_due_date_idx` ON `todo` (`due_date`);
CREATE INDEX `todo_priority_idx` ON `todo` (`priority`);
CREATE INDEX `todo_completed_idx` ON `todo` (`completed`);
