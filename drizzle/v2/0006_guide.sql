CREATE TABLE `credit_ledger` (
	`id` text PRIMARY KEY NOT NULL,
	`payer` text NOT NULL,
	`amount` integer NOT NULL,
	`effect` text NOT NULL,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`payer`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `credit_ledger_effect_unique` ON `credit_ledger` (`effect`);--> statement-breakpoint
CREATE INDEX `ledger_payer` ON `credit_ledger` (`payer`);--> statement-breakpoint
CREATE TABLE `ai_artifacts` (
	`id` text PRIMARY KEY NOT NULL,
	`run` text NOT NULL,
	`citations` text NOT NULL,
	`published` integer NOT NULL,
	FOREIGN KEY (`run`) REFERENCES `ai_runs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ai_artifacts_run_unique` ON `ai_artifacts` (`run`);--> statement-breakpoint
CREATE TABLE `ai_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`snapshot` text NOT NULL,
	`payer` text NOT NULL,
	`language` text NOT NULL,
	`policy` text NOT NULL,
	`price` integer NOT NULL,
	`generation` integer NOT NULL,
	`state` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`payer`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`snapshot`) REFERENCES `patient_snapshots`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `pending_runs` ON `ai_runs` (`state`,`id`);
--> statement-breakpoint
CREATE TRIGGER guide_command INSTEAD OF INSERT ON care_command WHEN NEW.kind='guide'
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.input->>'version' IS NOT 'simulation-v1' OR NEW.input->>'price' IS NOT 1
 OR NOT EXISTS(SELECT 1 FROM care_cases c JOIN session s ON s.userId=c.patient JOIN user u ON u.id=c.patient
 WHERE c.id=NEW.case_id AND s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch())
 OR (SELECT coalesce(sum(amount),0) FROM credit_ledger WHERE payer=NEW.actor)<1
 OR NOT EXISTS(SELECT 1 FROM patient_snapshots p WHERE p.case_id=NEW.case_id AND p.id=NEW.input->>'snapshot'
 AND p.revision=(SELECT max(revision) FROM patient_snapshots WHERE case_id=NEW.case_id) AND json_array_length(p.sources)>0);
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO ai_runs(id,case_id,snapshot,payer,language,policy,price,generation,state)
 VALUES(NEW.id,NEW.case_id,NEW.input->>'snapshot',NEW.actor,NEW.input->>'language','simulation-v1',1,1,'reserved');
 INSERT INTO credit_ledger VALUES('reserve:'||NEW.id,NEW.actor,-1,'reserve:'||NEW.id,unixepoch());
END;
--> statement-breakpoint
CREATE TRIGGER settle_guide AFTER UPDATE OF state ON ai_runs
WHEN OLD.state='reserved' AND NEW.state IN ('superseded','failed','published')
BEGIN
 INSERT INTO credit_ledger VALUES('settle:'||NEW.id,NEW.payer,iif(NEW.state='published',0,NEW.price),NEW.state||':'||NEW.id,unixepoch());
END;
--> statement-breakpoint
CREATE TRIGGER finish_guide AFTER INSERT ON ai_artifacts
BEGIN
 UPDATE ai_runs SET state='published' WHERE id=NEW.run AND state='reserved';
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER invalidate_guide AFTER INSERT ON patient_snapshots
BEGIN
 UPDATE ai_runs SET state='superseded' WHERE case_id=NEW.case_id AND state='reserved' AND snapshot<>NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER stop_guide AFTER INSERT ON care_events WHEN NEW.kind='archive'
BEGIN
 UPDATE ai_runs SET state='superseded' WHERE case_id=NEW.case_id AND state='reserved';
END;
--> statement-breakpoint
CREATE TRIGGER ledger_append_only BEFORE UPDATE ON credit_ledger
BEGIN
 SELECT RAISE(ABORT,'immutable_ledger');
END;
