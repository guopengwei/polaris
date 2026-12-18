ALTER TABLE `fixture_payment_events` ADD `body_digest` text;
--> statement-breakpoint
-- Previous receipts have no saved body. Leave them unsealed and do not
-- allow an incoming event to replace the original payment or state.
CREATE TRIGGER fixed_fixture_terms BEFORE INSERT ON fixture_purchases
BEGIN
 SELECT RAISE(ABORT,'invalid_fixture_purchase') WHERE
 NEW.credits<>1 OR NEW.cents<>100 OR NEW.payment<>'pi_fixture_'||NEW.id OR length(NEW.request)=0
 OR EXISTS(SELECT 1 FROM fixture_purchases WHERE id=NEW.id OR payment=NEW.payment
 OR (payer=NEW.payer AND request=NEW.request));
END;
--> statement-breakpoint
CREATE TRIGGER immutable_purchase BEFORE UPDATE ON fixture_purchases
BEGIN
 SELECT RAISE(ABORT,'immutable_purchase');
END;
--> statement-breakpoint
CREATE TRIGGER retain_purchase BEFORE DELETE ON fixture_purchases
BEGIN
 SELECT RAISE(ABORT,'immutable_purchase');
END;
--> statement-breakpoint
CREATE TRIGGER validate_payment_receipt BEFORE INSERT ON fixture_payment_events
BEGIN
 SELECT RAISE(ABORT,'invalid_payment_receipt') WHERE NEW.state NOT IN ('paid','unpaid','refunded')
 OR NEW.body_digest IS NULL OR length(NEW.body_digest)<>64 OR NEW.body_digest GLOB '*[^0-9a-f]*'
 OR NEW.id NOT GLOB 'evt_?*' OR NEW.recorded<>unixepoch()
 OR EXISTS(SELECT 1 FROM fixture_payment_events WHERE id=NEW.id)
 OR NOT EXISTS(SELECT 1 FROM fixture_purchases WHERE payment=NEW.payment AND cents=100 AND credits=1 AND payment='pi_fixture_'||id);
END;
--> statement-breakpoint
CREATE TRIGGER immutable_payment_receipt BEFORE UPDATE ON fixture_payment_events
BEGIN
 SELECT RAISE(ABORT,'immutable_payment_receipt');
END;
--> statement-breakpoint
CREATE TRIGGER retain_payment_receipt BEFORE DELETE ON fixture_payment_events
BEGIN
 SELECT RAISE(ABORT,'immutable_payment_receipt');
END;
--> statement-breakpoint
-- Compare insertion order even for events in the same second. A refund
-- arriving first closes the order without adding or subtracting credits.
CREATE VIEW fixture_payment_status AS
 SELECT p.id,p.payer,p.payment,p.credits,
 (SELECT min(e.rowid) FROM fixture_payment_events e WHERE e.payment=p.payment AND e.state='paid') paid,
 (SELECT min(e.rowid) FROM fixture_payment_events e WHERE e.payment=p.payment AND e.state='refunded') refunded
 FROM fixture_purchases p WHERE p.credits=1 AND p.cents=100 AND p.payment='pi_fixture_'||p.id;
--> statement-breakpoint
CREATE VIEW fixture_payment_effects AS
 SELECT 'event:'||e.id id,p.payer,p.payment,
 CASE WHEN e.state='paid' THEN p.credits ELSE -p.credits END amount,
 CASE WHEN e.state='paid' THEN 'payment:' ELSE 'refund:' END||p.payment effect,e.recorded
 FROM fixture_payment_status p JOIN fixture_payment_events e ON e.payment=p.payment
 AND e.rowid IN (p.paid,p.refunded)
 WHERE p.paid IS NOT NULL AND (p.refunded IS NULL OR p.paid<p.refunded);
--> statement-breakpoint
CREATE TRIGGER guard_fixture_credit BEFORE INSERT ON credit_ledger
WHEN NEW.effect GLOB 'payment:pi_fixture_*' OR NEW.effect GLOB 'refund:pi_fixture_*'
 OR NEW.id GLOB 'event:evt_*'
BEGIN
 SELECT RAISE(ABORT,'invalid_fixture_credit') WHERE NOT EXISTS(
 SELECT 1 FROM fixture_payment_effects WHERE id=NEW.id AND payer=NEW.payer
 AND amount=NEW.amount AND effect=NEW.effect AND recorded=NEW.recorded)
 OR EXISTS(SELECT 1 FROM credit_ledger WHERE id=NEW.id OR effect=NEW.effect);
END;
--> statement-breakpoint
DROP TRIGGER apply_payment;
--> statement-breakpoint
-- Only the original receipt may create a ledger entry. Replaying a later
-- event must never recreate a missing debit or credit.
CREATE TRIGGER apply_payment AFTER INSERT ON fixture_payment_events
BEGIN
 INSERT INTO credit_ledger(id,payer,amount,effect,recorded)
 SELECT id,payer,amount,effect,recorded FROM fixture_payment_effects
 WHERE payment=NEW.payment AND id='event:'||NEW.id;
END;
