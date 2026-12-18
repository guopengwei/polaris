CREATE TABLE `proxy_terms` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`grant_id` text NOT NULL,
	`scope` text NOT NULL,
	`previous` text,
	`verified` text,
	`reference` text,
	`expires` integer NOT NULL,
	`ended` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`previous`) REFERENCES `proxy_terms`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`verified`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`ended`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "proxy_visit_only" CHECK("proxy_terms"."scope"='visit.record'),
	CONSTRAINT "verified_document" CHECK(("proxy_terms"."verified" IS NULL)=("proxy_terms"."reference" IS NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `proxy_terms_verified_unique` ON `proxy_terms` (`verified`);--> statement-breakpoint
CREATE UNIQUE INDEX `proxy_terms_reference_unique` ON `proxy_terms` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `term_case` ON `proxy_terms` (`case_id`,`id`);--> statement-breakpoint
CREATE INDEX `term_grant` ON `proxy_terms` (`case_id`,`grant_id`);--> statement-breakpoint
CREATE TABLE `proxy_visits` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`term` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `plan_entries`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`term`) REFERENCES `proxy_terms`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);

--> statement-breakpoint
-- This synthetic register has two example subjects and one permission.
-- Neither a family relationship nor a pending Manage grant is proof.
CREATE VIEW proxy_candidates AS
 SELECT g.case_id,g.id AS grant_id,g.member,u.name
 FROM care_grants g JOIN care_invitations i ON i.id=g.invitation
 JOIN user u ON u.id=g.member JOIN care_cases c ON c.id=g.case_id
 WHERE g.revoked IS NULL AND g.scope='view' AND i.scope='view'
 AND u.emailVerified=1 AND u.email=i.recipient AND u.email=g.member||'@example.test'
 AND c.patient='mei' AND c.id='mei' AND u.id IN ('lin','kai')
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=g.case_id AND archived=1);
--> statement-breakpoint
CREATE VIEW valid_proxy_terms AS
 SELECT t.*,g.member,g.name FROM proxy_terms t JOIN proxy_candidates g
 ON g.grant_id=t.grant_id AND g.case_id=t.case_id
 WHERE t.ended IS NULL AND t.expires>unixepoch();
--> statement-breakpoint
CREATE VIEW active_stewards AS
 SELECT * FROM valid_proxy_terms WHERE verified IS NOT NULL;
--> statement-breakpoint
CREATE VIEW pending_stewards AS
 SELECT t.* FROM valid_proxy_terms t WHERE t.verified IS NULL
 AND t.previous IS (SELECT id FROM active_stewards WHERE case_id=t.case_id);
--> statement-breakpoint
CREATE TRIGGER proxy_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('nominate','verifyProxy','endProxy','proxyVisit')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NEW.input->>'confirmed' IS NOT 1 OR NOT EXISTS (
 SELECT 1 FROM session s JOIN user u ON s.userId=u.id JOIN care_cases c ON c.id=NEW.case_id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND s.expiresAt>unixepoch() AND u.emailVerified=1
 AND ((NEW.kind IN ('nominate','endProxy') AND c.patient=NEW.actor)
 OR (NEW.kind='verifyProxy' AND u.id='registrar' AND u.email='registrar@example.test')
 OR (NEW.kind='proxyVisit' AND EXISTS(SELECT 1 FROM active_stewards a WHERE a.id=NEW.input->>'term'
 AND a.case_id=c.id AND a.member=u.id AND a.scope='visit.record'))));
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO proxy_terms(id,case_id,grant_id,scope,previous,expires)
 SELECT NEW.id,c.case_id,c.grant_id,'visit.record',NEW.input->>'previous',unixepoch()+900
 FROM proxy_candidates c WHERE NEW.kind='nominate' AND c.case_id=NEW.case_id AND c.grant_id=NEW.input->>'grant'
 AND NOT EXISTS(SELECT 1 FROM pending_stewards WHERE case_id=c.case_id)
 AND NOT EXISTS(SELECT 1 FROM active_stewards WHERE grant_id=c.grant_id)
 AND NEW.input->>'previous' IS (SELECT id FROM active_stewards WHERE case_id=c.case_id);
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='nominate' AND changes()<>1;
 UPDATE proxy_terms SET verified=NEW.id,reference=NEW.input->>'reference',expires=unixepoch()+3600
 WHERE NEW.kind='verifyProxy' AND case_id=NEW.case_id AND id=NEW.input->>'term'
 AND NEW.input->>'reference'='LOCAL-'||id AND id IN (SELECT id FROM pending_stewards);
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='verifyProxy' AND changes()<>1;
 UPDATE proxy_terms SET ended=NEW.id WHERE NEW.kind='verifyProxy' AND case_id=NEW.case_id
 AND id=(SELECT previous FROM proxy_terms WHERE verified=NEW.id);
 UPDATE proxy_terms SET ended=NEW.id WHERE NEW.kind='endProxy' AND case_id=NEW.case_id
 AND id=NEW.input->>'term' AND ended IS NULL;
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='endProxy' AND changes()<>1;
 UPDATE proxy_terms SET ended=NEW.id WHERE NEW.kind='endProxy' AND case_id=NEW.case_id
 AND previous=NEW.input->>'term' AND verified IS NULL AND ended IS NULL;
 INSERT INTO plan_entries(id,case_id,entry)
 SELECT NEW.id,NEW.case_id,json_object('kind','visit','text','Visit','at',NEW.input->>'at','zone',NEW.input->>'zone')
 WHERE NEW.kind='proxyVisit';
 INSERT INTO proxy_visits(id,case_id,term)
 SELECT NEW.id,NEW.case_id,NEW.input->>'term' WHERE NEW.kind='proxyVisit';
