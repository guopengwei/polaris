CREATE TABLE `case_lifecycle` (
	`case_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`archived` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `plan_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`entry` text NOT NULL,
	`replaces` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`replaces`) REFERENCES `plan_entries`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `plan_entries_replaces_unique` ON `plan_entries` (`replaces`);--> statement-breakpoint
CREATE UNIQUE INDEX `plan_case` ON `plan_entries` (`case_id`,`id`);
--> statement-breakpoint
CREATE TRIGGER block_archived_work BEFORE INSERT ON care_events
WHEN NEW.kind<>'restore' AND EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=NEW.case_id AND archived=1)
BEGIN
 SELECT RAISE(ABORT,'stale_case');
END;
--> statement-breakpoint
CREATE TRIGGER plan_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('archive','restore','comfort','dose','visit','goal','directive','pulse','question')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
  SELECT 1 FROM session s JOIN user u ON s.userId=u.id JOIN care_access a ON a.actor=u.id
  WHERE s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch()
  AND a.case_id=NEW.case_id AND ((a.scope='patient' AND NEW.kind<>'pulse') OR (a.scope='coordinate' AND NEW.kind='pulse'))
 );
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind IN ('archive','restore') AND (
  NEW.input->>'confirmed' IS NOT 1 OR NEW.input->>'revision' IS NOT COALESCE((SELECT revision FROM case_lifecycle WHERE case_id=NEW.case_id),0)
  OR (NEW.kind='restore' AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=NEW.case_id AND archived=1))
 );
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.input->>'replaces' IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM plan_entries p JOIN care_events e ON e.id=p.id
  WHERE p.case_id=NEW.case_id AND p.id=NEW.input->>'replaces' AND e.kind=NEW.kind AND e.actor=NEW.actor
  AND NOT EXISTS(SELECT 1 FROM plan_entries newer WHERE newer.replaces=p.id)
 );
 SELECT RAISE(ABORT,'similar_dose') WHERE NEW.kind='dose' AND NEW.input->>'reviewed' IS NOT 1 AND EXISTS (
  SELECT 1 FROM plan_entries p JOIN care_events e ON e.id=p.id WHERE e.case_id=NEW.case_id AND e.kind='dose'
  AND lower(p.entry->>'text')=lower(NEW.input->>'text')
  AND abs(unixepoch(p.entry->>'at')-unixepoch(NEW.input->>'at'))<3600
  AND p.id IS NOT (NEW.input->>'replaces') AND NOT EXISTS(SELECT 1 FROM plan_entries newer WHERE newer.replaces=p.id)
 );
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO plan_entries(id,case_id,entry,replaces)
 SELECT NEW.id,NEW.case_id,NEW.input,NEW.input->>'replaces' WHERE NEW.kind NOT IN ('archive','restore');
 INSERT INTO case_lifecycle(case_id,revision,archived)
 SELECT NEW.case_id,1,NEW.kind='archive' WHERE NEW.kind IN ('archive','restore')
 ON CONFLICT(case_id) DO UPDATE SET revision=revision+1,archived=excluded.archived;
 UPDATE care_invitations SET expires=unixepoch() WHERE NEW.kind='archive' AND case_id=NEW.case_id AND accepted IS NULL;
 UPDATE care_grants SET revoked=unixepoch(),confirmed=NULL WHERE NEW.kind='archive' AND case_id=NEW.case_id AND revoked IS NULL;
 UPDATE notification_intents SET state='suppressed' WHERE NEW.kind='archive' AND state='pending'
 AND id IN (SELECT id FROM care_escalations WHERE case_id=NEW.case_id);
END;
