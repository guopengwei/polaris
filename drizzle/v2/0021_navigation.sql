CREATE TABLE `credential_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`scope` text NOT NULL,
	`recorded` integer NOT NULL,
	`review` text,
	FOREIGN KEY (`subject`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`review`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `credential_applications_review_unique` ON `credential_applications` (`review`);--> statement-breakpoint
CREATE UNIQUE INDEX `pending_application` ON `credential_applications` (`subject`,`scope`) WHERE "credential_applications"."review" IS NULL;
--> statement-breakpoint
CREATE TRIGGER review_application AFTER INSERT ON credential_reviews
BEGIN
 UPDATE credential_applications SET review=NEW.id WHERE subject=NEW.subject AND scope=NEW.scope AND review IS NULL;
 SELECT RAISE(ABORT,'missing_application') WHERE NEW.approved=1 AND changes()<>1;
 UPDATE care_tasks SET assignee=NULL,revision=revision+1 WHERE NEW.scope='navigator'
 AND assignee IN(SELECT id FROM care_grants WHERE member=NEW.subject AND scope='navigator');
END;
--> statement-breakpoint
CREATE VIEW active_navigators AS
 SELECT g.id AS grant_id,g.member,g.case_id,r.id AS credential FROM care_grants g
 JOIN credential_reviews r ON r.subject=g.member AND r.scope='navigator'
 WHERE g.revoked IS NULL AND g.scope='navigator' AND r.approved=1 AND r.expires>unixepoch()
 AND NOT EXISTS(SELECT 1 FROM credential_reviews later WHERE later.subject=r.subject AND later.scope=r.scope AND later.rowid>r.rowid);
--> statement-breakpoint
DROP VIEW care_access;
--> statement-breakpoint
CREATE VIEW care_access AS
 SELECT id AS case_id,patient AS actor,NULL AS grant_id,'patient' AS scope FROM care_cases
 UNION ALL
 SELECT case_id,member,id,CASE WHEN scope='manage' AND confirmed IS NULL THEN 'view' ELSE scope END
 FROM care_grants g WHERE revoked IS NULL AND (scope IN ('coordinate','view','manage')
 OR EXISTS (SELECT 1 FROM covered_nurses n WHERE n.grant_id=g.id)
 OR EXISTS (SELECT 1 FROM active_navigators n WHERE n.grant_id=g.id)
 OR EXISTS (SELECT 1 FROM assigned_physicians p WHERE p.grant_id=g.id));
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
 WHERE NEW.kind='claim' AND case_id=NEW.case_id AND id=NEW.input->>'task' AND revision=NEW.input->>'revision' AND assignee IS NULL;
 SELECT RAISE(ABORT,'stale_task') WHERE NEW.kind='claim' AND changes()<>1;
END;
