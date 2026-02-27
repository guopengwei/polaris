ALTER TABLE `user` ADD COLUMN `is_proxy` integer NOT NULL DEFAULT 0;
ALTER TABLE `user` ADD COLUMN `proxy_owner_id` text REFERENCES `user`(`id`);
CREATE INDEX `user_proxy_owner_idx` ON `user`(`proxy_owner_id`);
