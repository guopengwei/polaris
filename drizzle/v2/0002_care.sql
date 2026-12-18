CREATE TABLE `task_audience` (
	`case_id` text NOT NULL,
	`task` text NOT NULL,
	`grant_id` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`task`) REFERENCES `care_tasks`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_grant` ON `task_audience` (`task`,`grant_id`);--> statement-breakpoint
CREATE TABLE `symptom_checkins` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`recorder` text NOT NULL,
	`body` text NOT NULL,
	`critical` integer NOT NULL,
	`rule` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recorder`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `checkin_case` ON `symptom_checkins` (`case_id`,`id`);--> statement-breakpoint
CREATE TABLE `safety_receipts` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`urgent` integer NOT NULL,
	`alerted` integer NOT NULL,
	`version` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `symptom_checkins`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `care_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`body` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`assignee` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`assignee`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_case` ON `care_tasks` (`case_id`,`id`);
--> statement-breakpoint
CREATE TRIGGER release_tasks AFTER UPDATE OF revoked,scope ON care_grants
WHEN NEW.revoked IS NOT NULL OR NEW.scope<>'coordinate'
BEGIN
 UPDATE care_tasks SET assignee=NULL,revision=revision+1 WHERE case_id=NEW.case_id AND assignee=NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER checkin_receipt AFTER INSERT ON symptom_checkins
BEGIN
 INSERT INTO safety_receipts(id,case_id,urgent,alerted,version)
 VALUES(NEW.id,NEW.case_id,NEW.rule IS NOT NULL,0,'acute-risk-v1');
END;
--> statement-breakpoint
CREATE TRIGGER care_write INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('checkin','task','claim')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
 SELECT 1 FROM session s JOIN user u ON u.id=s.userId JOIN care_access a ON a.actor=u.id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND s.expiresAt>unixepoch() AND u.emailVerified=1 AND a.case_id=NEW.case_id
 AND ((NEW.kind IN ('checkin','task') AND a.scope='patient')
 OR (NEW.kind='claim' AND a.scope='coordinate' AND EXISTS(
 SELECT 1 FROM task_audience WHERE task=NEW.input->>'task' AND case_id=a.case_id AND grant_id=a.grant_id)))
 );
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO symptom_checkins(id,case_id,recorder,body,critical,rule)
 SELECT NEW.id,NEW.case_id,NEW.actor,NEW.input->>'text',NEW.input->>'critical',NEW.input->>'rule' WHERE NEW.kind='checkin';
 INSERT INTO care_tasks(id,case_id,body)
 SELECT NEW.id,NEW.case_id,NEW.input->>'text' WHERE NEW.kind='task';
 INSERT INTO task_audience(case_id,task,grant_id)
 SELECT NEW.case_id,NEW.id,g.id FROM care_grants g JOIN json_each(NEW.input,'$.recipients') j ON j.value=g.id
 WHERE NEW.kind='task' AND g.case_id=NEW.case_id AND g.revoked IS NULL;
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.kind='task' AND changes()<>json_array_length(NEW.input,'$.recipients');
 UPDATE care_tasks SET revision=revision+1,assignee=(SELECT grant_id FROM care_access WHERE actor=NEW.actor AND case_id=NEW.case_id)
 WHERE NEW.kind='claim' AND case_id=NEW.case_id AND id=NEW.input->>'task' AND revision=NEW.input->>'revision' AND assignee IS NULL;
 SELECT RAISE(ABORT,'stale_task') WHERE NEW.kind='claim' AND changes()<>1;
END;
