CREATE TABLE `source_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`grant_id` text NOT NULL,
	`credential` text NOT NULL,
	`decision` text NOT NULL,
	`inspected` text,
	`attested` text,
	`reply` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`credential`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`inspected`) REFERENCES `care_events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`attested`) REFERENCES `care_events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`decision`) REFERENCES `record_decisions`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assigned_decision` ON `source_assignments` (`decision`,`grant_id`,`credential`);--> statement-breakpoint
CREATE UNIQUE INDEX `decision_case` ON `record_decisions` (`case_id`,`id`);
--> statement-breakpoint
CREATE VIEW assigned_physicians AS
 SELECT g.id AS grant_id,g.member,g.case_id,r.id AS credential FROM care_grants g
 JOIN credential_reviews r ON r.subject=g.member AND r.scope='physician'
 WHERE g.revoked IS NULL AND g.scope='physician' AND r.approved=1 AND r.expires>unixepoch()
 AND NOT EXISTS (SELECT 1 FROM credential_reviews later WHERE later.subject=r.subject AND later.scope=r.scope AND later.rowid>r.rowid);
--> statement-breakpoint
DROP VIEW care_access;
--> statement-breakpoint
CREATE VIEW care_access AS
 SELECT id AS case_id,patient AS actor,NULL AS grant_id,'patient' AS scope FROM care_cases
 UNION ALL
 SELECT case_id,member,id,CASE WHEN scope='manage' AND confirmed IS NULL THEN 'view' ELSE scope END
 FROM care_grants g WHERE revoked IS NULL AND (scope IN ('coordinate','view','manage')
 OR EXISTS (SELECT 1 FROM covered_nurses n WHERE n.grant_id=g.id)
 OR EXISTS (SELECT 1 FROM assigned_physicians p WHERE p.grant_id=g.id));
--> statement-breakpoint
CREATE VIEW current_assignments AS
 SELECT a.*,p.member,d.digest,d.object_key,d.mime,r.quote,r.report_date FROM source_assignments a
 JOIN assigned_physicians p ON p.grant_id=a.grant_id AND p.credential=a.credential
 JOIN record_decisions r ON r.id=a.decision AND r.case_id=a.case_id
 JOIN care_documents d ON d.id=r.document AND d.revision=r.revision AND d.status='accepted';
--> statement-breakpoint
CREATE TRIGGER source_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('shareSource','inspect','attest')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM session s JOIN user u ON s.userId=u.id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch());
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO source_assignments(id,case_id,grant_id,credential,decision)
 SELECT NEW.id,c.id,p.grant_id,p.credential,r.id FROM care_cases c JOIN assigned_physicians p ON c.id=p.case_id
 JOIN record_decisions r ON r.case_id=c.id JOIN care_documents d ON d.id=r.document AND d.revision=r.revision
 WHERE NEW.kind='shareSource' AND c.id=NEW.case_id AND c.patient=NEW.actor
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
