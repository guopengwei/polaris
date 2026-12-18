-- Record the explicit one-session permission without any audio or transcript.
CREATE TRIGGER consent_to_dictation INSTEAD OF INSERT ON care_command WHEN NEW.kind='dictation'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NEW.input->>'consent' IS NOT 1 OR NEW.input->>'policy' IS NOT 'device-only-v1' OR NOT EXISTS (
 SELECT 1 FROM session s JOIN user u ON s.userId=u.id JOIN care_cases c ON c.patient=u.id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch() AND c.id=NEW.case_id);
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
END;
