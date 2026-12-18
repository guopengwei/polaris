CREATE TABLE `support_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`author_grant` text NOT NULL,
	`recipient` text NOT NULL,
	`body` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recipient`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`author_grant`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `support_by_case` ON `support_requests` (`case_id`,`author_grant`);
--> statement-breakpoint
DROP VIEW care_access;
--> statement-breakpoint
CREATE VIEW care_access AS
 SELECT id AS case_id,patient AS actor,NULL AS grant_id,'patient' AS scope FROM care_cases
 UNION ALL
 SELECT case_id,member,id,CASE WHEN scope='manage' AND confirmed IS NULL THEN 'view' ELSE scope END
 FROM care_grants g WHERE revoked IS NULL AND
 (scope<>'nurse' OR EXISTS (SELECT 1 FROM covered_nurses n WHERE n.grant_id=g.id));
--> statement-breakpoint
CREATE TRIGGER eligible_task_reader BEFORE INSERT ON task_audience
WHEN NOT EXISTS (SELECT 1 FROM care_access WHERE grant_id=NEW.grant_id AND case_id=NEW.case_id)
BEGIN
 SELECT RAISE(ABORT,'stale_grant');
END;
--> statement-breakpoint
CREATE TRIGGER request_support INSTEAD OF INSERT ON care_command WHEN NEW.kind='support'
BEGIN
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO support_requests(id,case_id,author_grant,recipient,body)
 SELECT NEW.id,NEW.case_id,a.grant_id,c.patient,NEW.input->>'text'
 FROM session s JOIN user u ON u.id=s.userId JOIN care_access a ON a.actor=u.id JOIN care_cases c ON c.id=a.case_id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND s.expiresAt>unixepoch() AND u.emailVerified=1
 AND a.case_id=NEW.case_id AND a.scope='coordinate' AND c.patient=NEW.input->>'recipient';
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>1;
END;
