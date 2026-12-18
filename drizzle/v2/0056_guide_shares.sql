CREATE TABLE `guide_shares` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`artifact` text NOT NULL,
	`grant_id` text NOT NULL,
	`credential` text NOT NULL,
	`assignments` text NOT NULL,
	`previous` text,
	`stopped` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`artifact`) REFERENCES `ai_artifacts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`credential`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`previous`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`stopped`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "guide_assignments" CHECK(json_type("guide_shares"."assignments")='array' AND json_array_length("guide_shares"."assignments")>0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guide_shares_stopped_unique` ON `guide_shares` (`stopped`);--> statement-breakpoint
CREATE INDEX `guide_by_recipient` ON `guide_shares` (`case_id`,`grant_id`,`credential`,`artifact`);
--> statement-breakpoint
-- Each physician must already be able to open every selected source.
-- Preserve citation order, including when two reports have identical text.
CREATE VIEW guide_recipients AS
 SELECT g.id artifact,g.case_id,g.payer,p.member,p.credential,p.grant_id,
 (SELECT json_group_array(a.id ORDER BY x.key) FROM json_each(g.citations) x
 JOIN current_assignments a ON a.case_id=g.case_id AND a.decision=x.value->>'decision'
 AND a.grant_id=p.grant_id AND a.credential=p.credential) assignments,
 json_array_length(g.citations) expected,
 (SELECT h.id FROM guide_shares h WHERE h.case_id=g.case_id AND h.artifact=g.id
 AND h.grant_id=p.grant_id AND h.credential=p.credential ORDER BY h.rowid DESC LIMIT 1) previous
 FROM readable_guides g JOIN assigned_physicians p ON p.case_id=g.case_id;
--> statement-breakpoint
CREATE VIEW current_guide_shares AS
 SELECT h.*,r.member FROM guide_shares h JOIN guide_recipients r
 ON r.case_id=h.case_id AND r.artifact=h.artifact AND r.grant_id=h.grant_id AND r.credential=h.credential
 AND r.previous=h.id AND r.assignments=h.assignments AND r.expected=json_array_length(h.assignments)
 WHERE h.stopped IS NULL;
--> statement-breakpoint
CREATE TRIGGER guide_share_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('shareGuide','stopGuide')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id AND actor=NEW.actor
 AND session_id=NEW.session_id AND scope='patient');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO guide_shares(id,case_id,artifact,grant_id,credential,assignments,previous)
 SELECT NEW.id,NEW.case_id,NEW.input->>'artifact',NEW.input->>'grant',NEW.input->>'credential',
 NEW.input->'assignments',NEW.input->>'previous'
 WHERE NEW.kind='shareGuide' AND json_type(NEW.input,'$.reviewed')='true'
 AND json_type(NEW.input,'$.previous') IS NOT NULL;
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='shareGuide' AND changes()<>1;
 UPDATE guide_shares SET stopped=NEW.id
 WHERE NEW.kind='stopGuide' AND json_type(NEW.input,'$.confirmed')='true'
 AND id=NEW.input->>'share' AND case_id=NEW.case_id AND stopped IS NULL
 AND id IN (SELECT id FROM current_guide_shares WHERE case_id=NEW.case_id);
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='stopGuide' AND changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER immutable_guide_share BEFORE UPDATE OF id,case_id,artifact,grant_id,credential,assignments,previous ON guide_shares
BEGIN
 SELECT RAISE(ABORT,'stale_case');
END;
--> statement-breakpoint
CREATE TRIGGER fixed_guide_stop BEFORE UPDATE OF stopped ON guide_shares
WHEN OLD.stopped IS NOT NULL OR NOT EXISTS(
 SELECT 1 FROM care_events e JOIN care_cases c ON c.id=e.case_id AND c.patient=e.actor
 WHERE e.id=NEW.stopped AND e.case_id=OLD.case_id AND e.kind='stopGuide')
BEGIN
 SELECT RAISE(ABORT,'stale_case');
END;
--> statement-breakpoint
-- Enforce the case and source relationship on the stored record too.
CREATE TRIGGER guide_recipient_guard BEFORE INSERT ON guide_shares
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.stopped IS NOT NULL OR NOT EXISTS(
 SELECT 1 FROM guide_recipients r JOIN care_events e ON e.case_id=r.case_id AND e.actor=r.payer
 JOIN user u ON u.id=r.member AND u.emailVerified=1
 WHERE e.id=NEW.id AND e.kind='shareGuide' AND r.case_id=NEW.case_id AND r.artifact=NEW.artifact
 AND r.grant_id=NEW.grant_id AND r.credential=NEW.credential AND r.assignments=NEW.assignments
 AND r.expected=json_array_length(NEW.assignments) AND r.previous IS NEW.previous
 AND NOT EXISTS(SELECT 1 FROM guide_shares h WHERE h.id=r.previous AND h.stopped IS NULL AND h.assignments=r.assignments));
END;
