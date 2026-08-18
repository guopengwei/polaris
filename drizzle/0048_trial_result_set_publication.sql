DROP INDEX `clinical_trial_matches_patient_nct_context_version_unique`;--> statement-breakpoint
ALTER TABLE `clinical_trial_matches` ADD `result_set_id` text;--> statement-breakpoint
CREATE INDEX `clinical_trial_matches_result_set_idx` ON `clinical_trial_matches` (`patient_id`,`result_set_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `clinical_trial_matches_patient_nct_result_set_unique` ON `clinical_trial_matches` (`patient_id`,`nct_id`,`result_set_id`) WHERE "clinical_trial_matches"."result_set_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `clinical_trial_matches_patient_nct_context_version_unique` ON `clinical_trial_matches` (`patient_id`,`nct_id`,`context_hash`,`prompt_version`,`schema_version`) WHERE "clinical_trial_matches"."result_set_id" IS NULL;