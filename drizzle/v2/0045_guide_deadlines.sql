CREATE TABLE `guide_deadlines` (
	`run` text PRIMARY KEY NOT NULL,
	`deadline` integer NOT NULL,
	`timed_out` integer,
	FOREIGN KEY (`run`) REFERENCES `ai_runs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guide_due` ON `guide_deadlines` (`deadline`,`run`);
--> statement-breakpoint
-- Local simulation policy. An upgrade must not restart a pending clock or
-- retroactively time out a completed run. Use the original admission time.
INSERT INTO guide_deadlines(run,deadline)
 SELECT r.id,e.recorded+900 FROM ai_runs r JOIN care_events e ON e.id=r.id AND e.case_id=r.case_id
 WHERE r.state='reserved';
--> statement-breakpoint
CREATE TRIGGER pin_guide_deadline AFTER INSERT ON ai_runs
BEGIN
 INSERT INTO guide_deadlines(run,deadline)
 VALUES(NEW.id,(SELECT recorded+900 FROM care_events WHERE id=NEW.id AND case_id=NEW.case_id));
END;
--> statement-breakpoint
CREATE TRIGGER protect_guide_deadline BEFORE UPDATE ON guide_deadlines
BEGIN
 SELECT RAISE(ABORT,'immutable_deadline') WHERE NEW.run<>OLD.run OR NEW.deadline<>OLD.deadline
 OR OLD.timed_out IS NOT NULL OR NEW.timed_out IS NOT unixepoch() OR NEW.timed_out<OLD.deadline
 OR NOT EXISTS(SELECT 1 FROM ai_runs WHERE id=NEW.run AND state='interrupted');
END;
--> statement-breakpoint
CREATE TRIGGER retain_guide_deadline BEFORE DELETE ON guide_deadlines
WHEN EXISTS(SELECT 1 FROM ai_runs WHERE id=OLD.run)
BEGIN
 SELECT RAISE(ABORT,'immutable_deadline');
END;
--> statement-breakpoint
-- A zero-credit generation must have no debit. A paid generation needs
-- the exact debit, and neither can be retried after settlement.
CREATE VIEW pending_guides AS
 SELECT r.id,d.deadline,r.price FROM ai_runs r JOIN guide_deadlines d ON d.run=r.id
 LEFT JOIN credit_ledger debit ON debit.id='reserve:'||r.id
 WHERE r.state='reserved' AND d.timed_out IS NULL
 AND ((r.price=0 AND debit.id IS NULL) OR (r.price=1 AND debit.payer=r.payer
 AND debit.amount=-r.price AND debit.effect=debit.id))
 AND NOT EXISTS(SELECT 1 FROM credit_ledger WHERE id='settle:'||r.id);
--> statement-breakpoint
CREATE TRIGGER require_guide_hold BEFORE INSERT ON ai_artifacts
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NOT EXISTS(
 SELECT 1 FROM pending_guides WHERE id=NEW.run AND deadline>unixepoch());
END;
--> statement-breakpoint
CREATE TRIGGER guide_state_guard BEFORE UPDATE OF state ON ai_runs
BEGIN
 SELECT RAISE(ABORT,'invalid_settlement') WHERE OLD.state<>'reserved'
 OR NEW.state NOT IN ('published','superseded','failed','interrupted')
 OR (NEW.state<>'superseded' AND NOT EXISTS(SELECT 1 FROM pending_guides WHERE id=OLD.id))
 OR (NEW.state='published')<>EXISTS(SELECT 1 FROM ai_artifacts WHERE run=OLD.id);
END;
--> statement-breakpoint
CREATE TRIGGER record_guide_timeout AFTER UPDATE OF state ON ai_runs WHEN NEW.state='interrupted'
BEGIN
 UPDATE guide_deadlines SET timed_out=unixepoch() WHERE run=NEW.id AND deadline<=unixepoch();
END;
--> statement-breakpoint
-- Never charge for a second request, including in another display
-- language, while the patient can still recover this snapshot for free.
CREATE TRIGGER prefer_guide_recovery BEFORE INSERT ON ai_runs WHEN NEW.price>0
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE EXISTS(
 SELECT 1 FROM recoverable_guides WHERE case_id=NEW.case_id AND snapshot=NEW.snapshot AND contract=NEW.contract);
END;
--> statement-breakpoint
-- The wallet write itself checks available balance. A payment refund can
-- put the wallet below zero, but only a real hold can return guide credits.
CREATE TRIGGER guide_wallet_guard BEFORE INSERT ON credit_ledger
WHEN NEW.id GLOB 'reserve:*' OR NEW.id GLOB 'settle:*' OR NEW.effect GLOB 'reserve:*'
 OR NEW.effect GLOB 'published:*' OR NEW.effect GLOB 'interrupted:*'
 OR NEW.effect GLOB 'failed:*' OR NEW.effect GLOB 'superseded:*'
BEGIN
 SELECT RAISE(ABORT,'invalid_settlement') WHERE NOT EXISTS(
 SELECT 1 FROM ai_runs r WHERE r.id=substr(NEW.id,instr(NEW.id,':')+1)
 AND r.price=1 AND r.payer=NEW.payer AND (
 (NEW.id='reserve:'||r.id AND NEW.effect=NEW.id AND NEW.amount=-r.price AND r.state='reserved'
  AND (SELECT coalesce(sum(amount),0) FROM credit_ledger WHERE payer=r.payer)>=r.price)
 OR (NEW.id='settle:'||r.id AND r.state IN ('published','superseded','interrupted','failed')
  AND NEW.effect=r.state||':'||r.id AND NEW.amount=iif(r.state='published',0,r.price)
  AND EXISTS(SELECT 1 FROM credit_ledger WHERE id='reserve:'||r.id AND effect=id AND payer=r.payer AND amount=-r.price))));
END;
--> statement-breakpoint
-- Withdrawal, revocation, archive and erasure must still fence the run
-- if a damaged wallet needs investigation. Do not invent a missing debit.
DROP TRIGGER settle_guide;
--> statement-breakpoint
CREATE TRIGGER settle_guide AFTER UPDATE OF state ON ai_runs
WHEN OLD.state='reserved' AND NEW.price>0
BEGIN
 INSERT INTO credit_ledger(id,payer,amount,effect,recorded)
 SELECT 'settle:'||NEW.id,NEW.payer,iif(NEW.state='published',0,NEW.price),NEW.state||':'||NEW.id,unixepoch()
 WHERE NEW.state<>'superseded' OR (
 EXISTS(SELECT 1 FROM credit_ledger WHERE id='reserve:'||NEW.id AND payer=NEW.payer AND amount=-NEW.price AND effect=id)
 AND NOT EXISTS(SELECT 1 FROM credit_ledger WHERE id='settle:'||NEW.id OR effect='superseded:'||NEW.id));
END;
