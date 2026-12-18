CREATE TABLE `question_copies` (
	`post` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`question` text NOT NULL,
	FOREIGN KEY (`case_id`,`post`) REFERENCES `circle_updates`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`question`) REFERENCES `plan_entries`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade
);

--> statement-breakpoint
-- Status changes append a revision without changing the question text.
-- plan_command already guards the owner, case and single current head.
CREATE TRIGGER guard_question_revision BEFORE INSERT ON plan_entries
WHEN NEW.entry->>'kind'='question'
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE
 (NEW.replaces IS NULL AND json_type(NEW.entry,'$.asked') IS NOT NULL)
 OR (NEW.replaces IS NOT NULL AND NOT EXISTS(
   SELECT 1 FROM plan_entries p WHERE p.case_id=NEW.case_id AND p.id=NEW.replaces
   AND p.entry->>'kind'='question' AND p.entry->>'text'=NEW.entry->>'text'
   AND json_type(NEW.entry,'$.asked') IN ('true','false')
   AND coalesce(p.entry->>'asked',0)<>NEW.entry->>'asked'));
END;
--> statement-breakpoint
CREATE TRIGGER share_visit_question INSTEAD OF INSERT ON care_command
WHEN NEW.kind='shareQuestion'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions WHERE session_id=NEW.session_id AND actor=NEW.actor
 AND case_id=NEW.case_id AND scope='patient');
 SELECT RAISE(ABORT,'stale_case') WHERE json_type(NEW.input,'$.reviewed') IS NOT 'true'
 OR json_type(NEW.input,'$.confirmed') IS NOT 'true'
 OR NOT EXISTS(
   SELECT 1 FROM plan_entries p JOIN care_events e ON e.id=p.id AND e.case_id=p.case_id
   WHERE p.case_id=NEW.case_id AND p.id=NEW.input->>'question' AND e.actor=NEW.actor
   AND e.kind='question' AND p.entry->>'kind'='question' AND coalesce(p.entry->>'asked',0)=0
   AND p.entry->>'text'=NEW.input->>'text'
   AND NOT EXISTS(SELECT 1 FROM plan_entries n WHERE n.replaces=p.id));
 SELECT RAISE(ABORT,'stale_grant') WHERE json_type(NEW.input,'$.recipients') IS NOT 'array'
 OR json_array_length(NEW.input,'$.recipients') NOT BETWEEN 1 AND 12;
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO circle_updates(id,case_id,body) VALUES(NEW.id,NEW.case_id,NEW.input->>'text');
 INSERT INTO question_copies(post,case_id,question) VALUES(NEW.id,NEW.case_id,NEW.input->>'question');
 INSERT INTO circle_audience(case_id,post,grant_id)
 SELECT a.case_id,NEW.id,a.grant_id FROM care_access a JOIN user u ON u.id=a.actor AND u.emailVerified=1
 WHERE a.case_id=NEW.case_id AND a.scope IN ('view','manage','coordinate')
 AND a.grant_id IN (SELECT value FROM json_each(NEW.input,'$.recipients') WHERE type='text');
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>json_array_length(NEW.input,'$.recipients');
END;
