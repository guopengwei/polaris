ALTER TABLE `patient_caregivers` ADD `manage_confirmed_at` integer;--> statement-breakpoint
ALTER TABLE `patient_caregivers` ADD `manage_confirmed_by` text REFERENCES user(id);