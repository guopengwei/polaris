CREATE TABLE `recovery_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`ticket` text NOT NULL,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`ticket`) REFERENCES `recovery_requests`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recovery_actions_ticket_unique` ON `recovery_actions` (`ticket`);--> statement-breakpoint
CREATE TABLE `recovery_operators` (
	`actor` text PRIMARY KEY NOT NULL,
	`revoked` integer,
	FOREIGN KEY (`actor`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `recovery_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`operator` text NOT NULL,
	`original` text NOT NULL,
	`revision` integer NOT NULL,
	FOREIGN KEY (`operator`) REFERENCES `recovery_operators`(`actor`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`original`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recovery_case` ON `recovery_requests` (`case_id`,`id`);--> statement-breakpoint
CREATE INDEX `recovery_run` ON `recovery_requests` (`original`);--> statement-breakpoint
CREATE INDEX `recovery_queue` ON `recovery_requests` (`operator`,`id`);
--> statement-breakpoint
-- The operator is a different authority from an inspector or a case member.
-- The local role is never reactivated by signing in again.
CREATE VIEW current_operators AS
 SELECT o.actor FROM recovery_operators o JOIN user u ON u.id=o.actor
 WHERE o.revoked IS NULL AND u.emailVerified=1
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE actor=o.actor);
--> statement-breakpoint
CREATE VIEW operator_sessions AS
 SELECT o.actor,s.id AS session_id FROM current_operators o JOIN session s ON s.userId=o.actor
 WHERE s.expiresAt>unixepoch();
--> statement-breakpoint
CREATE TRIGGER end_operator_identity AFTER UPDATE OF email,emailVerified ON user
WHEN NEW.email IS NOT OLD.email OR NEW.emailVerified<>1
BEGIN
 UPDATE recovery_operators SET revoked=unixepoch() WHERE actor=NEW.id AND revoked IS NULL;
END;
--> statement-breakpoint
CREATE TRIGGER permanent_operator_end BEFORE UPDATE ON recovery_operators
WHEN OLD.revoked IS NOT NULL OR NEW.actor<>OLD.actor
BEGIN
 SELECT RAISE(ABORT,'stale_grant');
END;
--> statement-breakpoint
-- Bind a request to the exact interrupted paid guide, current snapshot
-- and lifecycle. Restoring an archived case cannot reopen an old ticket.
CREATE VIEW pending_operator_recoveries AS
 SELECT q.*,e.recorded+900 expires FROM recovery_requests q
 JOIN current_operators o ON o.actor=q.operator
 JOIN care_events e ON e.id=q.id AND e.kind='requestOperator'
 JOIN recoverable_guides r ON r.id=q.original AND r.case_id=q.case_id AND r.payer=e.actor
 LEFT JOIN case_lifecycle l ON l.case_id=q.case_id
 WHERE coalesce(l.revision,0)=q.revision AND e.recorded+900>unixepoch()
 AND NOT EXISTS(SELECT 1 FROM recovery_actions a WHERE a.ticket=q.id)
 AND NOT EXISTS(SELECT 1 FROM care_access c WHERE c.actor=o.actor AND c.case_id=q.case_id)
 AND NOT EXISTS(SELECT 1 FROM ai_runs x WHERE x.case_id=r.case_id AND x.snapshot=r.snapshot
   AND x.language=r.language AND x.contract=r.contract AND x.state IN ('reserved','published'));
--> statement-breakpoint
CREATE TRIGGER operator_request INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('requestOperator','cancelOperator')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(SELECT 1 FROM verified_case_sessions
 WHERE case_id=NEW.case_id AND actor=NEW.actor AND session_id=NEW.session_id AND scope='patient');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO recovery_requests(id,case_id,operator,original,revision)
 SELECT NEW.id,NEW.case_id,o.actor,r.id,coalesce(l.revision,0)
 FROM recoverable_guides r JOIN current_operators o ON o.actor=NEW.input->>'operator'
 LEFT JOIN case_lifecycle l ON l.case_id=r.case_id
 WHERE NEW.kind='requestOperator' AND r.case_id=NEW.case_id AND r.id=NEW.input->>'run'
 AND NOT EXISTS(SELECT 1 FROM pending_operator_recoveries q WHERE q.original=r.id);
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='requestOperator' AND NOT EXISTS(
 SELECT 1 FROM pending_operator_recoveries WHERE id=NEW.id);
 INSERT INTO recovery_actions(id,case_id,ticket)
 SELECT NEW.id,NEW.case_id,q.id FROM pending_operator_recoveries q
 WHERE NEW.kind='cancelOperator' AND q.case_id=NEW.case_id AND q.id=NEW.input->>'ticket';
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='cancelOperator' AND changes()<>1;
END;
--> statement-breakpoint
-- No session identifier is persisted in the audit. Do not accept a case,
-- price, snapshot, payer, language or run ID from the operator.
CREATE VIEW operator_retry(id,actor,session_id,ticket,digest) AS SELECT NULL,NULL,NULL,NULL,NULL WHERE 0;
--> statement-breakpoint
CREATE TRIGGER operator_retry_command INSTEAD OF INSERT ON operator_retry
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(SELECT 1 FROM operator_sessions
 WHERE actor=NEW.actor AND session_id=NEW.session_id);
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 SELECT NEW.id,q.case_id,NEW.actor,'operator:'||q.id,'recover',NEW.digest
 FROM pending_operator_recoveries q WHERE q.id=NEW.ticket AND q.operator=NEW.actor
 AND (SELECT count(*) FROM care_events WHERE case_id=q.case_id AND kind='recover' AND recorded>unixepoch()-3600)<3;
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
 INSERT INTO recovery_actions(id,case_id,ticket)
 SELECT NEW.id,case_id,id FROM recovery_requests WHERE id=NEW.ticket;
 INSERT INTO ai_runs(id,case_id,snapshot,payer,language,policy,price,generation,state)
 SELECT NEW.id,r.case_id,r.snapshot,r.payer,r.language,r.policy,0,r.generation+1,'reserved'
 FROM recovery_requests q JOIN recoverable_guides r ON r.id=q.original AND r.case_id=q.case_id
 WHERE q.id=NEW.ticket;
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
 INSERT INTO guide_recoveries(id,original) SELECT NEW.id,original FROM recovery_requests WHERE id=NEW.ticket;
END;
--> statement-breakpoint
CREATE TRIGGER revoke_operator_runs AFTER UPDATE OF revoked ON recovery_operators
WHEN NEW.revoked IS NOT NULL
BEGIN
 UPDATE ai_runs SET state='superseded' WHERE state='reserved' AND id IN (
 SELECT a.id FROM recovery_actions a JOIN recovery_requests q ON a.ticket=q.id WHERE q.operator=NEW.actor);
END;
--> statement-breakpoint
CREATE TRIGGER separate_recovery_members BEFORE INSERT ON care_grants
WHEN EXISTS(SELECT 1 FROM recovery_operators WHERE actor=NEW.member)
BEGIN
 SELECT RAISE(ABORT,'stale_grant');
END;
--> statement-breakpoint
CREATE TRIGGER separate_recovery_invitations BEFORE INSERT ON care_invitations
WHEN NEW.recipient='operator@example.test' OR EXISTS(
 SELECT 1 FROM recovery_operators o JOIN user u ON u.id=o.actor WHERE u.email=NEW.recipient)
BEGIN
 SELECT RAISE(ABORT,'stale_grant');
END;
--> statement-breakpoint
CREATE TRIGGER separate_recovery_operators BEFORE INSERT ON recovery_operators
WHEN EXISTS(SELECT 1 FROM care_access WHERE actor=NEW.actor)
 OR EXISTS(SELECT 1 FROM credential_reviewers WHERE actor=NEW.actor)
 OR EXISTS(SELECT 1 FROM system_inspectors WHERE actor=NEW.actor)
BEGIN
 SELECT RAISE(ABORT,'stale_grant');
END;
--> statement-breakpoint
CREATE TRIGGER recovery_requests_UPDATE BEFORE UPDATE ON recovery_requests
BEGIN
 SELECT RAISE(ABORT,'immutable_recovery');
END;
--> statement-breakpoint
CREATE TRIGGER recovery_requests_DELETE BEFORE DELETE ON recovery_requests
BEGIN
 SELECT RAISE(ABORT,'immutable_recovery');
END;
--> statement-breakpoint
CREATE TRIGGER recovery_actions_UPDATE BEFORE UPDATE ON recovery_actions
BEGIN
 SELECT RAISE(ABORT,'immutable_recovery');
END;
--> statement-breakpoint
CREATE TRIGGER recovery_actions_DELETE BEFORE DELETE ON recovery_actions
BEGIN
 SELECT RAISE(ABORT,'immutable_recovery');
END;
