CREATE TABLE `fixture_payment_events` (
	`id` text PRIMARY KEY NOT NULL,
	`payment` text NOT NULL,
	`state` text NOT NULL,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`payment`) REFERENCES `fixture_purchases`(`payment`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `payment_status` ON `fixture_payment_events` (`payment`,`state`);--> statement-breakpoint
CREATE TABLE `fixture_purchases` (
	`id` text PRIMARY KEY NOT NULL,
	`payer` text NOT NULL,
	`request` text NOT NULL,
	`payment` text NOT NULL,
	`cents` integer NOT NULL,
	`credits` integer NOT NULL,
	FOREIGN KEY (`payer`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fixture_purchases_payment_unique` ON `fixture_purchases` (`payment`);--> statement-breakpoint
CREATE UNIQUE INDEX `fixture_request` ON `fixture_purchases` (`payer`,`request`);
--> statement-breakpoint
CREATE TRIGGER apply_payment AFTER INSERT ON fixture_payment_events
BEGIN
 INSERT INTO credit_ledger(id,payer,amount,effect,recorded)
 SELECT 'event:'||NEW.id,payer,credits,'payment:'||NEW.payment,unixepoch()
 FROM fixture_purchases WHERE payment=NEW.payment AND NEW.state='paid'
 AND NOT EXISTS(SELECT 1 FROM fixture_payment_events WHERE payment=NEW.payment AND state='refunded')
 ON CONFLICT DO NOTHING;
 INSERT INTO credit_ledger(id,payer,amount,effect,recorded)
 SELECT 'event:'||NEW.id,payer,-credits,'refund:'||NEW.payment,unixepoch()
 FROM fixture_purchases WHERE payment=NEW.payment AND NEW.state='refunded'
 AND EXISTS(SELECT 1 FROM credit_ledger WHERE effect='payment:'||NEW.payment)
 ON CONFLICT DO NOTHING;
END;
--> statement-breakpoint
CREATE TRIGGER ledger_no_delete BEFORE DELETE ON credit_ledger
BEGIN
 SELECT RAISE(ABORT,'immutable_ledger');
END;
