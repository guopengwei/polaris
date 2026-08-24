PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_account` (
	`id` text PRIMARY KEY NOT NULL,
	`issuer` text NOT NULL,
	`accountId` text NOT NULL,
	`providerId` text NOT NULL,
	`userId` text NOT NULL,
	`accessToken` text,
	`refreshToken` text,
	`idToken` text,
	`accessTokenExpiresAt` integer,
	`refreshTokenExpiresAt` integer,
	`scope` text,
	`password` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
INSERT INTO `__new_account` (
	`id`,
	`issuer`,
	`accountId`,
	`providerId`,
	`userId`,
	`accessToken`,
	`refreshToken`,
	`idToken`,
	`accessTokenExpiresAt`,
	`refreshTokenExpiresAt`,
	`scope`,
	`password`,
	`createdAt`,
	`updatedAt`
)
SELECT
	`id`,
	CASE
		WHEN `providerId` = 'credential' THEN 'local:credential'
		WHEN `providerId` = 'google' THEN 'https://accounts.google.com'
		ELSE 'local:oauth:' || `providerId`
	END,
	CASE WHEN `providerId` = 'credential' THEN `userId` ELSE `accountId` END,
	`providerId`,
	`userId`,
	`accessToken`,
	`refreshToken`,
	`idToken`,
	`accessTokenExpiresAt`,
	`refreshTokenExpiresAt`,
	`scope`,
	`password`,
	`createdAt`,
	`updatedAt`
FROM `account`;--> statement-breakpoint
DROP TABLE `account`;--> statement-breakpoint
ALTER TABLE `__new_account` RENAME TO `account`;--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`userId`);--> statement-breakpoint
CREATE UNIQUE INDEX `account_issuer_accountId_uidx` ON `account` (`issuer`,`accountId`);--> statement-breakpoint
PRAGMA foreign_keys=ON;
