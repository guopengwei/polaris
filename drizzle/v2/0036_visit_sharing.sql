CREATE TABLE `visit_shares` (
	`post` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`visit` text NOT NULL,
	`task_count` integer NOT NULL,
	FOREIGN KEY (`case_id`,`post`) REFERENCES `circle_updates`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`visit`) REFERENCES `plan_entries`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `visit_shares_visit_unique` ON `visit_shares` (`visit`);--> statement-breakpoint
CREATE UNIQUE INDEX `visit_share_case` ON `visit_shares` (`case_id`,`post`);--> statement-breakpoint
CREATE TABLE `visit_tasks` (
	`task` text PRIMARY KEY NOT NULL,
	`post` text NOT NULL,
	`case_id` text NOT NULL,
	`position` integer NOT NULL,
	FOREIGN KEY (`case_id`,`task`) REFERENCES `care_tasks`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`post`) REFERENCES `visit_shares`(`case_id`,`post`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `visit_task_position` ON `visit_tasks` (`post`,`position`);
--> statement-breakpoint
-- The reviewed copies contain only the text explicitly entered for each
-- audience. A rejection by any child task rolls back the entire statement.
CREATE TRIGGER share_visit INSTEAD OF INSERT ON care_command WHEN NEW.kind='shareVisit'
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.input->>'reviewed' IS NOT 1 OR NOT EXISTS(
   SELECT 1 FROM verified_case_sessions a JOIN plan_entries p ON p.case_id=a.case_id
   WHERE a.case_id=NEW.case_id AND a.actor=NEW.actor AND a.session_id=NEW.session_id AND a.scope='patient'
   AND p.id=NEW.input->>'visit' AND p.entry->>'kind'='visit' AND julianday(p.entry->>'at')<=julianday('now')
   AND NOT EXISTS(SELECT 1 FROM plan_entries replacement WHERE replacement.replaces=p.id)
   AND NOT EXISTS(SELECT 1 FROM visit_shares s WHERE s.visit=p.id)
 );
 SELECT RAISE(ABORT,'stale_grant') WHERE coalesce(json_array_length(NEW.input,'$.recipients'),0) NOT BETWEEN 1 AND 12
 OR coalesce(json_array_length(NEW.input,'$.tasks'),-1) NOT BETWEEN 0 AND 12;
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO circle_updates(id,case_id,body) VALUES(NEW.id,NEW.case_id,NEW.input->>'text');
 INSERT INTO circle_audience(case_id,post,grant_id)
 SELECT a.case_id,NEW.id,a.grant_id FROM care_access a JOIN user u ON u.id=a.actor AND u.emailVerified=1
 JOIN json_each(NEW.input,'$.recipients') j ON j.value=a.grant_id
 WHERE a.case_id=NEW.case_id AND a.scope IN ('view','manage','coordinate');
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>json_array_length(NEW.input,'$.recipients');
 INSERT INTO visit_shares(case_id,post,visit,task_count)
 VALUES(NEW.case_id,NEW.id,NEW.input->>'visit',json_array_length(NEW.input,'$.tasks'));
 SELECT RAISE(ABORT,'stale_grant') WHERE EXISTS(
   SELECT 1 FROM json_each(NEW.input,'$.tasks') j
   WHERE coalesce(json_array_length(j.value,'$.recipients'),0) NOT BETWEEN 1 AND 12
   OR json_array_length(j.value,'$.recipients')<>(
     SELECT count(*) FROM care_access a JOIN user u ON u.id=a.actor AND u.emailVerified=1
     WHERE a.case_id=NEW.case_id AND a.scope IN ('coordinate','navigator')
     AND a.grant_id IN (SELECT value FROM json_each(j.value,'$.recipients'))
   )
 );
 -- Reuse the regular guarded task write. The server supplies independent
 -- opaque task IDs only after hashing the user's original command.
 INSERT INTO care_command(id,case_id,actor,session_id,request_key,kind,digest,input)
 SELECT j.value->>'id',NEW.case_id,NEW.actor,NEW.session_id,'visit:'||(j.value->>'id'),'task',NEW.digest,j.value
 FROM json_each(NEW.input,'$.tasks') j;
 INSERT INTO visit_tasks(case_id,post,task,position)
 SELECT NEW.case_id,NEW.id,j.value->>'id',j.key FROM json_each(NEW.input,'$.tasks') j;
 SELECT RAISE(ABORT,'stale_task') WHERE changes()<>json_array_length(NEW.input,'$.tasks');
END;
