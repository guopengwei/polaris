ALTER TABLE `patient_caregivers`
ADD COLUMN `access_level` text NOT NULL DEFAULT 'view';
