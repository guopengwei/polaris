CREATE TABLE `helper_audience` (
	`case_id` text NOT NULL,
	`request` text NOT NULL,
	`choice` text NOT NULL,
	FOREIGN KEY (`case_id`,`request`) REFERENCES `helper_requests`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`choice`) REFERENCES `support_choices`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `helper_target` ON `helper_audience` (`request`,`choice`);--> statement-breakpoint
CREATE INDEX `helper_incoming` ON `helper_audience` (`choice`);--> statement-breakpoint
CREATE TABLE `helper_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`grant_id` text NOT NULL,
	`body` text NOT NULL,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `helper_request_case` ON `helper_requests` (`case_id`,`id`);--> statement-breakpoint
CREATE INDEX `helper_request_grant` ON `helper_requests` (`grant_id`);--> statement-breakpoint
CREATE TABLE `support_choices` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`grant_id` text NOT NULL,
	`enabled` integer NOT NULL,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `choice_case` ON `support_choices` (`case_id`,`id`);--> statement-breakpoint
CREATE INDEX `choice_grant` ON `support_choices` (`grant_id`);
--> statement-breakpoint
-- Helpers may publish only their own availability. Even the same grant
-- opting in again gets a new audience identity.
CREATE VIEW available_helpers AS
 SELECT c.id,c.case_id,c.grant_id,u.name
 FROM support_choices c JOIN care_grants g ON g.case_id=c.case_id AND g.id=c.grant_id
 JOIN user u ON u.id=g.member AND u.emailVerified=1
 WHERE c.enabled=1 AND g.scope='coordinate' AND g.revoked IS NULL
 AND NOT EXISTS(SELECT 1 FROM support_choices newer WHERE newer.grant_id=c.grant_id AND newer.rowid>c.rowid)
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle l WHERE l.case_id=c.case_id AND l.archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=c.case_id);
--> statement-breakpoint
CREATE VIEW helper_readers AS
 SELECT case_id,id,grant_id FROM helper_requests
 UNION ALL
 SELECT a.case_id,a.request,h.grant_id FROM helper_audience a
 JOIN available_helpers h ON h.case_id=a.case_id AND h.id=a.choice;
--> statement-breakpoint
CREATE TRIGGER helper_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('supportAvailability','helperSupport')
BEGIN
 SELECT RAISE(ABORT,'stale_grant') WHERE NOT EXISTS(
  SELECT 1 FROM verified_case_sessions a WHERE a.case_id=NEW.case_id AND a.actor=NEW.actor
  AND a.session_id=NEW.session_id AND a.scope='coordinate' AND a.grant_id=NEW.input->>'grant');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO support_choices(id,case_id,grant_id,enabled)
 SELECT NEW.id,NEW.case_id,NEW.input->>'grant',NEW.input->>'enabled'
 WHERE NEW.kind='supportAvailability'
 AND NEW.input->>'prior' IS (SELECT id FROM support_choices WHERE grant_id=NEW.input->>'grant' ORDER BY rowid DESC LIMIT 1)
 AND NEW.input->>'enabled'=1-coalesce((SELECT enabled FROM support_choices WHERE grant_id=NEW.input->>'grant' ORDER BY rowid DESC LIMIT 1),0);
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.kind='supportAvailability' AND changes()<>1;
 INSERT INTO helper_requests(id,case_id,grant_id,body)
 SELECT NEW.id,NEW.case_id,NEW.input->>'grant',NEW.input->>'text'
 WHERE NEW.kind='helperSupport' AND NEW.input->>'reviewed'=1 AND json_array_length(NEW.input,'$.offers') BETWEEN 1 AND 12;
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.kind='helperSupport' AND changes()<>1;
 INSERT INTO helper_audience(case_id,request,choice)
 SELECT h.case_id,NEW.id,h.id FROM available_helpers h JOIN json_each(NEW.input,'$.offers') j ON j.value=h.id
 WHERE NEW.kind='helperSupport' AND h.case_id=NEW.case_id AND h.grant_id<>NEW.input->>'grant';
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.kind='helperSupport' AND changes()<>json_array_length(NEW.input,'$.offers');
END;
--> statement-breakpoint
CREATE TRIGGER erase_helper_requests AFTER UPDATE OF state ON case_erasure WHEN NEW.state='verified'
BEGIN
 DELETE FROM helper_requests WHERE case_id=NEW.case_id;
 DELETE FROM support_choices WHERE case_id=NEW.case_id;
END;
