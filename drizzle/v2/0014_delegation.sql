CREATE TABLE `care_delegations` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`grant_id` text NOT NULL,
	`target` text NOT NULL,
	`revision` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`target`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `delegated_revision` ON `care_delegations` (`grant_id`,`target`,`revision`);--> statement-breakpoint
CREATE TABLE `helper_events` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`grant_id` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `guide_recoveries` (
	`id` text PRIMARY KEY NOT NULL,
	`original` text NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `ai_runs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`original`) REFERENCES `ai_runs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guide_recoveries_original_unique` ON `guide_recoveries` (`original`);
--> statement-breakpoint
CREATE VIEW verified_case_sessions AS
 SELECT a.*,s.id AS session_id FROM care_access a JOIN session s ON s.userId=a.actor
 JOIN user u ON u.id=a.actor WHERE s.expiresAt>unixepoch() AND u.emailVerified=1;
--> statement-breakpoint
CREATE TRIGGER record_helper_authority AFTER INSERT ON care_events WHEN NEW.kind IN ('upload','review','recover')
BEGIN
 INSERT INTO helper_events(id,case_id,grant_id)
 SELECT NEW.id,a.case_id,a.grant_id FROM care_access a WHERE a.case_id=NEW.case_id AND a.actor=NEW.actor AND a.scope='manage';
END;
--> statement-breakpoint
CREATE TRIGGER downgrade_command INSTEAD OF INSERT ON care_command WHEN NEW.kind='downgrade'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id AND actor=NEW.actor AND session_id=NEW.session_id AND scope='patient');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 UPDATE care_grants SET confirmed=NULL,scope='view' WHERE id=NEW.input->>'grant' AND case_id=NEW.case_id AND scope<>'view' AND revoked IS NULL;
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>1;
 UPDATE care_escalations SET revision=revision+1,state='backup',changed_by=NEW.actor
 WHERE owner=NEW.input->>'grant' AND case_id=NEW.case_id AND state NOT IN ('backup','resolved');
END;
--> statement-breakpoint
CREATE VIEW recoverable_guides AS
 SELECT r.* FROM ai_runs r WHERE r.state='interrupted' AND r.policy='simulation-v1' AND r.price=1
 AND r.snapshot=(SELECT id FROM patient_snapshots WHERE case_id=r.case_id ORDER BY revision DESC LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM guide_recoveries WHERE original=r.id)
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=r.case_id AND archived=1);
--> statement-breakpoint
CREATE VIEW current_delegations AS
 SELECT d.*,e.kind,a.actor FROM care_delegations d JOIN care_events e ON e.id=d.id
 JOIN care_access a ON a.case_id=d.case_id AND a.grant_id=d.grant_id AND a.scope='manage'
 WHERE (e.kind='assignReview' AND EXISTS(SELECT 1 FROM care_documents c WHERE c.id=d.target AND c.revision=d.revision AND c.status IN ('review','accepted')))
 OR (e.kind='assignRecovery' AND EXISTS(SELECT 1 FROM recoverable_guides r WHERE r.id=d.target));
--> statement-breakpoint
CREATE TRIGGER delegation_command INSTEAD OF INSERT ON care_command WHEN NEW.kind IN ('assignReview','assignRecovery')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id AND actor=NEW.actor AND session_id=NEW.session_id AND scope='patient');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO care_delegations(id,case_id,grant_id,target,revision)
 SELECT NEW.id,a.case_id,a.grant_id,coalesce(NEW.input->>'document',NEW.input->>'run'),coalesce(NEW.input->>'revision',0)
 FROM care_access a WHERE a.case_id=NEW.case_id AND a.grant_id=NEW.input->>'grant' AND a.scope='manage'
 AND EXISTS(SELECT 1 FROM care_events WHERE case_id=a.case_id AND id=coalesce(NEW.input->>'document',NEW.input->>'run'));
 SELECT RAISE(ABORT,'stale_case') WHERE NOT EXISTS(SELECT 1 FROM current_delegations WHERE id=NEW.id);
END;
--> statement-breakpoint
DROP TRIGGER records_command;
--> statement-breakpoint
CREATE TRIGGER records_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('upload','review','withdraw')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
 SELECT 1 FROM verified_case_sessions a WHERE a.session_id=NEW.session_id AND a.actor=NEW.actor AND a.case_id=NEW.case_id
 AND (a.scope='patient' OR (a.scope='manage' AND a.grant_id=NEW.input->>'authority'
 AND (NEW.kind='upload' OR (NEW.kind='review' AND EXISTS(SELECT 1 FROM current_delegations d
 WHERE d.grant_id=a.grant_id AND d.target=NEW.input->>'document' AND d.revision=NEW.input->>'revision' AND d.kind='assignReview')))))
 );
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO care_documents(id,case_id,object_key,digest,mime,status,revision)
 SELECT NEW.id,NEW.case_id,NEW.input->>'objectKey',NEW.input->>'digest',NEW.input->>'mime','pending',0 WHERE NEW.kind='upload';
 UPDATE care_documents SET revision=revision+1,status=iif(NEW.kind='review','accepted','withdrawn')
 WHERE id=NEW.input->>'document' AND case_id=NEW.case_id AND revision=NEW.input->>'revision'
 AND ((NEW.kind='review' AND status IN ('review','accepted','withdrawn') AND instr(extracted,NEW.input->>'quote')>0)
 OR (NEW.kind='withdraw' AND status='accepted'));
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind<>'upload' AND changes()<>1;
 INSERT INTO record_decisions(id,case_id,document,revision,report_date,quote)
 SELECT NEW.id,NEW.case_id,NEW.input->>'document',(NEW.input->>'revision')+1,NEW.input->>'date',NEW.input->>'quote'
 WHERE NEW.kind<>'upload';
END;
--> statement-breakpoint
DROP TRIGGER settle_guide;
--> statement-breakpoint
CREATE TRIGGER settle_guide AFTER UPDATE OF state ON ai_runs
WHEN OLD.state='reserved' AND NEW.state IN ('superseded','failed','interrupted','published') AND NEW.price>0
BEGIN
 INSERT INTO credit_ledger VALUES('settle:'||NEW.id,NEW.payer,iif(NEW.state='published',0,NEW.price),NEW.state||':'||NEW.id,unixepoch());
END;
--> statement-breakpoint
CREATE TRIGGER recover_command INSTEAD OF INSERT ON care_command WHEN NEW.kind='recover'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions a WHERE a.case_id=NEW.case_id AND a.actor=NEW.actor AND a.session_id=NEW.session_id
 AND (a.scope='patient' OR (a.scope='manage' AND a.grant_id=NEW.input->>'authority'
 AND EXISTS(SELECT 1 FROM current_delegations d WHERE d.grant_id=a.grant_id AND d.target=NEW.input->>'run' AND d.kind='assignRecovery'))));
 SELECT RAISE(ABORT,'stale_case') WHERE (SELECT count(*) FROM care_events WHERE case_id=NEW.case_id AND kind='recover' AND recorded>unixepoch()-3600)>=3;
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO ai_runs(id,case_id,snapshot,payer,language,policy,price,generation,state)
 SELECT NEW.id,case_id,snapshot,payer,language,policy,0,generation+1,'reserved'
 FROM recoverable_guides WHERE case_id=NEW.case_id AND id=NEW.input->>'run';
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
 INSERT INTO guide_recoveries(id,original) VALUES(NEW.id,NEW.input->>'run');
END;
--> statement-breakpoint
CREATE TRIGGER cancel_delegated_recovery AFTER UPDATE OF revoked,scope ON care_grants
WHEN NEW.revoked IS NOT NULL OR NEW.scope<>'manage'
BEGIN
 UPDATE ai_runs SET state='superseded' WHERE state='reserved' AND id IN (SELECT id FROM helper_events WHERE grant_id=NEW.id);
END;
