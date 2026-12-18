CREATE TABLE `circle_refreshes` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`post` text NOT NULL,
	`grant_id` text NOT NULL,
	`due` integer NOT NULL,
	FOREIGN KEY (`case_id`,`post`) REFERENCES `circle_updates`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `circle_change` ON `circle_refreshes` (`post`,`grant_id`);--> statement-breakpoint
CREATE INDEX `circle_due` ON `circle_refreshes` (`due`,`id`);--> statement-breakpoint
CREATE TABLE `circle_stops` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`post` text NOT NULL,
	`grant_id` text NOT NULL,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`post`) REFERENCES `circle_updates`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`post`,`grant_id`) REFERENCES `circle_audience`(`post`,`grant_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stop_once` ON `circle_stops` (`post`,`grant_id`);
--> statement-breakpoint
-- Keep the original recipients intact. A stop on a root also applies to
-- existing replies. A reader returning after verification cannot see any
-- reply sent while their grant was absent from the reviewed audience.
CREATE VIEW circle_members AS
 SELECT a.case_id,a.grant_id,a.actor,u.name FROM care_access a
 JOIN user u ON u.id=a.actor AND u.emailVerified=1
 WHERE a.scope IN ('view','coordinate','manage');
--> statement-breakpoint
CREATE VIEW active_circle_audience AS
 SELECT t.case_id,t.post,t.grant_id,p.parent FROM circle_audience t
 JOIN circle_updates p ON p.id=t.post AND p.case_id=t.case_id
 WHERE NOT EXISTS(SELECT 1 FROM circle_stops s WHERE s.post=coalesce(p.parent,p.id) AND s.grant_id=t.grant_id);
--> statement-breakpoint
CREATE VIEW visible_circle_readers AS
 SELECT a.*,m.actor,m.name FROM active_circle_audience a JOIN circle_members m
 ON m.case_id=a.case_id AND m.grant_id=a.grant_id;
--> statement-breakpoint
CREATE VIEW removable_circle_readers AS
 SELECT a.case_id,a.post,a.grant_id,u.name,u.emailVerified verified
 FROM active_circle_audience a JOIN care_cases c ON c.id=a.case_id
 JOIN care_events e ON e.id=a.post AND e.actor=c.patient
 JOIN care_grants g ON g.id=a.grant_id AND g.revoked IS NULL
 JOIN user u ON u.id=g.member WHERE a.parent IS NULL;
--> statement-breakpoint
CREATE TRIGGER stop_discussion INSTEAD OF INSERT ON care_command WHEN NEW.kind='stopCircle'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE json_type(NEW.input,'$.confirmed') IS NOT 'true'
 OR NOT EXISTS(SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id
 AND actor=NEW.actor AND session_id=NEW.session_id AND scope='patient');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO circle_stops(id,case_id,post,grant_id)
 SELECT NEW.id,case_id,post,grant_id FROM removable_circle_readers
 WHERE case_id=NEW.case_id AND post=NEW.input->>'post' AND grant_id=NEW.input->>'grant';
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>1;
 INSERT INTO circle_refreshes(id,case_id,post,grant_id,due)
 VALUES(lower(hex(randomblob(16))),NEW.case_id,NEW.input->>'post',NEW.input->>'grant',unixepoch())
 ON CONFLICT(post,grant_id) DO UPDATE SET id=excluded.id,due=excluded.due;
END;
--> statement-breakpoint
CREATE TRIGGER keep_circle_stop BEFORE UPDATE ON circle_stops
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
--> statement-breakpoint
CREATE TRIGGER retain_circle_stop BEFORE DELETE ON circle_stops
WHEN NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id AND state='cleared')
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
--> statement-breakpoint
CREATE TRIGGER circle_grant_loss AFTER UPDATE OF revoked ON care_grants
WHEN OLD.revoked IS NULL AND NEW.revoked IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=NEW.case_id)
BEGIN
 INSERT INTO circle_refreshes(id,case_id,post,grant_id,due)
 SELECT lower(hex(randomblob(16))),case_id,post,grant_id,unixepoch() FROM active_circle_audience
 WHERE grant_id=NEW.id AND parent IS NULL
 ON CONFLICT(post,grant_id) DO UPDATE SET id=excluded.id,due=excluded.due;
END;
--> statement-breakpoint
CREATE TRIGGER circle_identity_change AFTER UPDATE OF emailVerified ON user
WHEN NEW.emailVerified IS NOT OLD.emailVerified
BEGIN
 INSERT INTO circle_refreshes(id,case_id,post,grant_id,due)
 SELECT lower(hex(randomblob(16))),a.case_id,a.post,a.grant_id,unixepoch()
 FROM active_circle_audience a JOIN care_grants g ON g.id=a.grant_id
 WHERE g.member=NEW.id AND g.revoked IS NULL AND a.parent IS NULL
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=a.case_id)
 ON CONFLICT(post,grant_id) DO UPDATE SET id=excluded.id,due=excluded.due;
END;
--> statement-breakpoint
DROP TRIGGER circle_command;
--> statement-breakpoint
CREATE TRIGGER circle_command INSTEAD OF INSERT ON care_command WHEN NEW.kind='update'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions a WHERE a.case_id=NEW.case_id AND a.session_id=NEW.session_id AND a.actor=NEW.actor
 AND (a.scope='patient' OR (a.scope='coordinate' AND a.grant_id IN (SELECT value FROM json_each(NEW.input,'$.recipients'))
 AND (NEW.input->>'parent' IS NOT NULL OR json_array_length(NEW.input,'$.recipients')=1))));
 SELECT RAISE(ABORT,'stale_grant') WHERE json_type(NEW.input,'$.recipients') IS NOT 'array'
 OR json_array_length(NEW.input,'$.recipients') NOT BETWEEN 1 AND 12;
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.input->>'parent' IS NOT NULL AND
 (SELECT count(*) FROM visible_circle_readers WHERE case_id=NEW.case_id AND post=NEW.input->>'parent'
 AND parent IS NULL)<>json_array_length(NEW.input,'$.recipients');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO circle_updates(id,case_id,parent,body) VALUES(NEW.id,NEW.case_id,NEW.input->>'parent',NEW.input->>'text');
 INSERT INTO circle_audience(case_id,post,grant_id)
 SELECT a.case_id,NEW.id,a.grant_id FROM circle_members a WHERE a.case_id=NEW.case_id
 AND a.grant_id IN (SELECT value FROM json_each(NEW.input,'$.recipients') WHERE type='text')
 AND (NEW.input->>'parent' IS NULL OR EXISTS(SELECT 1 FROM visible_circle_readers
 WHERE post=NEW.input->>'parent' AND grant_id=a.grant_id AND parent IS NULL));
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>json_array_length(NEW.input,'$.recipients');
END;
