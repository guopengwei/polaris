CREATE TRIGGER history_command INSTEAD OF INSERT ON care_command WHEN NEW.kind IN ('context','contact','keepsake')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id AND actor=NEW.actor AND session_id=NEW.session_id AND scope='patient');
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='keepsake' AND NEW.input->>'designated' IS NOT 1;
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO plan_entries(id,case_id,entry) VALUES(NEW.id,NEW.case_id,NEW.input);
END;
