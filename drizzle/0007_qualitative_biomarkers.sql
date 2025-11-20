-- Custom migration to support qualitative biomarkers

-- Step 1: Rename the existing table to back it up
ALTER TABLE `biomarker_results` RENAME TO `_biomarker_results_old`;

-- Step 2: Create the new table with the desired schema
CREATE TABLE `biomarker_results` (
    `id` text PRIMARY KEY NOT NULL,
    `patient_id` text NOT NULL,
    `document_id` text,
    `source_job_id` text,
    `biomarker` text NOT NULL,
    `result_type` text DEFAULT 'numeric' NOT NULL,
    `value` real,
    `string_value` text,
    `unit` text DEFAULT '' NOT NULL,
    `reference_min` real,
    `reference_max` real,
    `is_flagged` integer DEFAULT false,
    `observed_at` text NOT NULL,
    `created_at` integer NOT NULL,
    `updated_at` integer NOT NULL,
    FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (`source_job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE set null
);

-- Step 3: Copy data from the old table to the new one, setting default `result_type`
INSERT INTO `biomarker_results` (
    id, patient_id, document_id, source_job_id, biomarker, result_type, value, string_value, unit, reference_min, reference_max, is_flagged, observed_at, created_at, updated_at
)
SELECT
    id, patient_id, document_id, source_job_id, biomarker, 'numeric', value, NULL, unit, reference_min, reference_max, is_flagged, observed_at, created_at, updated_at
FROM `_biomarker_results_old`;

-- Step 4: Drop the old table
DROP TABLE `_biomarker_results_old`;

-- Step 5: Recreate indexes on the new table
CREATE INDEX `biomarker_results_patient_idx` ON `biomarker_results` (`patient_id`);
CREATE INDEX `biomarker_results_name_idx` ON `biomarker_results` (`biomarker`);
CREATE INDEX `biomarker_results_observed_idx` ON `biomarker_results` (`observed_at`);
CREATE INDEX `biomarker_results_type_idx` ON `biomarker_results` (`result_type`);
