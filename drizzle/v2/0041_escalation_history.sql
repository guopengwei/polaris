ALTER TABLE `escalation_history` ADD `origin` text DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
ALTER TABLE `escalation_history` ADD `owner` text REFERENCES care_grants(id);--> statement-breakpoint
ALTER TABLE `escalation_history` ADD `credential` text REFERENCES credential_reviews(id);--> statement-breakpoint
ALTER TABLE `escalation_history` ADD `due` integer;--> statement-breakpoint
ALTER TABLE `escalation_history` ADD `coverage` text;--> statement-breakpoint
ALTER TABLE `escalation_history` ADD `rule_version` text;--> statement-breakpoint
ALTER TABLE `escalation_history` ADD `transfer_event` text REFERENCES care_events(id);
--> statement-breakpoint
-- A previous transfer may have overwritten every trace of its sender's
-- credential. Only the current revision has a known assignment at upgrade.
UPDATE escalation_history AS h SET (origin,owner,credential,due,coverage,rule_version)=(
 SELECT 'migrated',e.owner,e.credential,e.due,e.coverage,r.version
 FROM care_escalations e JOIN safety_receipts r ON r.id=e.id AND r.case_id=e.case_id
 WHERE e.id=h.item AND e.revision=h.revision
) WHERE EXISTS(SELECT 1 FROM care_escalations e WHERE e.id=h.item AND e.revision=h.revision);
--> statement-breakpoint
DROP TRIGGER start_escalation;
--> statement-breakpoint
DROP TRIGGER record_escalation;
--> statement-breakpoint
CREATE TRIGGER start_escalation AFTER INSERT ON care_escalations
BEGIN
 INSERT INTO escalation_history(item,revision,state,actor,recorded,origin,owner,credential,due,coverage,rule_version)
 VALUES(NEW.id,NEW.revision,NEW.state,NEW.changed_by,unixepoch(),'captured',NEW.owner,NEW.credential,NEW.due,NEW.coverage,
 (SELECT version FROM safety_receipts WHERE id=NEW.id AND case_id=NEW.case_id));
 INSERT INTO notification_intents(id,state,due) VALUES(NEW.id,'pending',unixepoch());
END;
--> statement-breakpoint
-- Capture the pinned grant even on loss of coverage. In backup it identifies
-- the previous assignment, never current permission to open the check-in.
CREATE TRIGGER record_escalation AFTER UPDATE OF state,owner,credential,revision,changed_by,coverage,due ON care_escalations
BEGIN
 SELECT RAISE(ABORT,'invalid_escalation_revision') WHERE NEW.revision<>OLD.revision+1 OR NEW.coverage<>OLD.coverage OR NEW.due<>OLD.due;
 INSERT INTO escalation_history(item,revision,state,actor,recorded,origin,owner,credential,due,coverage,rule_version,transfer_event)
 VALUES(NEW.id,NEW.revision,NEW.state,NEW.changed_by,unixepoch(),'captured',NEW.owner,NEW.credential,NEW.due,NEW.coverage,
 (SELECT version FROM safety_receipts WHERE id=NEW.id AND case_id=NEW.case_id),
 CASE WHEN OLD.state='acknowledged' AND NEW.state='acknowledged'
 THEN (SELECT coalesce(accepted,offer) FROM care_transfers WHERE item=NEW.id AND case_id=NEW.case_id) END);
 UPDATE notification_intents SET state='suppressed' WHERE id=NEW.id AND state='pending' AND NEW.state NOT IN ('open','overdue');
END;
--> statement-breakpoint
CREATE TRIGGER validate_escalation_history BEFORE INSERT ON escalation_history
BEGIN
 SELECT RAISE(ABORT,'invalid_escalation_history') WHERE NEW.origin<>'captured' OR NOT EXISTS(
 SELECT 1 FROM care_escalations e JOIN care_grants g ON g.id=e.owner AND g.case_id=e.case_id
 JOIN credential_reviews c ON c.id=e.credential AND c.subject=g.member AND c.scope='nurse' AND c.approved=1
 JOIN safety_receipts r ON r.id=e.id AND r.case_id=e.case_id
 WHERE e.id=NEW.item AND e.revision=NEW.revision AND e.state=NEW.state AND e.changed_by IS NEW.actor
 AND e.owner=NEW.owner AND e.credential=NEW.credential AND e.due=NEW.due AND e.coverage=NEW.coverage AND r.version=NEW.rule_version
 AND (NEW.state NOT IN ('acknowledged','resolved') OR NEW.actor=g.member))
 OR EXISTS(SELECT 1 FROM escalation_history WHERE item=NEW.item AND revision=NEW.revision);
END;
--> statement-breakpoint
CREATE TRIGGER immutable_escalation_update BEFORE UPDATE ON escalation_history
BEGIN
 SELECT RAISE(ABORT,'immutable_escalation_history');
END;
--> statement-breakpoint
CREATE TRIGGER immutable_escalation_delete BEFORE DELETE ON escalation_history
WHEN NOT EXISTS(SELECT 1 FROM care_escalations e JOIN case_erasure x ON x.case_id=e.case_id
 WHERE e.id=OLD.item AND x.state='cleared')
BEGIN
 SELECT RAISE(ABORT,'immutable_escalation_history');
END;
