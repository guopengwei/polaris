CREATE TABLE `trial_assessment_release_authorizations` (
	`id` text PRIMARY KEY NOT NULL,
	`target_state` text NOT NULL,
	`allowed` integer DEFAULT false NOT NULL,
	`reasons_json` text DEFAULT '[]' NOT NULL,
	`evidence_digest` text NOT NULL,
	`benchmark_version` text NOT NULL,
	`conformance_version` text NOT NULL,
	`contract_version` text NOT NULL,
	`policy_bundle_version` text NOT NULL,
	`approved_by_json` text NOT NULL,
	`approved_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`rollback_ready` integer DEFAULT false NOT NULL,
	`monitoring_ready` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `trial_release_authorizations_state_idx` ON `trial_assessment_release_authorizations` (`target_state`,`expires_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_release_authorizations_evidence_unique` ON `trial_assessment_release_authorizations` (`evidence_digest`);