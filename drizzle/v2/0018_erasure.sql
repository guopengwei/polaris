CREATE TABLE `case_erasure` (
	`case_id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`requested` integer NOT NULL,
	`state` text NOT NULL,
	`verified` integer,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `erasure_manifest` (
	`object_key` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`removed` integer,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `outstanding_objects` ON `erasure_manifest` (`case_id`,`removed`);--> statement-breakpoint
CREATE TABLE `case_object_writes` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`object_key` text NOT NULL,
	`started` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `object_writes_by_case` ON `case_object_writes` (`case_id`,`started`);
--> statement-breakpoint
CREATE TRIGGER hold_erasure AFTER INSERT ON case_erasure
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NEW.state<>'held' OR NOT EXISTS(SELECT 1 FROM care_cases WHERE id=NEW.case_id AND patient=NEW.actor);
 INSERT INTO case_lifecycle(case_id,revision,archived) VALUES(NEW.case_id,1,1)
 ON CONFLICT(case_id) DO UPDATE SET revision=revision+1,archived=1;
 UPDATE care_grants SET revoked=unixepoch(),confirmed=NULL WHERE (case_id=NEW.case_id OR member=NEW.actor) AND revoked IS NULL;
 UPDATE care_invitations SET expires=unixepoch() WHERE case_id=NEW.case_id AND accepted IS NULL;
 UPDATE upload_links SET revoked=unixepoch() WHERE case_id=NEW.case_id AND revoked IS NULL;
 UPDATE ai_runs SET state='superseded' WHERE case_id=NEW.case_id AND state='reserved';
 UPDATE notification_intents SET state='suppressed' WHERE state='pending' AND id IN(SELECT id FROM care_escalations WHERE case_id=NEW.case_id);
 UPDATE user SET emailVerified=0 WHERE id=NEW.actor;
 DELETE FROM session WHERE userId=NEW.actor;
 INSERT INTO erasure_manifest(case_id,object_key)
 SELECT case_id,object_key FROM care_documents WHERE case_id=NEW.case_id
 UNION SELECT case_id,object_key FROM case_object_writes WHERE case_id=NEW.case_id
 UNION SELECT r.case_id,p.object_key FROM artifact_pdfs p JOIN ai_artifacts a ON p.artifact=a.id JOIN ai_runs r ON r.id=a.run
 WHERE r.case_id=NEW.case_id AND p.object_key IS NOT NULL;
END;
--> statement-breakpoint
CREATE TRIGGER erasure_fence BEFORE INSERT ON care_events
WHEN EXISTS(SELECT 1 FROM case_erasure WHERE case_id=NEW.case_id OR actor=NEW.actor)
BEGIN
 SELECT RAISE(ABORT,'stale_case');
END;
--> statement-breakpoint
-- The local app cannot clear a hold. Only the offline disposable rehearsal
-- simulates clearance. Keep account, audit, ledger and identity tombstones.
CREATE TRIGGER erase_case_content BEFORE UPDATE OF state ON case_erasure WHEN NEW.state='verified'
BEGIN
 SELECT RAISE(ABORT,'retention_hold') WHERE OLD.state<>'cleared' OR NEW.verified IS NULL
 OR EXISTS(SELECT 1 FROM case_object_writes WHERE case_id=NEW.case_id)
 OR EXISTS(SELECT 1 FROM erasure_manifest WHERE case_id=NEW.case_id AND removed IS NULL)
 OR EXISTS(SELECT 1 FROM notification_intents WHERE state='sending' AND id IN (SELECT id FROM care_escalations WHERE case_id=NEW.case_id));
 DELETE FROM fixture_receipts WHERE id IN (SELECT id FROM care_escalations WHERE case_id=NEW.case_id);
 DELETE FROM delivery_targets WHERE id IN (SELECT id FROM care_escalations WHERE case_id=NEW.case_id);
 DELETE FROM notification_intents WHERE id IN (SELECT id FROM care_escalations WHERE case_id=NEW.case_id);
 DELETE FROM escalation_history WHERE item IN (SELECT id FROM care_escalations WHERE case_id=NEW.case_id);
 DELETE FROM care_transfers WHERE case_id=NEW.case_id;
 DELETE FROM care_escalations WHERE case_id=NEW.case_id;
 DELETE FROM safety_receipts WHERE case_id=NEW.case_id;
 DELETE FROM symptom_checkins WHERE case_id=NEW.case_id;
 DELETE FROM task_audience WHERE case_id=NEW.case_id;
 DELETE FROM care_tasks WHERE case_id=NEW.case_id;
 DELETE FROM circle_audience WHERE case_id=NEW.case_id;
 DELETE FROM circle_updates WHERE case_id=NEW.case_id;
 DELETE FROM support_requests WHERE case_id=NEW.case_id;
 DELETE FROM plan_entries WHERE case_id=NEW.case_id;
 DELETE FROM source_assignments WHERE case_id=NEW.case_id;
 DELETE FROM care_delegations WHERE case_id=NEW.case_id;
 DELETE FROM artifact_pdfs WHERE artifact IN (SELECT a.id FROM ai_artifacts a JOIN ai_runs r ON r.id=a.run WHERE r.case_id=NEW.case_id);
 DELETE FROM ai_artifacts WHERE run IN (SELECT id FROM ai_runs WHERE case_id=NEW.case_id);
 DELETE FROM guide_recoveries WHERE id IN (SELECT id FROM ai_runs WHERE case_id=NEW.case_id);
 DELETE FROM ai_runs WHERE case_id=NEW.case_id;
 DELETE FROM patient_snapshots WHERE case_id=NEW.case_id;
 DELETE FROM record_decisions WHERE case_id=NEW.case_id;
 DELETE FROM upload_links WHERE case_id=NEW.case_id;
 DELETE FROM care_documents WHERE case_id=NEW.case_id;
END;
