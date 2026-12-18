CREATE TABLE `delivery_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`intent` text NOT NULL,
	`ordinal` integer NOT NULL,
	`transport` text NOT NULL,
	`started` integer NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`intent`) REFERENCES `notification_intents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `delivery_sequence` ON `delivery_attempts` (`intent`,`ordinal`);--> statement-breakpoint
CREATE INDEX `delivery_expiry` ON `delivery_attempts` (`transport`,`expires`,`intent`);--> statement-breakpoint
ALTER TABLE `fixture_receipts` ADD `attempt` text REFERENCES delivery_attempts(id);
--> statement-breakpoint
-- A legacy sending row has no attempt. Never infer that an external
-- message failed merely because a receipt or a timestamp is missing.
CREATE VIEW latest_delivery_attempt AS
 SELECT a.* FROM delivery_attempts a WHERE NOT EXISTS(
 SELECT 1 FROM delivery_attempts newer WHERE newer.intent=a.intent AND newer.ordinal>a.ordinal);
--> statement-breakpoint
CREATE TRIGGER claim_delivery AFTER INSERT ON delivery_attempts
BEGIN
 SELECT RAISE(ABORT,'invalid_delivery_attempt') WHERE NEW.ordinal NOT BETWEEN 1 AND 4
 OR NEW.transport NOT IN ('fixture','opaque') OR NEW.started IS NOT unixepoch() OR NEW.expires<>NEW.started+60
 OR EXISTS(SELECT 1 FROM fixture_receipts WHERE id=NEW.intent)
 OR NEW.ordinal<>(SELECT count(*) FROM delivery_attempts WHERE intent=NEW.intent)
 OR (NEW.ordinal>1 AND NOT EXISTS(SELECT 1 FROM delivery_attempts
 WHERE intent=NEW.intent AND ordinal=NEW.ordinal-1 AND transport='fixture' AND expires<=NEW.started));
 UPDATE notification_intents SET state='sending' WHERE id=NEW.intent AND state='pending' AND receipt IS NULL
 AND id IN (SELECT id FROM eligible_delivery WHERE id=NEW.intent);
 SELECT RAISE(ABORT,'stale_delivery') WHERE changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER immutable_delivery_attempt BEFORE UPDATE ON delivery_attempts
BEGIN
 SELECT RAISE(ABORT,'immutable_attempt');
END;
--> statement-breakpoint
CREATE TRIGGER retain_delivery_attempt BEFORE DELETE ON delivery_attempts
WHEN EXISTS(SELECT 1 FROM notification_intents WHERE id=OLD.intent)
BEGIN
 SELECT RAISE(ABORT,'retain_attempt');
END;
--> statement-breakpoint
CREATE VIEW open_fixture_delivery AS
 SELECT a.intent,a.id attempt FROM latest_delivery_attempt a
 JOIN notification_intents i ON i.id=a.intent AND i.state='sending'
 JOIN eligible_delivery d ON d.id=a.intent WHERE a.transport='fixture' AND a.expires>unixepoch()
 AND NOT EXISTS(SELECT 1 FROM fixture_receipts WHERE id=a.intent);
--> statement-breakpoint
CREATE TRIGGER validate_fixture_acceptance BEFORE INSERT ON fixture_receipts
BEGIN
 SELECT RAISE(ABORT,'stale_delivery') WHERE NEW.recorded IS NOT unixepoch()
 OR NOT EXISTS(SELECT 1 FROM open_fixture_delivery WHERE intent=NEW.id AND attempt=NEW.attempt);
END;
--> statement-breakpoint
CREATE TRIGGER immutable_fixture_acceptance BEFORE UPDATE ON fixture_receipts
BEGIN
 SELECT RAISE(ABORT,'immutable_delivery');
END;
--> statement-breakpoint
CREATE TRIGGER retain_fixture_acceptance BEFORE DELETE ON fixture_receipts
WHEN NOT EXISTS(SELECT 1 FROM care_escalations e JOIN case_erasure x ON x.case_id=e.case_id
 WHERE e.id=OLD.id AND x.state='cleared')
BEGIN
 SELECT RAISE(ABORT,'retain_delivery');
END;
--> statement-breakpoint
-- An accepted occurrence must be reconciled, even on revocation or archive.
-- Only the local sink has an exhaustive store of non-acceptances.
CREATE TRIGGER guard_delivery_result BEFORE UPDATE OF state,receipt ON notification_intents
WHEN OLD.state='sending'
BEGIN
 SELECT RAISE(ABORT,'invalid_delivery_result') WHERE
 (NEW.state='sent' AND (NEW.receipt IS NULL OR NOT (
 EXISTS(SELECT 1 FROM fixture_receipts f WHERE f.id=OLD.id AND f.receipt=NEW.receipt)
 OR EXISTS(SELECT 1 FROM latest_delivery_attempt WHERE intent=OLD.id AND transport='opaque'))))
 OR (NEW.state<>'sent' AND (NEW.receipt IS NOT NULL OR EXISTS(SELECT 1 FROM fixture_receipts WHERE id=OLD.id)
 OR NOT EXISTS(SELECT 1 FROM latest_delivery_attempt a WHERE a.intent=OLD.id AND a.transport='fixture' AND (
 (NEW.state='suppressed' AND NOT EXISTS(SELECT 1 FROM eligible_delivery WHERE id=OLD.id))
 OR (a.expires<=unixepoch() AND NEW.state=iif(a.ordinal=4,'exhausted','pending')
 AND EXISTS(SELECT 1 FROM eligible_delivery WHERE id=OLD.id))))));
END;
