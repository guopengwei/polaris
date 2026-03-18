ALTER TABLE `user`
ADD COLUMN `is_professional` integer NOT NULL DEFAULT 0;

ALTER TABLE `user`
ADD COLUMN `professional_granted_by` text;

ALTER TABLE `user`
ADD COLUMN `professional_granted_at` integer;
