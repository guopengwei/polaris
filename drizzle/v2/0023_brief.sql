ALTER TABLE `source_assignments` ADD `brief` text;
--> statement-breakpoint
DROP TRIGGER source_command;
--> statement-breakpoint
CREATE TRIGGER source_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('shareSource','inspect','attest')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM session s JOIN user u ON s.userId=u.id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch());
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO source_assignments(id,case_id,grant_id,credential,decision,brief)
 SELECT NEW.id,c.id,p.grant_id,p.credential,r.id,NEW.input->>'brief' FROM care_cases c JOIN assigned_physicians p ON c.id=p.case_id
 JOIN record_decisions r ON r.case_id=c.id JOIN care_documents d ON d.id=r.document AND d.revision=r.revision
 WHERE NEW.kind='shareSource' AND c.id=NEW.case_id AND c.patient=NEW.actor
 AND (json_type(NEW.input,'$.brief') IS NULL OR json_type(NEW.input,'$.brief.reviewed')='true')
 AND p.grant_id=NEW.input->>'grant' AND r.id=NEW.input->>'decision' AND d.status='accepted';
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='shareSource' AND changes()<>1;
 UPDATE source_assignments SET inspected=coalesce(inspected,NEW.id)
 WHERE NEW.kind='inspect' AND id IN(SELECT id FROM current_assignments WHERE member=NEW.actor AND case_id=NEW.case_id
 AND id=NEW.input->>'assignment' AND digest=NEW.input->>'digest');
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='inspect' AND changes()<>1;
 UPDATE source_assignments SET attested=NEW.id,reply=NEW.input->>'reply'
 WHERE NEW.kind='attest' AND inspected IS NOT NULL AND attested IS NULL AND NEW.input->>'reviewed'=1
 AND id IN(SELECT id FROM current_assignments WHERE member=NEW.actor AND case_id=NEW.case_id AND id=NEW.input->>'assignment');
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='attest' AND changes()<>1;
END;
