CREATE TABLE `keepsake_audience` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`entry` text NOT NULL,
	`grant_id` text NOT NULL,
	`stopped` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`stopped`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`entry`) REFERENCES `plan_entries`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `live_keepsake_reader` ON `keepsake_audience` (`entry`,`grant_id`) WHERE "keepsake_audience"."stopped" IS NULL;--> statement-breakpoint
CREATE INDEX `keepsake_grant` ON `keepsake_audience` (`case_id`,`grant_id`);
--> statement-breakpoint
-- A change of verified identity ends evidence, including nominations.
-- Re-verification must not resurrect an older term after a transfer.
CREATE TRIGGER expire_proxy_identity AFTER UPDATE OF email,emailVerified ON user
WHEN NEW.email<>OLD.email OR NEW.emailVerified=0
BEGIN
 UPDATE proxy_terms SET expires=0 WHERE ended IS NULL AND grant_id IN(SELECT id FROM care_grants WHERE member=NEW.id);
END;
--> statement-breakpoint
CREATE VIEW shared_keepsakes AS
 SELECT a.id,a.case_id,a.grant_id,a.entry,u.name,p.entry->>'text' AS body
 FROM keepsake_audience a JOIN care_access g ON g.grant_id=a.grant_id AND a.case_id=g.case_id
 JOIN user u ON u.id=g.actor JOIN plan_entries p ON p.case_id=a.case_id AND p.id=a.entry
 WHERE a.stopped IS NULL AND u.emailVerified=1 AND g.scope IN ('coordinate','manage','view')
 AND p.entry->>'kind'='keepsake' AND p.entry->>'designated'=1
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=a.case_id AND archived=1);
--> statement-breakpoint
CREATE TRIGGER keepsake_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('shareMemory','stopMemory')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NEW.input->>'confirmed' IS NOT 1 OR NOT EXISTS (
 SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id AND actor=NEW.actor AND session_id=NEW.session_id AND scope='patient');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO keepsake_audience(id,case_id,entry,grant_id)
 SELECT NEW.id,NEW.case_id,p.id,g.grant_id FROM plan_entries p JOIN care_access g ON p.case_id=g.case_id
 JOIN user u ON u.id=g.actor AND u.emailVerified=1
 WHERE NEW.kind='shareMemory' AND p.case_id=NEW.case_id AND g.grant_id=NEW.input->>'grant'
 AND p.id=NEW.input->>'entry' AND g.scope IN ('coordinate','manage','view')
 AND p.entry->>'kind'='keepsake' AND p.entry->>'designated'=1;
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='shareMemory' AND changes()<>1;
 UPDATE keepsake_audience SET stopped=NEW.id
 WHERE NEW.kind='stopMemory' AND case_id=NEW.case_id AND id=NEW.input->>'share'
 AND grant_id=NEW.input->>'grant' AND stopped IS NULL;
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='stopMemory' AND changes()<>1;
END;
