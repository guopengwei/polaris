ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `title` text;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `source_record_id` text;--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_candidate_index` ADD `screening_outlook` text;--> statement-breakpoint
CREATE INDEX `trial_assessment_candidate_outlook_idx` ON `trial_candidate_assessment_candidate_index` (`package_id`,`screening_outlook`,`rank`);--> statement-breakpoint
ALTER TABLE `trial_candidate_assessment_discovery_decisions` ADD `policy_version` text;