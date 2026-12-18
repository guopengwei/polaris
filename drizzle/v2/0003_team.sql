CREATE TABLE `credential_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`reviewer` text NOT NULL,
	`scope` text NOT NULL,
	`approved` integer NOT NULL,
	`expires` integer NOT NULL,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`subject`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewer`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `credential_subject` ON `credential_reviews` (`subject`,`scope`,`recorded`);--> statement-breakpoint
CREATE TABLE `care_escalations` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`owner` text NOT NULL,
	`credential` text NOT NULL,
	`state` text NOT NULL,
	`due` integer NOT NULL,
	`coverage` text NOT NULL,
	`revision` integer NOT NULL,
	`reply` text,
	`changed_by` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`credential`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`changed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `symptom_checkins`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`owner`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `pending_escalations` ON `care_escalations` (`state`,`due`,`id`);--> statement-breakpoint
CREATE TABLE `notification_intents` (
	`id` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`receipt` text,
	`due` integer NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `care_escalations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `due_intents` ON `notification_intents` (`state`,`due`,`id`);--> statement-breakpoint
CREATE TABLE `credential_reviewers` (
	`actor` text PRIMARY KEY NOT NULL,
	FOREIGN KEY (`actor`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `escalation_history` (
	`item` text NOT NULL,
	`revision` integer NOT NULL,
	`state` text NOT NULL,
	`actor` text,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`item`) REFERENCES `care_escalations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `transition_revision` ON `escalation_history` (`item`,`revision`);
--> statement-breakpoint
CREATE VIEW covered_nurses AS
 SELECT g.id AS grant_id,g.member,g.case_id,r.id AS credential FROM care_grants g
 JOIN credential_reviews r ON r.subject=g.member AND r.scope='nurse'
 WHERE g.revoked IS NULL AND g.scope='nurse' AND r.approved=1 AND r.expires>unixepoch()
 AND NOT EXISTS (SELECT 1 FROM credential_reviews later WHERE later.subject=r.subject AND later.scope=r.scope AND later.rowid>r.rowid);
--> statement-breakpoint
CREATE TRIGGER team_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('team_report','acknowledge','respond')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
  SELECT 1 FROM session s JOIN user u ON s.userId=u.id WHERE s.id=NEW.session_id AND u.id=NEW.actor
  AND s.expiresAt>unixepoch() AND u.emailVerified=1
 );
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO symptom_checkins(id,case_id,recorder,body,critical,rule)
 SELECT NEW.id,NEW.case_id,NEW.actor,NEW.input->>'text',NEW.input->>'critical',NEW.input->>'rule'
 FROM care_cases WHERE NEW.kind='team_report' AND id=NEW.case_id AND patient=NEW.actor;
 INSERT INTO care_escalations(id,case_id,owner,credential,state,due,coverage,revision,changed_by)
 SELECT NEW.id,NEW.case_id,grant_id,credential,'open',unixepoch()+900,'synthetic-drill',1,NEW.actor
 FROM covered_nurses WHERE NEW.kind='team_report' AND case_id=NEW.case_id AND grant_id=NEW.input->>'team';
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.kind='team_report' AND changes()<>1;
 UPDATE safety_receipts SET alerted=1 WHERE NEW.kind='team_report' AND id=NEW.id;
 UPDATE care_escalations SET revision=revision+1,changed_by=NEW.actor,
 state=CASE NEW.kind WHEN 'acknowledge' THEN 'acknowledged' ELSE 'resolved' END,
 reply=NEW.input->>'text'
 WHERE case_id=NEW.case_id AND id=NEW.input->>'item' AND revision=NEW.input->>'revision'
 AND ((NEW.kind='acknowledge' AND state IN ('open','overdue')) OR (NEW.kind='respond' AND state='acknowledged'))
 AND EXISTS (SELECT 1 FROM covered_nurses n WHERE n.credential=care_escalations.credential AND n.grant_id=care_escalations.owner AND n.member=NEW.actor);
 SELECT RAISE(ABORT,'stale_task') WHERE NEW.kind<>'team_report' AND changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER start_escalation AFTER INSERT ON care_escalations
BEGIN
 INSERT INTO escalation_history VALUES(NEW.id,NEW.revision,NEW.state,NEW.changed_by,unixepoch());
 INSERT INTO notification_intents(id,state,due) VALUES(NEW.id,'pending',unixepoch());
END;
--> statement-breakpoint
CREATE TRIGGER record_escalation AFTER UPDATE OF state ON care_escalations
BEGIN
 INSERT INTO escalation_history VALUES(NEW.id,NEW.revision,NEW.state,NEW.changed_by,unixepoch());
 UPDATE notification_intents SET state='suppressed' WHERE id=NEW.id AND state='pending' AND NEW.state NOT IN ('open','overdue');
END;
--> statement-breakpoint
CREATE TRIGGER withdraw_coverage AFTER UPDATE OF revoked ON care_grants WHEN NEW.revoked IS NOT NULL
BEGIN
 UPDATE care_escalations SET revision=revision+1,state='backup',changed_by=NULL
 WHERE owner=NEW.id AND state NOT IN ('backup','resolved');
END;
--> statement-breakpoint
CREATE TRIGGER replace_credential AFTER INSERT ON credential_reviews
BEGIN
 UPDATE care_escalations SET revision=revision+1,state='backup',changed_by=NULL
 WHERE credential IN (SELECT id FROM credential_reviews WHERE subject=NEW.subject AND scope=NEW.scope AND id<>NEW.id)
 AND state NOT IN ('backup','resolved');
END;
