CREATE TABLE `__new_rateLimit` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`count` integer NOT NULL,
	`lastRequest` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_rateLimit` (`id`, `key`, `count`, `lastRequest`)
SELECT `id`, `key`, `count`, `lastRequest`
FROM (
	SELECT
		`id`,
		`key`,
		`count`,
		`lastRequest`,
		row_number() OVER (
			PARTITION BY `key`
			ORDER BY `lastRequest` DESC, `count` DESC, `id` DESC
		) AS `row_rank`
	FROM `rateLimit`
	WHERE typeof(`id`) = 'text'
		AND length(trim(`id`)) > 0
		AND typeof(`key`) = 'text'
		AND length(trim(`key`)) > 0
		AND typeof(`count`) = 'integer'
		AND `count` > 0
		AND typeof(`lastRequest`) = 'integer'
		AND `lastRequest` > 0
)
WHERE `row_rank` = 1;--> statement-breakpoint
DROP TABLE `rateLimit`;--> statement-breakpoint
ALTER TABLE `__new_rateLimit` RENAME TO `rateLimit`;--> statement-breakpoint
CREATE UNIQUE INDEX `rateLimit_key_unique` ON `rateLimit` (`key`);--> statement-breakpoint
CREATE INDEX `rateLimit_last_request_idx` ON `rateLimit` (`lastRequest`);--> statement-breakpoint
CREATE INDEX `rateLimit_count_idx` ON `rateLimit` (`count`);
