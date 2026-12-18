-- A reviewed copy has its own receipt. There is deliberately no link
-- from a Circle post to a private turn, consent or audio session.
CREATE TRIGGER share_companion_copy INSTEAD OF INSERT ON care_command
WHEN NEW.kind='shareDraft'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions WHERE session_id=NEW.session_id AND actor=NEW.actor
 AND case_id=NEW.case_id AND scope='patient');
 SELECT RAISE(ABORT,'stale_case') WHERE json_type(NEW.input,'$.reviewed') IS NOT 'true'
 OR json_type(NEW.input,'$.confirmed') IS NOT 'true'
 OR json_type(NEW.input,'$.text') IS NOT 'text'
 OR length(trim(NEW.input->>'text')) NOT BETWEEN 1 AND 2000;
 SELECT RAISE(ABORT,'stale_grant') WHERE json_type(NEW.input,'$.recipients') IS NOT 'array'
 OR json_array_length(NEW.input,'$.recipients') NOT BETWEEN 1 AND 12;
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO circle_updates(id,case_id,body) VALUES(NEW.id,NEW.case_id,NEW.input->>'text');
 INSERT INTO circle_audience(case_id,post,grant_id)
 SELECT a.case_id,NEW.id,a.grant_id FROM care_access a JOIN user u ON u.id=a.actor AND u.emailVerified=1
 WHERE a.case_id=NEW.case_id AND a.scope IN ('view','manage','coordinate')
 AND a.grant_id IN (SELECT value FROM json_each(NEW.input,'$.recipients') WHERE type='text');
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>json_array_length(NEW.input,'$.recipients');
END;
