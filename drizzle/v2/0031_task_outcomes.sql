CREATE TABLE `task_outcomes` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`task` text NOT NULL,
	`grant_id` text NOT NULL,
	`revision` integer NOT NULL,
	`finished` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`task`) REFERENCES `care_tasks`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "outcome_flag" CHECK("task_outcomes"."finished" IN (0,1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_revision` ON `task_outcomes` (`task`,`revision`);--> statement-breakpoint
CREATE UNIQUE INDEX `task_finished` ON `task_outcomes` (`task`) WHERE "task_outcomes"."finished"=1;
--> statement-breakpoint
CREATE TRIGGER closed_task BEFORE UPDATE OF assignee ON care_tasks
WHEN NEW.assignee IS NOT NULL AND EXISTS(SELECT 1 FROM task_outcomes WHERE task=OLD.id AND finished=1)
BEGIN
 SELECT RAISE(ABORT,'stale_task');
END;
--> statement-breakpoint
CREATE TRIGGER task_outcome INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('finishTask','returnTask')
BEGIN
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO task_outcomes(id,case_id,task,grant_id,revision,finished)
 SELECT NEW.id,t.case_id,t.id,t.assignee,t.revision,NEW.kind='finishTask'
 FROM care_tasks t JOIN verified_case_sessions a ON a.case_id=t.case_id AND a.grant_id=t.assignee
 JOIN task_audience m ON m.case_id=t.case_id AND m.task=t.id AND m.grant_id=a.grant_id
 WHERE a.scope IN ('navigator','coordinate') AND a.session_id=NEW.session_id AND a.actor=NEW.actor
 AND t.case_id=NEW.case_id AND t.id=NEW.input->>'task' AND t.revision=NEW.input->>'revision';
 SELECT RAISE(ABORT,'stale_task') WHERE changes()<>1;
 UPDATE care_tasks SET assignee=NULL,revision=revision+1
 WHERE id=NEW.input->>'task' AND case_id=NEW.case_id AND revision=NEW.input->>'revision';
 SELECT RAISE(ABORT,'stale_task') WHERE changes()<>1;
END;
