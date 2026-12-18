DROP INDEX `assigned_decision`;--> statement-breakpoint
ALTER TABLE `source_assignments` ADD `stopped` text REFERENCES care_events(id);--> statement-breakpoint
ALTER TABLE `source_assignments` ADD `previous` text REFERENCES care_events(id);--> statement-breakpoint
CREATE UNIQUE INDEX `source_assignments_stopped_unique` ON `source_assignments` (`stopped`);--> statement-breakpoint
CREATE UNIQUE INDEX `open_source_decision` ON `source_assignments` (`decision`,`grant_id`,`credential`) WHERE "source_assignments"."stopped" IS NULL;
--> statement-breakpoint
DROP VIEW current_assignments;
--> statement-breakpoint
CREATE VIEW current_assignments AS
 SELECT a.*,p.member,d.digest,d.object_key,d.mime,r.quote,r.report_date FROM source_assignments a
 JOIN assigned_physicians p ON p.grant_id=a.grant_id AND p.credential=a.credential AND p.case_id=a.case_id
 JOIN record_decisions r ON r.id=a.decision AND r.case_id=a.case_id
 JOIN care_documents d ON d.id=r.document AND d.case_id=a.case_id AND d.revision=r.revision AND d.status='accepted'
 WHERE a.stopped IS NULL AND NOT EXISTS(SELECT 1 FROM case_lifecycle l WHERE l.case_id=a.case_id AND l.archived=1);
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
 INSERT INTO source_assignments(id,case_id,grant_id,credential,decision,brief,previous)
 SELECT NEW.id,c.id,p.grant_id,p.credential,r.id,NEW.input->>'brief',NEW.input->>'previous' FROM care_cases c JOIN assigned_physicians p ON c.id=p.case_id
 JOIN record_decisions r ON r.case_id=c.id JOIN care_documents d ON d.id=r.document AND d.revision=r.revision
 WHERE NEW.kind='shareSource' AND c.id=NEW.case_id AND c.patient=NEW.actor
 AND (json_type(NEW.input,'$.brief') IS NULL OR json_type(NEW.input,'$.brief.reviewed')='true')
 AND p.credential=NEW.input->>'credential'
 AND EXISTS(SELECT 1 FROM user u WHERE u.id=p.member AND u.emailVerified=1)
 AND (NEW.input->>'previous') IS (
   SELECT a.id FROM source_assignments a
   WHERE a.decision=r.id AND a.grant_id=p.grant_id AND a.credential=p.credential AND a.stopped IS NOT NULL
   ORDER BY a.rowid DESC LIMIT 1)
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
--> statement-breakpoint
CREATE TRIGGER stop_source_command INSTEAD OF INSERT ON care_command WHEN NEW.kind='stopSource'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
   SELECT 1 FROM verified_case_sessions WHERE actor=NEW.actor AND session_id=NEW.session_id AND case_id=NEW.case_id AND scope='patient');
 SELECT RAISE(ABORT,'stale_case') WHERE json_type(NEW.input,'$.confirmed') IS NOT 'true';
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 UPDATE source_assignments SET stopped=NEW.id
 WHERE id=NEW.input->>'assignment' AND case_id=NEW.case_id AND stopped IS NULL
 AND id IN(SELECT id FROM current_assignments WHERE case_id=NEW.case_id);
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER protect_source_stop BEFORE UPDATE OF stopped ON source_assignments
WHEN OLD.stopped IS NOT NULL OR NOT EXISTS(
 SELECT 1 FROM care_events e JOIN care_cases c ON c.id=e.case_id AND c.patient=e.actor
 WHERE e.id=NEW.stopped AND e.case_id=OLD.case_id AND e.kind='stopSource')
BEGIN
 SELECT RAISE(ABORT,'stale_case');
END;
--> statement-breakpoint
CREATE TRIGGER protect_source_recipient BEFORE UPDATE OF id,case_id,decision,credential,grant_id,previous ON source_assignments
BEGIN
 SELECT RAISE(ABORT,'stale_case');
END;
