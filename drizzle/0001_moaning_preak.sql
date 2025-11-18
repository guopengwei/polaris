CREATE TABLE `user_guideline_selections` (
	`patient_id` text PRIMARY KEY NOT NULL,
	`selected_guideline_id` text,
	`selected_at` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `user_guideline_selection_patient_idx` ON `user_guideline_selections` (`patient_id`);