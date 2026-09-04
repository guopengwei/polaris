CREATE TABLE `release_activations` (
	`id` text PRIMARY KEY NOT NULL,
	`active_release_set_id` text NOT NULL,
	`previous_release_set_id` text,
	`revision` integer DEFAULT 1 NOT NULL,
	`activated_by` text NOT NULL,
	`activated_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`active_release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`previous_release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`activated_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
