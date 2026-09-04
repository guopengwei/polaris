CREATE TABLE `release_set_events` (
	`event_id` text PRIMARY KEY NOT NULL,
	`release_set_id` text NOT NULL,
	`previous_release_set_id` text,
	`actor_id` text NOT NULL,
	`event_type` text NOT NULL,
	`revision` integer NOT NULL,
	`reason` text NOT NULL,
	`occurred_at` integer NOT NULL,
	FOREIGN KEY (`release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`previous_release_set_id`) REFERENCES `release_sets`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `release_set_events_release_idx` ON `release_set_events` (`release_set_id`,`occurred_at`);