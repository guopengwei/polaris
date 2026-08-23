CREATE TABLE `trial_candidate_assessment_candidate_index` (
	`id` text PRIMARY KEY NOT NULL,
	`package_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`candidate_id` text NOT NULL,
	`registry_version_id` text NOT NULL,
	`rank` integer NOT NULL,
	`featured` integer NOT NULL,
	`review_tier` text NOT NULL,
	`source` text NOT NULL,
	`freshness` text NOT NULL,
	`accounting_state` text NOT NULL,
	`lifecycle` text NOT NULL,
	`criterion_states` text NOT NULL,
	`phases` text NOT NULL,
	`countries` text NOT NULL,
	`site_ids` text NOT NULL,
	`minimum_distance_km` real,
	`intervention_names` text NOT NULL,
	`modalities` text NOT NULL,
	`mechanisms` text NOT NULL,
	`recruitment_statuses` text NOT NULL,
	`preference_fit` text NOT NULL,
	`artifact_key` text NOT NULL,
	`artifact_digest` text NOT NULL,
	FOREIGN KEY (`package_id`) REFERENCES `trial_candidate_assessment_packages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_candidate_assessment_candidate_index_artifact_key_unique` ON `trial_candidate_assessment_candidate_index` (`artifact_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_assessment_candidate_package_candidate_unique` ON `trial_candidate_assessment_candidate_index` (`package_id`,`candidate_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_assessment_candidate_package_rank_unique` ON `trial_candidate_assessment_candidate_index` (`package_id`,`rank`);--> statement-breakpoint
CREATE INDEX `trial_assessment_candidate_browse_idx` ON `trial_candidate_assessment_candidate_index` (`package_id`,`review_tier`,`rank`);--> statement-breakpoint
CREATE INDEX `trial_assessment_candidate_source_idx` ON `trial_candidate_assessment_candidate_index` (`package_id`,`source`,`rank`);--> statement-breakpoint
CREATE INDEX `trial_assessment_candidate_state_idx` ON `trial_candidate_assessment_candidate_index` (`package_id`,`accounting_state`,`rank`);--> statement-breakpoint
CREATE TABLE `trial_candidate_assessment_discovery_decisions` (
	`id` text PRIMARY KEY NOT NULL,
	`package_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`registry_version_id` text NOT NULL,
	`source_record_id` text NOT NULL,
	`score` integer NOT NULL,
	`factors_json` text NOT NULL,
	`outcome` text NOT NULL,
	`reasons_json` text NOT NULL,
	`lane_provenance_json` text NOT NULL,
	`payload_digest` text NOT NULL,
	`basket_override` integer NOT NULL,
	FOREIGN KEY (`package_id`) REFERENCES `trial_candidate_assessment_packages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_assessment_decision_package_registry_unique` ON `trial_candidate_assessment_discovery_decisions` (`package_id`,`registry_version_id`);--> statement-breakpoint
CREATE INDEX `trial_assessment_decision_outcome_idx` ON `trial_candidate_assessment_discovery_decisions` (`package_id`,`outcome`);--> statement-breakpoint
CREATE TABLE `trial_candidate_assessment_packages` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`snapshot_id` text NOT NULL,
	`contract_version` text NOT NULL,
	`lifecycle` text NOT NULL,
	`package_artifact_key` text NOT NULL,
	`package_artifact_digest` text NOT NULL,
	`overview_json` text NOT NULL,
	`overview_digest` text NOT NULL,
	`expected_candidate_count` integer NOT NULL,
	`expected_decision_count` integer NOT NULL,
	`candidate_index_digest` text NOT NULL,
	`decision_index_digest` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_candidate_assessment_packages_package_artifact_key_unique` ON `trial_candidate_assessment_packages` (`package_artifact_key`);--> statement-breakpoint
CREATE INDEX `trial_assessment_packages_patient_idx` ON `trial_candidate_assessment_packages` (`patient_id`);--> statement-breakpoint
CREATE INDEX `trial_assessment_packages_created_idx` ON `trial_candidate_assessment_packages` (`created_at`);--> statement-breakpoint
ALTER TABLE `trial_candidate_assessments` ADD `package_id` text;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessments` ADD `storage_format` text DEFAULT 'inline-json/1';--> statement-breakpoint
ALTER TABLE `trial_candidate_assessments` ADD `package_digest` text;--> statement-breakpoint
CREATE TRIGGER `trial_candidate_assessment_packages_no_update`
BEFORE UPDATE ON `trial_candidate_assessment_packages`
BEGIN SELECT RAISE(ABORT, 'trial candidate assessment packages are immutable'); END;--> statement-breakpoint
CREATE TRIGGER `trial_candidate_assessment_candidate_index_no_update`
BEFORE UPDATE ON `trial_candidate_assessment_candidate_index`
BEGIN SELECT RAISE(ABORT, 'trial candidate assessment candidate indexes are immutable'); END;--> statement-breakpoint
CREATE TRIGGER `trial_candidate_assessment_discovery_decisions_no_update`
BEFORE UPDATE ON `trial_candidate_assessment_discovery_decisions`
BEGIN SELECT RAISE(ABORT, 'trial candidate assessment discovery decisions are immutable'); END;
