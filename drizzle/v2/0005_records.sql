CREATE TABLE `record_decisions` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL,
	`report_date` text,
	`quote` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`document`) REFERENCES `care_documents`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `source_revision` ON `record_decisions` (`document`,`revision`);--> statement-breakpoint
CREATE TABLE `care_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`object_key` text NOT NULL,
	`digest` text NOT NULL,
	`mime` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`extracted` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `care_documents_object_key_unique` ON `care_documents` (`object_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `source_case` ON `care_documents` (`case_id`,`id`);--> statement-breakpoint
CREATE TABLE `patient_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`revision` integer NOT NULL,
	`sources` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `snapshot_case` ON `patient_snapshots` (`case_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `snapshot_revision` ON `patient_snapshots` (`case_id`,`revision`);
--> statement-breakpoint
CREATE TRIGGER records_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('upload','review','withdraw')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
  SELECT 1 FROM session s JOIN user u ON s.userId=u.id JOIN care_cases c ON c.patient=u.id
  WHERE s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch() AND c.id=NEW.case_id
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
-- Synchronous head publication on D1. No private or unreviewed input can join.
CREATE TRIGGER snapshot_after_review AFTER INSERT ON record_decisions
BEGIN
 INSERT INTO patient_snapshots(id,case_id,revision,sources)
 SELECT NEW.id,NEW.case_id,1+COALESCE((SELECT max(revision) FROM patient_snapshots WHERE case_id=NEW.case_id),0),
 (SELECT json_group_array(id) FROM (
 SELECT r.id FROM record_decisions r JOIN care_documents d ON d.id=r.document AND r.revision=d.revision
 WHERE d.case_id=NEW.case_id AND d.status='accepted' ORDER BY d.id));
END;
--> statement-breakpoint
CREATE TRIGGER snapshot_fixed BEFORE UPDATE ON patient_snapshots
BEGIN
 SELECT RAISE(ABORT,'immutable_snapshot');
END;
--> statement-breakpoint
CREATE TRIGGER decision_fixed BEFORE UPDATE ON record_decisions
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
