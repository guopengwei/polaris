CREATE TABLE `delivery_choices` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`address` text NOT NULL,
	`enabled` integer NOT NULL,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`actor`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `delivery_actor` ON `delivery_choices` (`actor`,`recorded`);--> statement-breakpoint
CREATE TABLE `delivery_targets` (
	`id` text PRIMARY KEY NOT NULL,
	`choice` text NOT NULL,
	`grant_id` text NOT NULL,
	`revision` integer NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `notification_intents`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`choice`) REFERENCES `delivery_choices`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`grant_id`) REFERENCES `care_grants`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `fixture_receipts` (
	`id` text PRIMARY KEY NOT NULL,
	`receipt` text NOT NULL,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `notification_intents`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fixture_receipts_receipt_unique` ON `fixture_receipts` (`receipt`);
--> statement-breakpoint
CREATE VIEW active_delivery AS
 SELECT d.id,d.actor FROM delivery_choices d JOIN user u ON u.id=d.actor
 WHERE d.enabled=1 AND d.address=u.email AND u.emailVerified=1
 AND NOT EXISTS(SELECT 1 FROM delivery_choices later WHERE later.actor=d.actor AND later.rowid>d.rowid);
--> statement-breakpoint
CREATE VIEW eligible_delivery AS
 SELECT t.id FROM delivery_targets t JOIN active_delivery a ON a.id=t.choice
 JOIN care_escalations e ON e.id=t.id AND e.owner=t.grant_id AND e.revision=t.revision
 JOIN covered_nurses n ON n.grant_id=e.owner AND n.credential=e.credential AND n.member=a.actor
 JOIN notification_intents i ON i.id=t.id
 WHERE e.state IN ('open','overdue') AND i.due<=unixepoch()
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=e.case_id AND archived=1);
--> statement-breakpoint
UPDATE notification_intents SET state='suppressed' WHERE state='pending';
--> statement-breakpoint
CREATE TRIGGER pin_delivery AFTER INSERT ON notification_intents
BEGIN
 INSERT INTO delivery_targets(id,choice,grant_id,revision)
 SELECT NEW.id,d.id,n.grant_id,e.revision FROM care_escalations e JOIN covered_nurses n ON n.grant_id=e.owner AND n.credential=e.credential
 JOIN active_delivery d ON d.actor=n.member WHERE e.id=NEW.id;
 UPDATE notification_intents SET state='suppressed' WHERE id=NEW.id AND NOT EXISTS(SELECT 1 FROM delivery_targets WHERE id=NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER stop_delivery AFTER INSERT ON delivery_choices
BEGIN
 UPDATE notification_intents SET state='suppressed' WHERE state='pending'
 AND id IN (SELECT t.id FROM delivery_targets t JOIN delivery_choices d ON d.id=t.choice WHERE d.actor=NEW.actor AND d.id<>NEW.id);
END;
