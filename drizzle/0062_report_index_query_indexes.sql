CREATE INDEX `deep_search_reports_patient_status_completed_idx` ON `deep_search_reports` (`patient_id`,`status`,`completed_at`);--> statement-breakpoint
CREATE INDEX `guideline_analysis_patient_status_generated_idx` ON `guideline_analysis_runs` (`patient_id`,`status`,`generated_at`);--> statement-breakpoint
CREATE INDEX `molecular_tumor_board_patient_status_completed_idx` ON `molecular_tumor_board_reports` (`patient_id`,`status`,`completed_at`);--> statement-breakpoint
CREATE INDEX `second_opinion_patient_status_generated_idx` ON `second_opinion_reports` (`patient_id`,`status`,`generated_at`);--> statement-breakpoint
CREATE INDEX `trial_matching_jobs_patient_status_completed_idx` ON `trial_matching_jobs` (`patient_id`,`status`,`completed_at`);