CREATE TABLE `companion_turns` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`revision` integer NOT NULL,
	`language` text,
	`text` text,
	`reply` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "turn_body" CHECK(("companion_turns"."text" IS NULL AND "companion_turns"."reply" IS NULL AND "companion_turns"."language" IS NULL) OR
    ("companion_turns"."text" IS NOT NULL AND "companion_turns"."reply" IS NOT NULL AND "companion_turns"."language" IS NOT NULL AND length("companion_turns"."text") BETWEEN 1 AND 2000 AND length("companion_turns"."reply")>0 AND "companion_turns"."language" IN ('en','zh','ar')))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `turn_revision` ON `companion_turns` (`case_id`,`revision`);
--> statement-breakpoint
CREATE TRIGGER companion_command INSTEAD OF INSERT ON care_command WHEN NEW.kind IN ('saveTurn','clearThread')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
 SELECT 1 FROM verified_case_sessions WHERE actor=NEW.actor AND session_id=NEW.session_id AND case_id=NEW.case_id AND scope='patient')
 OR (NEW.kind='saveTurn' AND (NEW.input->>'reviewed' IS NOT 1 OR NEW.input->>'reply' IS NULL))
 OR (NEW.kind='clearThread' AND (NEW.input->>'confirmed' IS NOT 1 OR NEW.input->>'after' IS NULL));
 SELECT RAISE(ABORT,'stale_case') WHERE (NEW.input->>'after') IS NOT
 (SELECT id FROM companion_turns WHERE case_id=NEW.case_id ORDER BY revision DESC LIMIT 1);
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO companion_turns(id,case_id,revision,language,text,reply)
 SELECT NEW.id,NEW.case_id,coalesce(max(revision),0)+1,NEW.input->>'language',NEW.input->>'text',NEW.input->>'reply'
 FROM companion_turns WHERE case_id=NEW.case_id;
 DELETE FROM companion_turns WHERE NEW.kind='clearThread' AND case_id=NEW.case_id AND id<>NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER erase_companion AFTER UPDATE OF state ON case_erasure WHEN NEW.state='verified'
BEGIN
 DELETE FROM companion_turns WHERE case_id=NEW.case_id;
END;
