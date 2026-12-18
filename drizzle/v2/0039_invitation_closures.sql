CREATE TABLE `invitation_closures` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`invitation` text NOT NULL,
	`original_expiry` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`invitation`) REFERENCES `care_invitations`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invitation_closures_invitation_unique` ON `invitation_closures` (`invitation`);
--> statement-breakpoint
-- Acceptance already requires an open invitation. Expire it in the same
-- statement as the verified actor's decision and keep the original deadline.
CREATE TRIGGER close_invitation INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('withdrawInvite','declineInvite')
BEGIN
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO invitation_closures(id,case_id,invitation,original_expiry)
 SELECT NEW.id,i.case_id,i.id,i.expires FROM care_invitations i
 JOIN care_cases c ON c.id=i.case_id
 JOIN session s ON s.id=NEW.session_id AND s.userId=NEW.actor AND s.expiresAt>unixepoch()
 JOIN user u ON u.id=s.userId AND u.emailVerified=1
 WHERE i.case_id=NEW.case_id AND i.id=NEW.input->>'invitation'
 AND i.accepted IS NULL AND i.expires>unixepoch()
 AND ((NEW.kind='withdrawInvite' AND c.patient=u.id) OR (NEW.kind='declineInvite' AND i.recipient=u.email));
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
 UPDATE care_invitations SET expires=unixepoch()
 WHERE case_id=NEW.case_id AND id=NEW.input->>'invitation' AND accepted IS NULL;
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER keep_invitation_closed BEFORE UPDATE ON care_invitations
WHEN (NEW.expires>unixepoch() OR NEW.accepted IS NOT NULL)
 AND EXISTS(SELECT 1 FROM invitation_closures WHERE invitation=OLD.id)
BEGIN
 SELECT RAISE(ABORT,'stale_case');
END;
--> statement-breakpoint
CREATE TRIGGER keep_invitation_decision BEFORE UPDATE ON invitation_closures
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
--> statement-breakpoint
CREATE TRIGGER retain_invitation_decision BEFORE DELETE ON invitation_closures
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
