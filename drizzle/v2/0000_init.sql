CREATE TABLE `care_space_identity` (
	`version` text PRIMARY KEY NOT NULL,
	CONSTRAINT "v2_only" CHECK("care_space_identity"."version"='polaris-v2')
);
--> statement-breakpoint
CREATE TABLE `runtime_probes` (
	`id` text PRIMARY KEY NOT NULL,
	`rendered` integer,
	`delivered` integer,
	`bytes` integer,
	`duration` integer
);

--> statement-breakpoint
INSERT INTO care_space_identity(version) VALUES ('polaris-v2');
