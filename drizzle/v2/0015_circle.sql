CREATE TABLE `circle_audience` (
	`case_id` text NOT NULL,
	`post` text NOT NULL,
	`grant_id` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`post`) REFERENCES `circle_updates`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `circle_readers` ON `circle_audience` (`post`,`grant_id`);--> statement-breakpoint
CREATE TABLE `circle_updates` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`parent` text,
	`body` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`parent`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `circle_post` ON `circle_updates` (`case_id`,`id`);
--> statement-breakpoint
CREATE TRIGGER circle_command INSTEAD OF INSERT ON care_command WHEN NEW.kind='update'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions a WHERE a.case_id=NEW.case_id AND a.session_id=NEW.session_id AND a.actor=NEW.actor
 AND (a.scope='patient' OR (a.scope='coordinate' AND a.grant_id IN (SELECT value FROM json_each(NEW.input,'$.recipients'))
 AND (NEW.input->>'parent' IS NOT NULL OR json_array_length(NEW.input,'$.recipients')=1))));
 SELECT RAISE(ABORT,'stale_grant') WHERE json_array_length(NEW.input,'$.recipients') NOT BETWEEN 1 AND 12;
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.input->>'parent' IS NOT NULL AND
 (SELECT count(*) FROM circle_updates p JOIN circle_audience t ON t.post=p.id JOIN care_access a ON a.grant_id=t.grant_id
 WHERE p.case_id=NEW.case_id AND p.id=NEW.input->>'parent' AND p.parent IS NULL)<>json_array_length(NEW.input,'$.recipients');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO circle_updates(id,case_id,parent,body) VALUES(NEW.id,NEW.case_id,NEW.input->>'parent',NEW.input->>'text');
 INSERT INTO circle_audience(case_id,post,grant_id)
 SELECT a.case_id,NEW.id,a.grant_id FROM care_access a JOIN json_each(NEW.input,'$.recipients') j ON a.grant_id=j.value
 WHERE a.case_id=NEW.case_id AND a.scope IN ('view','manage','coordinate')
 AND (NEW.input->>'parent' IS NULL OR EXISTS(SELECT 1 FROM circle_audience WHERE post=NEW.input->>'parent' AND grant_id=a.grant_id));
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>json_array_length(NEW.input,'$.recipients');
END;
