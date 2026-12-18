CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`userId` text NOT NULL,
	`providerId` text NOT NULL,
	`accountId` text NOT NULL,
	`password` text,
	`accessToken` text,
	`refreshToken` text,
	`idToken` text,
	`accessTokenExpiresAt` integer,
	`refreshTokenExpiresAt` integer,
	`scope` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `account_identity` ON `account` (`providerId`,`accountId`);--> statement-breakpoint
CREATE TABLE `care_cases` (
	`id` text PRIMARY KEY NOT NULL,
	`patient` text NOT NULL,
	FOREIGN KEY (`patient`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `care_cases_patient_unique` ON `care_cases` (`patient`);--> statement-breakpoint
CREATE TABLE `care_events` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`actor` text NOT NULL,
	`kind` text NOT NULL,
	`request_key` text NOT NULL,
	`digest` text NOT NULL,
	`recorded` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `event_retry` ON `care_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `event_case` ON `care_events` (`case_id`,`id`);--> statement-breakpoint
CREATE TABLE `care_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`member` text NOT NULL,
	`invitation` text NOT NULL,
	`scope` text NOT NULL,
	`confirmed` integer,
	`revoked` integer,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`invitation`) REFERENCES `care_invitations`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `care_grants_invitation_unique` ON `care_grants` (`invitation`);--> statement-breakpoint
CREATE UNIQUE INDEX `grant_case` ON `care_grants` (`case_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `current_grant` ON `care_grants` (`member`,`case_id`) WHERE "care_grants"."revoked" is null;--> statement-breakpoint
CREATE TABLE `care_invitations` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`recipient` text NOT NULL,
	`scope` text NOT NULL,
	`expires` integer NOT NULL,
	`accepted` integer,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invitation_case` ON `care_invitations` (`case_id`,`id`);--> statement-breakpoint
CREATE INDEX `open_invites` ON `care_invitations` (`recipient`,`expires`);--> statement-breakpoint
CREATE TABLE `rateLimit` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`count` integer NOT NULL,
	`lastRequest` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rateLimit_key_unique` ON `rateLimit` (`key`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`userId` text NOT NULL,
	`token` text NOT NULL,
	`expiresAt` integer NOT NULL,
	`ipAddress` text,
	`userAgent` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_user` ON `session` (`userId`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`emailVerified` integer NOT NULL,
	`image` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expiresAt` integer NOT NULL,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);

--> statement-breakpoint
CREATE VIEW care_access AS
 SELECT id AS case_id,patient AS actor,NULL AS grant_id,'patient' AS scope FROM care_cases
 UNION ALL
 SELECT case_id,member,id,CASE WHEN scope='manage' AND confirmed IS NULL THEN 'view' ELSE scope END
 FROM care_grants WHERE revoked IS NULL;
--> statement-breakpoint
-- Commands are ephemeral. The audit keeps the digest and identity only.
CREATE VIEW care_command AS SELECT NULL AS id,NULL AS case_id,NULL AS actor,NULL AS session_id,
 NULL AS request_key,NULL AS kind,NULL AS digest,NULL AS input WHERE 0;
--> statement-breakpoint
CREATE TRIGGER membership_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('invite','accept','revoke','confirm')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
  SELECT 1 FROM session s JOIN user u ON s.userId=u.id WHERE s.id=NEW.session_id AND u.id=NEW.actor
  AND u.emailVerified=1 AND s.expiresAt>unixepoch()
  AND (EXISTS(SELECT 1 FROM care_cases WHERE id=NEW.case_id AND patient=u.id)
   OR (NEW.kind='accept' AND EXISTS(SELECT 1 FROM care_invitations WHERE case_id=NEW.case_id
    AND id=NEW.input->>'invitation' AND recipient=u.email AND expires>unixepoch() AND accepted IS NULL)))
 );
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.kind IN ('revoke','confirm') AND NOT EXISTS(
  SELECT 1 FROM care_grants WHERE case_id=NEW.case_id AND id=NEW.input->>'grant' AND revoked IS NULL
  AND (NEW.kind='revoke' OR (scope='manage' AND confirmed IS NULL))
 );
 SELECT RAISE(ABORT,'invalid_invitation') WHERE NEW.kind='invite' AND (
  EXISTS(SELECT 1 FROM care_access a JOIN user u ON u.id=a.actor WHERE a.case_id=NEW.case_id AND u.email=NEW.input->>'recipient')
  OR EXISTS(SELECT 1 FROM care_invitations WHERE case_id=NEW.case_id AND recipient=NEW.input->>'recipient' AND accepted IS NULL AND expires>unixepoch())
 );
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO care_invitations(id,case_id,recipient,scope,expires)
 SELECT NEW.id,NEW.case_id,NEW.input->>'recipient',NEW.input->>'scope',unixepoch()+86400 WHERE NEW.kind='invite';
 INSERT INTO care_grants(id,case_id,member,invitation,scope)
 SELECT NEW.id,case_id,NEW.actor,id,scope FROM care_invitations
 WHERE NEW.kind='accept' AND case_id=NEW.case_id AND id=NEW.input->>'invitation'
 AND recipient=(SELECT email FROM user WHERE id=NEW.actor) AND expires>unixepoch() AND accepted IS NULL;
 SELECT RAISE(ABORT,'access_lost') WHERE NEW.kind='accept' AND changes()<>1;
 UPDATE care_invitations SET accepted=unixepoch() WHERE NEW.kind='accept' AND case_id=NEW.case_id AND id=NEW.input->>'invitation';
 UPDATE care_grants SET revoked=unixepoch(),confirmed=NULL WHERE NEW.kind='revoke' AND case_id=NEW.case_id AND id=NEW.input->>'grant';
 UPDATE care_grants SET confirmed=unixepoch() WHERE NEW.kind='confirm' AND case_id=NEW.case_id AND id=NEW.input->>'grant';
END;
