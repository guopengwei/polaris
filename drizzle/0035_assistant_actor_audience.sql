ALTER TABLE `assistant_sessions` ADD `actor_id` text REFERENCES `user`(`id`) ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE `assistant_sessions` ADD `actor_role` text DEFAULT 'patient' NOT NULL;
--> statement-breakpoint
ALTER TABLE `assistant_sessions` ADD `audience` text DEFAULT 'private' NOT NULL;
--> statement-breakpoint
UPDATE `assistant_sessions`
SET
  `actor_id` = CASE WHEN `session_type` = 'patient' THEN `patient_id` ELSE NULL END,
  `actor_role` = CASE WHEN `session_type` = 'careteam' THEN 'caregiver' ELSE `session_type` END,
  `audience` = CASE WHEN `session_type` = 'careteam' THEN 'careteam' ELSE 'private' END;
--> statement-breakpoint
CREATE INDEX `assistant_sessions_actor_idx` ON `assistant_sessions` (`actor_id`);
--> statement-breakpoint
CREATE INDEX `assistant_sessions_patient_actor_idx` ON `assistant_sessions` (`patient_id`,`actor_id`);
--> statement-breakpoint
ALTER TABLE `assistant_messages` ADD `actor_id` text REFERENCES `user`(`id`) ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE `assistant_messages` ADD `actor_role` text;
--> statement-breakpoint
ALTER TABLE `assistant_messages` ADD `audience` text DEFAULT 'private' NOT NULL;
--> statement-breakpoint
UPDATE `assistant_messages`
SET
  `actor_id` = CASE
    WHEN `role` = 'user' AND COALESCE(
      (SELECT `audience` FROM `assistant_sessions` WHERE `assistant_sessions`.`id` = `assistant_messages`.`session_id`),
      'private'
    ) = 'private' THEN `patient_id`
    ELSE NULL
  END,
  `actor_role` = CASE
    WHEN `role` = 'user' AND COALESCE(
      (SELECT `audience` FROM `assistant_sessions` WHERE `assistant_sessions`.`id` = `assistant_messages`.`session_id`),
      'private'
    ) = 'careteam' THEN 'caregiver'
    WHEN `role` = 'user' THEN 'patient'
    ELSE `role`
  END,
  `audience` = COALESCE(
    (SELECT `audience` FROM `assistant_sessions` WHERE `assistant_sessions`.`id` = `assistant_messages`.`session_id`),
    'private'
  );
--> statement-breakpoint
CREATE INDEX `assistant_messages_actor_idx` ON `assistant_messages` (`actor_id`);
