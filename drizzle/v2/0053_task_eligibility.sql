CREATE TABLE `task_refreshes` (
	`task` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`id` text NOT NULL,
	`due` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`task`) REFERENCES `care_tasks`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_refreshes_id_unique` ON `task_refreshes` (`id`);--> statement-breakpoint
CREATE INDEX `task_refresh_due` ON `task_refreshes` (`due`,`id`);
--> statement-breakpoint
-- The audience is historical. Only verified, currently authorized readers
-- can see a task. Only coordinators and active navigators can accept it.
CREATE VIEW task_members AS
 SELECT a.case_id,a.grant_id,a.actor,u.name,a.scope IN ('coordinate','navigator') can_accept
 FROM care_access a JOIN user u ON u.id=a.actor AND u.emailVerified=1
 WHERE a.scope IN ('coordinate','navigator','view','manage','nurse');
--> statement-breakpoint
CREATE VIEW task_readers AS
 SELECT m.*,t.task FROM task_audience t JOIN task_members m
 ON m.grant_id=t.grant_id AND m.case_id=t.case_id;
--> statement-breakpoint
CREATE VIEW current_tasks AS
 SELECT t.rowid sequence,t.id,t.case_id,t.body,t.revision,r.grant_id assignee,r.name assignee_name
 FROM care_tasks t LEFT JOIN task_readers r
 ON r.task=t.id AND r.grant_id=t.assignee AND r.can_accept=1;
--> statement-breakpoint
DROP TRIGGER eligible_task_reader;
--> statement-breakpoint
CREATE TRIGGER eligible_task_reader BEFORE INSERT ON task_audience
WHEN NOT EXISTS(SELECT 1 FROM task_members WHERE grant_id=NEW.grant_id AND case_id=NEW.case_id)
BEGIN
 SELECT RAISE(ABORT,'stale_grant');
END;
--> statement-breakpoint
-- One opaque refresh per changed task. Keep it separate from patient-only
-- Workflow hints and fence delayed acknowledgments with a fresh ID.
CREATE TRIGGER released_task_hint AFTER UPDATE OF assignee ON care_tasks
WHEN OLD.assignee IS NOT NULL AND NEW.assignee IS NULL
 AND NOT EXISTS(SELECT 1 FROM task_outcomes WHERE task=OLD.id AND revision=OLD.revision)
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id)
BEGIN
 INSERT INTO task_refreshes(case_id,task,id,due) VALUES(OLD.case_id,OLD.id,lower(hex(randomblob(16))),unixepoch())
 ON CONFLICT(task) DO UPDATE SET id=excluded.id,due=excluded.due;
END;
--> statement-breakpoint
CREATE TRIGGER task_member_change AFTER UPDATE OF revoked,scope ON care_grants
WHEN OLD.revoked IS NULL AND (NEW.revoked IS NOT NULL OR NEW.scope<>OLD.scope)
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id)
BEGIN
 INSERT INTO task_refreshes(case_id,task,id,due)
 SELECT case_id,task,lower(hex(randomblob(16))),unixepoch() FROM task_audience WHERE grant_id=OLD.id
 ON CONFLICT(task) DO UPDATE SET id=excluded.id,due=excluded.due;
END;
--> statement-breakpoint
CREATE TRIGGER task_identity_change AFTER UPDATE OF emailVerified ON user
WHEN NEW.emailVerified IS NOT OLD.emailVerified
BEGIN
 UPDATE care_tasks SET assignee=NULL,revision=revision+1
 WHERE NEW.emailVerified<>1 AND assignee IN(SELECT id FROM care_grants WHERE member=NEW.id);
 INSERT INTO task_refreshes(case_id,task,id,due)
 SELECT t.case_id,t.task,lower(hex(randomblob(16))),unixepoch()
 FROM care_grants g JOIN task_audience t ON t.grant_id=g.id
 WHERE g.member=NEW.id AND g.revoked IS NULL AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=t.case_id)
 ON CONFLICT(task) DO UPDATE SET id=excluded.id,due=excluded.due;
END;
--> statement-breakpoint
UPDATE care_tasks SET assignee=NULL,revision=revision+1
 WHERE assignee IS NOT NULL AND id IN (SELECT id FROM current_tasks WHERE assignee IS NULL);
--> statement-breakpoint
DROP TRIGGER care_write;
--> statement-breakpoint
CREATE TRIGGER care_write INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('checkin','task','claim')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
 SELECT 1 FROM session s JOIN user u ON u.id=s.userId JOIN care_access a ON a.actor=u.id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND s.expiresAt>unixepoch() AND u.emailVerified=1 AND a.case_id=NEW.case_id
 AND ((NEW.kind IN ('checkin','task') AND a.scope='patient')
 OR (NEW.kind='claim' AND a.scope IN ('coordinate','navigator') AND EXISTS(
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
 WHERE NEW.kind='claim' AND case_id=NEW.case_id AND id=NEW.input->>'task' AND revision=NEW.input->>'revision' AND id IN (SELECT id FROM current_tasks WHERE id=NEW.input->>'task' AND assignee IS NULL);
 SELECT RAISE(ABORT,'stale_task') WHERE NEW.kind='claim' AND changes()<>1;
END;