END;
--> statement-breakpoint
DROP TRIGGER plan_command;
--> statement-breakpoint
CREATE TRIGGER plan_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('archive','restore','comfort','dose','visit','goal','directive','pulse','question')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
  SELECT 1 FROM session s JOIN user u ON s.userId=u.id JOIN care_access a ON a.actor=u.id
  WHERE s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch()
  AND a.case_id=NEW.case_id AND ((a.scope='patient' AND NEW.kind<>'pulse') OR (a.scope='coordinate' AND NEW.kind='pulse'))
 );
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind IN ('archive','restore') AND (
  NEW.input->>'confirmed' IS NOT 1 OR NEW.input->>'revision' IS NOT COALESCE((SELECT revision FROM case_lifecycle WHERE case_id=NEW.case_id),0)
  OR (NEW.kind='restore' AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=NEW.case_id AND archived=1))
 );
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.input->>'replaces' IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM plan_entries p JOIN care_events e ON e.id=p.id
  WHERE p.case_id=NEW.case_id AND p.id=NEW.input->>'replaces' AND ((e.kind=NEW.kind AND e.actor=NEW.actor) OR (NEW.kind='visit' AND e.kind='proxyVisit'))
  AND NOT EXISTS(SELECT 1 FROM plan_entries newer WHERE newer.replaces=p.id)
 );
 SELECT RAISE(ABORT,'similar_dose') WHERE NEW.kind='dose' AND NEW.input->>'reviewed' IS NOT 1 AND EXISTS (
  SELECT 1 FROM plan_entries p JOIN care_events e ON e.id=p.id WHERE e.case_id=NEW.case_id AND e.kind='dose'
  AND lower(p.entry->>'text')=lower(NEW.input->>'text')
  AND abs(unixepoch(p.entry->>'at')-unixepoch(NEW.input->>'at'))<3600
  AND p.id IS NOT (NEW.input->>'replaces') AND NOT EXISTS(SELECT 1 FROM plan_entries newer WHERE newer.replaces=p.id)
 );
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO plan_entries(id,case_id,entry,replaces)
 SELECT NEW.id,NEW.case_id,NEW.input,NEW.input->>'replaces' WHERE NEW.kind NOT IN ('archive','restore');
 INSERT INTO case_lifecycle(case_id,revision,archived)
 SELECT NEW.case_id,1,NEW.kind='archive' WHERE NEW.kind IN ('archive','restore')
 ON CONFLICT(case_id) DO UPDATE SET revision=revision+1,archived=excluded.archived;
 UPDATE care_invitations SET expires=unixepoch() WHERE NEW.kind='archive' AND case_id=NEW.case_id AND accepted IS NULL;
 UPDATE care_grants SET revoked=unixepoch(),confirmed=NULL WHERE NEW.kind='archive' AND case_id=NEW.case_id AND revoked IS NULL;
 UPDATE notification_intents SET state='suppressed' WHERE NEW.kind='archive' AND state='pending'
 AND id IN (SELECT id FROM care_escalations WHERE case_id=NEW.case_id);
END;
