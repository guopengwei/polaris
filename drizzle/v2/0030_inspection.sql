CREATE TABLE `system_inspections` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`actor`) REFERENCES `system_inspectors`(`actor`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `system_inspectors` (
	`actor` text PRIMARY KEY NOT NULL,
	`revoked` integer,
	FOREIGN KEY (`actor`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);

--> statement-breakpoint
CREATE TRIGGER inspection_update BEFORE UPDATE ON system_inspections
BEGIN
 SELECT RAISE(ABORT,'immutable_inspection');
END;
--> statement-breakpoint
CREATE TRIGGER inspection_delete BEFORE DELETE ON system_inspections
BEGIN
 SELECT RAISE(ABORT,'immutable_inspection');
END;
