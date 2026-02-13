ALTER TABLE `user` ADD COLUMN `preferredLanguage` text;
--> statement-breakpoint
-- Backfill from legacy patient profile language when available.
UPDATE `user`
SET `preferredLanguage` = (
  SELECT pp.preferred_language
  FROM patient_profiles pp
  WHERE pp.patient_id = `user`.`id`
)
WHERE `preferredLanguage` IS NULL
  AND EXISTS (
    SELECT 1
    FROM patient_profiles pp
    WHERE pp.patient_id = `user`.`id`
      AND pp.preferred_language IS NOT NULL
      AND pp.preferred_language <> ''
  );

