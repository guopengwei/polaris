-- Contacts used to be append-only. Use the same unique revision link
-- as goals and wishes, retaining the history writer's other operations.
DROP TRIGGER history_command;
--> statement-breakpoint
CREATE TRIGGER history_command INSTEAD OF INSERT ON care_command WHEN NEW.kind IN ('context','contact','keepsake')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id AND actor=NEW.actor AND session_id=NEW.session_id AND scope='patient');
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='keepsake' AND NEW.input->>'designated' IS NOT 1;
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO plan_entries(id,case_id,entry,replaces)
 VALUES(NEW.id,NEW.case_id,NEW.input,CASE WHEN NEW.kind='contact' THEN NEW.input->>'replaces' END);
END;
--> statement-breakpoint
-- Removing a record closes its chain without changing the original text.
CREATE TRIGGER guard_care_preference BEFORE INSERT ON plan_entries
WHEN NEW.entry->>'kind' IN ('contact','goal','directive')
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.replaces IS NOT (NEW.entry->>'replaces')
 OR (json_type(NEW.entry,'$.retired') IS NOT NULL AND
  (NEW.replaces IS NULL OR json_type(NEW.entry,'$.retired') IS NOT 'true'))
 OR (NEW.replaces IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM plan_entries p
  JOIN care_events old_event ON old_event.id=p.id AND old_event.case_id=p.case_id
  JOIN care_events new_event ON new_event.id=NEW.id AND new_event.case_id=p.case_id
    AND old_event.actor=new_event.actor AND old_event.kind=new_event.kind
  WHERE p.id=NEW.replaces AND p.case_id=NEW.case_id
  AND p.entry->>'kind'=NEW.entry->>'kind'
  AND json_type(p.entry,'$.retired') IS NULL
  AND (json_type(NEW.entry,'$.retired') IS NULL OR
    (p.entry->>'text'=NEW.entry->>'text' AND p.entry->>'phone' IS NEW.entry->>'phone'))));
END;
