CREATE TABLE `care_transfers` (
	`item` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`recipient` text NOT NULL,
	`credential` text NOT NULL,
	`offer` text,
	`handoff` text,
	`accepted` text,
	FOREIGN KEY (`item`) REFERENCES `care_escalations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`credential`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer`) REFERENCES `care_events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`accepted`) REFERENCES `care_events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`recipient`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `transfer_recipient` ON `care_transfers` (`recipient`,`item`);
--> statement-breakpoint
CREATE TRIGGER assign_pair INSTEAD OF INSERT ON care_command WHEN NEW.kind='team_pair'
BEGIN
 INSERT INTO care_command(id,case_id,actor,session_id,request_key,kind,digest,input)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.session_id,NEW.request_key,'team_report',NEW.digest,NEW.input);
 INSERT INTO care_transfers(item,case_id,recipient,credential)
 SELECT NEW.id,NEW.case_id,grant_id,credential FROM covered_nurses
 WHERE case_id=NEW.case_id AND grant_id=NEW.input->>'backup' AND grant_id<>NEW.input->>'team';
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>1;
END;
--> statement-breakpoint
CREATE VIEW eligible_transfers AS
 SELECT t.*,n.member AS receiver,o.member AS sender,e.revision FROM care_transfers t
 JOIN care_escalations e ON e.case_id=t.case_id AND e.id=t.item
 JOIN covered_nurses n ON n.grant_id=t.recipient AND n.credential=t.credential
 JOIN covered_nurses o ON o.grant_id=e.owner AND o.credential=e.credential
 WHERE e.state='acknowledged' AND t.accepted IS NULL;
--> statement-breakpoint
CREATE TRIGGER assign_handoff INSTEAD OF INSERT ON care_command WHEN NEW.kind IN ('handoff','takeover')
BEGIN
 SELECT RAISE(ABORT,'stale_grant') WHERE NOT EXISTS (
 SELECT 1 FROM session s JOIN user u ON u.id=s.userId JOIN eligible_transfers t ON t.case_id=NEW.case_id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch()
 AND t.item=NEW.input->>'item' AND t.revision=NEW.input->>'revision'
 AND ((NEW.kind='handoff' AND t.sender=u.id AND t.offer IS NULL AND t.recipient=NEW.input->>'backup' AND NEW.input->>'reviewed'=1)
 OR (NEW.kind='takeover' AND t.receiver=u.id AND t.offer IS NOT NULL)));
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 UPDATE care_transfers SET handoff=NEW.input,offer=NEW.id WHERE NEW.kind='handoff' AND item=NEW.input->>'item';
 UPDATE care_transfers SET accepted=NEW.id WHERE NEW.kind='takeover' AND item=NEW.input->>'item';
 UPDATE care_escalations SET revision=revision+1,state='acknowledged',changed_by=NEW.actor,
 owner=iif(NEW.kind='handoff',owner,(SELECT recipient FROM care_transfers WHERE item=care_escalations.id)),
 credential=iif(NEW.kind='handoff',credential,(SELECT credential FROM care_transfers WHERE item=care_escalations.id))
 WHERE id=NEW.input->>'item' AND case_id=NEW.case_id AND revision=NEW.input->>'revision';
 SELECT RAISE(ABORT,'stale_task') WHERE changes()<>1;
END;
