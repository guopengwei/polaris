CREATE TABLE `task_origins` (
	`task` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`recipients` text NOT NULL,
	`since_revision` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`task`) REFERENCES `care_tasks`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "task_origin_revision" CHECK("task_origins"."since_revision">=0),
	CONSTRAINT "task_origin_size" CHECK(json_array_length("task_origins"."recipients") BETWEEN 1 AND 12)
);
--> statement-breakpoint
CREATE TABLE `task_releases` (
	`case_id` text NOT NULL,
	`task` text NOT NULL,
	`revision` integer NOT NULL,
	`grant_id` text NOT NULL,
	`reason` text NOT NULL,
	`review` text,
	`replacement` text,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`review`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`task`) REFERENCES `care_tasks`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`replacement`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "task_release_reason" CHECK(("task_releases"."reason" IN ('identity','downgraded','revoked') AND "task_releases"."review" IS NULL) OR ("task_releases"."reason" IN ('expired','withdrawn','renewed') AND "task_releases"."review" IS NOT NULL)),
	CONSTRAINT "task_replacement" CHECK("task_releases"."replacement" IS NULL OR ("task_releases"."reason"='expired' AND "task_releases"."replacement"<>"task_releases"."grant_id"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_release_revision` ON `task_releases` (`task`,`revision`);
--> statement-breakpoint
-- Older audience rows were inserted from json_each. Preserve their observed
-- order and let recovery compare it to the original command digest. Never
-- fabricate a reason for a transition that happened before this migration.
INSERT INTO task_origins(case_id,task,recipients,since_revision)
 SELECT case_id,id,(SELECT json_group_array(grant_id) FROM
 (SELECT grant_id FROM task_audience a WHERE a.task=t.id ORDER BY a.rowid)),revision
 FROM care_tasks t;
--> statement-breakpoint
CREATE TRIGGER keep_task_body BEFORE UPDATE OF body ON care_tasks
BEGIN
 SELECT RAISE(ABORT,'immutable_body');
END;
--> statement-breakpoint
CREATE TRIGGER keep_task_origin BEFORE UPDATE ON task_origins
BEGIN
 SELECT RAISE(ABORT,'immutable_origin');
END;
--> statement-breakpoint
CREATE TRIGGER retain_task_origin BEFORE DELETE ON task_origins
WHEN NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id AND state='cleared')
BEGIN
 SELECT RAISE(ABORT,'immutable_origin');
END;
--> statement-breakpoint
CREATE TRIGGER keep_task_audience BEFORE UPDATE ON task_audience
BEGIN
 SELECT RAISE(ABORT,'immutable_audience');
END;
--> statement-breakpoint
CREATE TRIGGER retain_task_audience BEFORE DELETE ON task_audience
WHEN NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id AND state='cleared')
BEGIN
 SELECT RAISE(ABORT,'immutable_audience');
END;
--> statement-breakpoint
CREATE TRIGGER original_task_reader BEFORE INSERT ON task_audience
WHEN NOT EXISTS(SELECT 1 FROM task_origins o,json_each(o.recipients) j
 WHERE o.task=NEW.task AND o.case_id=NEW.case_id AND j.value=NEW.grant_id)
BEGIN
 SELECT RAISE(ABORT,'immutable_audience');
END;
--> statement-breakpoint
CREATE TRIGGER keep_task_release BEFORE UPDATE ON task_releases
BEGIN
 SELECT RAISE(ABORT,'immutable_release');
END;
--> statement-breakpoint
CREATE TRIGGER retain_task_release BEFORE DELETE ON task_releases
WHEN NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id AND state='cleared')
BEGIN
 SELECT RAISE(ABORT,'immutable_release');
END;
--> statement-breakpoint
-- Resolve a lapse or withdrawal before releasing tasks on renewal.
-- SQLite makes no ordering promise for separate AFTER INSERT triggers.
DROP TRIGGER review_application;
--> statement-breakpoint
DROP TRIGGER refresh_staff_standing;
--> statement-breakpoint
CREATE TRIGGER review_application AFTER INSERT ON credential_reviews
BEGIN
 UPDATE credential_applications SET review=NEW.id WHERE subject=NEW.subject AND scope=NEW.scope AND review IS NULL;
 SELECT RAISE(ABORT,'missing_application') WHERE NEW.approved=1 AND changes()<>1;
 INSERT INTO staff_grant_closures(grant_id,review,reason,recorded)
 SELECT g.id,CASE WHEN prior.expires<=NEW.recorded THEN prior.id ELSE NEW.id END,
 CASE WHEN prior.expires<=NEW.recorded THEN 'expired' ELSE 'withdrawn' END,NEW.recorded
 FROM care_grants g JOIN care_invitations i ON i.id=g.invitation
 JOIN credential_reviews prior ON prior.rowid=(SELECT max(r.rowid) FROM credential_reviews r
 WHERE r.subject=NEW.subject AND r.scope=NEW.scope AND r.rowid<NEW.rowid)
 WHERE g.member=NEW.subject AND g.scope=NEW.scope AND g.revoked IS NULL
 AND prior.approved=1 AND i.accepted<prior.expires AND (NEW.approved=0 OR prior.expires<=NEW.recorded);
 INSERT INTO room_intents(case_id,id,due)
 SELECT case_id,'room-'||lower(hex(randomblob(16))),unixepoch()
 FROM care_grants g WHERE member=NEW.subject AND scope=NEW.scope AND revoked IS NULL
 AND NEW.approved=1 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=g.case_id)
 ON CONFLICT(case_id) DO UPDATE SET id=excluded.id,due=excluded.due;
 UPDATE care_tasks SET assignee=NULL,revision=revision+1 WHERE NEW.scope='navigator'
 AND assignee IN(SELECT id FROM care_grants WHERE member=NEW.subject AND scope='navigator');
END;
--> statement-breakpoint
-- A direct claim over an expired navigator replaces the owner in the same
-- revision. A voluntary return or completion already has a task_outcome.
-- Classify the old grant at the transition, before later re-verification or
-- a new review can change the evidence. A grant can be revoked by archive.
CREATE TRIGGER record_task_release BEFORE UPDATE OF assignee ON care_tasks
WHEN OLD.assignee IS NOT NULL AND NEW.assignee IS NOT OLD.assignee
 AND NOT EXISTS(SELECT 1 FROM task_outcomes WHERE task=OLD.id AND revision=OLD.revision)
BEGIN
 INSERT INTO task_releases(case_id,task,revision,grant_id,reason,review,replacement,recorded)
 SELECT OLD.case_id,OLD.id,OLD.revision,g.id,
 CASE WHEN u.emailVerified<>1 THEN 'identity'
      WHEN c.reason IS NOT NULL THEN c.reason
      WHEN g.revoked IS NOT NULL THEN 'revoked'
      WHEN g.scope='view' THEN 'downgraded'
      WHEN r.approved=0 THEN 'withdrawn'
      WHEN r.expires<=unixepoch() THEN 'expired'
      WHEN r.approved=1 AND r.recorded=unixepoch() THEN 'renewed' END,
 CASE WHEN u.emailVerified<>1 THEN NULL
      WHEN c.reason IS NOT NULL THEN c.review
      WHEN g.revoked IS NULL THEN r.id END,
 NEW.assignee,unixepoch()
 FROM care_grants g JOIN user u ON u.id=g.member
 LEFT JOIN staff_grant_closures c ON c.grant_id=g.id
 LEFT JOIN credential_reviews r ON g.scope='navigator' AND r.rowid=(
  SELECT max(rowid) FROM credential_reviews WHERE subject=g.member AND scope='navigator')
 WHERE g.id=OLD.assignee AND OLD.revision+1=NEW.revision;
 SELECT RAISE(ABORT,'stale_task') WHERE changes()<>1;
END;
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
 INSERT INTO task_origins(case_id,task,recipients)
 SELECT NEW.case_id,NEW.id,NEW.input->'recipients' WHERE NEW.kind='task';
 INSERT INTO task_audience(case_id,task,grant_id)
 SELECT NEW.case_id,NEW.id,g.id FROM care_grants g JOIN json_each(NEW.input,'$.recipients') j ON j.value=g.id
 WHERE NEW.kind='task' AND g.case_id=NEW.case_id AND g.revoked IS NULL;
 SELECT RAISE(ABORT,'stale_grant') WHERE NEW.kind='task' AND changes()<>json_array_length(NEW.input,'$.recipients');
 UPDATE care_tasks SET revision=revision+1,assignee=(SELECT grant_id FROM care_access WHERE actor=NEW.actor AND case_id=NEW.case_id)
 WHERE NEW.kind='claim' AND case_id=NEW.case_id AND id=NEW.input->>'task' AND revision=NEW.input->>'revision' AND id IN (SELECT id FROM current_tasks WHERE id=NEW.input->>'task' AND assignee IS NULL);
 SELECT RAISE(ABORT,'stale_task') WHERE NEW.kind='claim' AND changes()<>1;
END;
