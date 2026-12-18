CREATE TABLE `backup_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`item` text NOT NULL,
	`revision` integer NOT NULL,
	`grant_id` text NOT NULL,
	`credential` text NOT NULL,
	`previous_owner` text NOT NULL,
	`previous_credential` text NOT NULL,
	`accepted` text,
	`cancelled` text,
	FOREIGN KEY (`credential`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`previous_credential`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`item`) REFERENCES `care_escalations`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`previous_owner`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`accepted`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`cancelled`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "single_backup_outcome" CHECK("backup_requests"."accepted" IS NULL OR "backup_requests"."cancelled" IS NULL),
	CONSTRAINT "different_backup" CHECK("backup_requests"."grant_id"<>"backup_requests"."previous_owner")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `backup_item_revision` ON `backup_requests` (`item`,`revision`);--> statement-breakpoint
CREATE INDEX `backup_recipient` ON `backup_requests` (`grant_id`,`item`);--> statement-breakpoint
CREATE UNIQUE INDEX `escalation_case` ON `care_escalations` (`case_id`,`id`);
--> statement-breakpoint
-- An unacknowledged deadline or lost coverage permits the patient to
-- share that check-in again. This view contains no symptom or SBAR text.
CREATE VIEW backup_needed AS
 SELECT e.case_id,e.id,e.owner,e.credential,e.revision,
 CASE WHEN e.state='backup' OR u.id IS NULL THEN 'backup' ELSE 'overdue' END next_state
 FROM care_escalations e
 LEFT JOIN covered_nurses n ON n.grant_id=e.owner AND n.credential=e.credential AND n.case_id=e.case_id
 LEFT JOIN user u ON u.id=n.member AND u.emailVerified=1
 WHERE e.state IN ('open','overdue','backup','acknowledged')
 AND (e.state IN ('overdue','backup') OR (e.state='open' AND e.due<=unixepoch()) OR u.id IS NULL)
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle l WHERE l.case_id=e.case_id AND l.archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id);
--> statement-breakpoint
CREATE VIEW pending_backup AS
 SELECT b.*,n.member receiver,u.name receiver_name
 FROM backup_requests b
 JOIN backup_needed e ON e.case_id=b.case_id AND e.id=b.item AND e.revision=b.revision
 AND e.owner=b.previous_owner AND e.credential=b.previous_credential
 JOIN covered_nurses n ON n.case_id=b.case_id AND n.grant_id=b.grant_id AND n.credential=b.credential
 JOIN user u ON u.id=n.member AND u.emailVerified=1
 WHERE b.accepted IS NULL AND b.cancelled IS NULL;
--> statement-breakpoint
-- Patient initiated replacement cannot inherit an earlier clinical
-- transfer, including the old sender's unaccepted SBAR.
DROP VIEW eligible_transfers;
--> statement-breakpoint
CREATE VIEW eligible_transfers AS
 SELECT t.*,n.member AS receiver,o.member AS sender,e.revision FROM care_transfers t
 JOIN care_escalations e ON e.case_id=t.case_id AND e.id=t.item
 JOIN covered_nurses n ON n.grant_id=t.recipient AND n.credential=t.credential
 JOIN covered_nurses o ON o.grant_id=e.owner AND o.credential=e.credential
 WHERE e.state='acknowledged' AND t.accepted IS NULL
 AND NOT EXISTS(SELECT 1 FROM backup_requests b WHERE b.item=e.id AND b.accepted IS NOT NULL);
--> statement-breakpoint
CREATE TRIGGER request_backup INSTEAD OF INSERT ON care_command WHEN NEW.kind='requestBackup'
BEGIN
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO backup_requests(id,case_id,item,revision,grant_id,credential,previous_owner,previous_credential)
 SELECT NEW.id,e.case_id,e.id,e.revision+1,n.grant_id,n.credential,e.owner,e.credential
 FROM backup_needed e JOIN verified_case_sessions a ON a.case_id=e.case_id
 JOIN covered_nurses n ON n.case_id=e.case_id JOIN user u ON u.id=n.member AND u.emailVerified=1
 WHERE a.actor=NEW.actor AND a.session_id=NEW.session_id AND a.scope='patient'
 AND e.case_id=NEW.case_id AND e.id=NEW.input->>'item' AND e.revision=NEW.input->>'revision'
 AND NEW.input->>'reviewed'=1 AND n.grant_id=NEW.input->>'grant' AND n.credential=NEW.input->>'credential'
 AND n.grant_id<>e.owner AND NOT EXISTS(SELECT 1 FROM pending_backup WHERE item=e.id);
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>1;
 UPDATE care_escalations SET state=(SELECT next_state FROM backup_needed WHERE id=care_escalations.id),
 revision=revision+1,changed_by=NEW.actor
 WHERE case_id=NEW.case_id AND id=NEW.input->>'item' AND revision=NEW.input->>'revision';
 SELECT RAISE(ABORT,'stale_task') WHERE changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER decide_backup INSTEAD OF INSERT ON care_command WHEN NEW.kind IN ('acceptBackup','cancelBackup')
BEGIN
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 UPDATE backup_requests SET accepted=iif(NEW.kind='acceptBackup',NEW.id,NULL),
 cancelled=iif(NEW.kind='cancelBackup',NEW.id,NULL)
 WHERE id IN (
   SELECT b.id FROM pending_backup b JOIN verified_case_sessions a ON a.case_id=b.case_id
   WHERE b.id=NEW.input->>'request' AND b.item=NEW.input->>'item' AND b.revision=NEW.input->>'revision'
   AND b.case_id=NEW.case_id AND a.actor=NEW.actor AND a.session_id=NEW.session_id
   AND ((NEW.kind='cancelBackup' AND a.scope='patient')
    OR (NEW.kind='acceptBackup' AND a.scope='nurse' AND b.grant_id=a.grant_id AND NEW.input->>'reviewed'=1))
 );
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>1;
 UPDATE care_escalations SET revision=revision+1,changed_by=NEW.actor,
 state=iif(NEW.kind='acceptBackup','acknowledged',state),
 owner=iif(NEW.kind='acceptBackup',(SELECT grant_id FROM backup_requests WHERE id=NEW.input->>'request'),owner),
 credential=iif(NEW.kind='acceptBackup',(SELECT credential FROM backup_requests WHERE id=NEW.input->>'request'),credential)
 WHERE case_id=NEW.case_id AND id=NEW.input->>'item' AND revision=NEW.input->>'revision';
 SELECT RAISE(ABORT,'stale_task') WHERE changes()<>1;
END;
