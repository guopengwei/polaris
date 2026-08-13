CREATE TABLE `trial_candidate_shadow_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`assessment_id` text NOT NULL,
	`released_assessment_id` text NOT NULL,
	`contract_version` text NOT NULL,
	`candidate_count` integer NOT NULL,
	`unknown_finding_count` integer NOT NULL,
	`abstention_count` integer NOT NULL,
	`source_failure_count` integer NOT NULL,
	`partial_source_count` integer NOT NULL,
	`duration_ms` integer NOT NULL,
	`schema_drift` integer DEFAULT false NOT NULL,
	`evaluation_gap` integer DEFAULT false NOT NULL,
	`incident_count` integer DEFAULT 0 NOT NULL,
	`attempted_consumption_count` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'healthy' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`assessment_id`) REFERENCES `trial_candidate_assessments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_candidate_shadow_runs_assessment_id_unique` ON `trial_candidate_shadow_runs` (`assessment_id`);--> statement-breakpoint
CREATE INDEX `trial_candidate_shadow_runs_created_idx` ON `trial_candidate_shadow_runs` (`created_at`);--> statement-breakpoint
CREATE INDEX `trial_candidate_shadow_runs_status_idx` ON `trial_candidate_shadow_runs` (`status`);--> statement-breakpoint
CREATE TABLE `trial_registry_source_admissions` (
	`id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`permitted_use` text DEFAULT 'trial-discovery' NOT NULL,
	`approved_by` text NOT NULL,
	`approved_at` integer NOT NULL,
	`legal_evidence_id` text NOT NULL,
	`evidence_digest` text NOT NULL,
	`refresh_expectation_hours` integer NOT NULL,
	`accountable_owner` text NOT NULL,
	`enabled` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `trial_registry_admissions_source_idx` ON `trial_registry_source_admissions` (`source`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_registry_admissions_evidence_unique` ON `trial_registry_source_admissions` (`legal_evidence_id`,`evidence_digest`);