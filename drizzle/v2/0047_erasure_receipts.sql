ALTER TABLE `case_erasure` ADD `manifest_version` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `case_erasure` ADD `verified_objects` integer;--> statement-breakpoint
ALTER TABLE `case_erasure` ADD `manifest_digest` text;--> statement-breakpoint
CREATE INDEX `erasure_by_case_key` ON `erasure_manifest` (`case_id`,`object_key`);
--> statement-breakpoint
-- Legacy completions have no independent receipt. Do not certify an
-- existing backup by calculating a new digest from the backup itself.
CREATE TRIGGER protect_erasure_state BEFORE UPDATE ON case_erasure
BEGIN
 SELECT RAISE(ABORT,'invalid_erasure') WHERE OLD.state='verified'
 OR NEW.actor IS NOT OLD.actor OR NEW.case_id IS NOT OLD.case_id OR NEW.requested IS NOT OLD.requested
 OR NOT ((NEW.state=OLD.state AND NEW.manifest_version=OLD.manifest_version+1)
  OR (NEW.manifest_version=OLD.manifest_version AND
   ((OLD.state='held' AND NEW.state='cleared') OR (OLD.state='cleared' AND NEW.state='verified'))));
 SELECT RAISE(ABORT,'invalid_erasure') WHERE NEW.state<>'verified' AND
 (NEW.verified IS NOT NULL OR NEW.verified_objects IS NOT NULL OR NEW.manifest_digest IS NOT NULL);
 SELECT RAISE(ABORT,'invalid_erasure') WHERE NEW.state='verified' AND (
 NEW.verified IS NOT unixepoch() OR NEW.verified<OLD.requested OR length(NEW.manifest_digest) IS NOT 64
 OR NEW.manifest_digest GLOB '*[^0-9a-f]*'
 OR NEW.verified_objects IS NOT (SELECT count(*) FROM erasure_manifest WHERE case_id=NEW.case_id)
 OR EXISTS(SELECT 1 FROM erasure_manifest WHERE case_id=NEW.case_id AND
 (removed IS NULL OR removed<NEW.requested OR removed>NEW.verified OR instr(object_key,'cases/'||NEW.case_id||'/')<>1)));
END;
--> statement-breakpoint
CREATE TRIGGER retain_erasure_state BEFORE DELETE ON case_erasure
BEGIN
 SELECT RAISE(ABORT,'retain_erasure');
END;
--> statement-breakpoint
CREATE TRIGGER scope_erasure_entry BEFORE INSERT ON erasure_manifest
BEGIN
 SELECT RAISE(ABORT,'invalid_manifest') WHERE NEW.removed IS NOT NULL
 OR instr(NEW.object_key,'cases/'||NEW.case_id||'/')<>1
 OR NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=NEW.case_id AND state IN ('held','cleared'));
END;
--> statement-breakpoint
CREATE TRIGGER guard_erasure_entry BEFORE UPDATE ON erasure_manifest
BEGIN
 SELECT RAISE(ABORT,'invalid_manifest') WHERE NEW.case_id<>OLD.case_id OR NEW.object_key<>OLD.object_key
 OR (NEW.removed IS NOT NULL AND NEW.removed IS NOT unixepoch())
 OR NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=NEW.case_id AND state='cleared');
END;
--> statement-breakpoint
CREATE TRIGGER retain_erasure_entry BEFORE DELETE ON erasure_manifest
BEGIN
 SELECT RAISE(ABORT,'retain_manifest');
END;
--> statement-breakpoint
CREATE TRIGGER register_erasure_entry AFTER INSERT ON erasure_manifest
BEGIN
 UPDATE case_erasure SET manifest_version=manifest_version+1 WHERE case_id=NEW.case_id;
END;
--> statement-breakpoint
CREATE TRIGGER revise_erasure_entry AFTER UPDATE OF removed ON erasure_manifest
WHEN NEW.removed IS NOT OLD.removed
BEGIN
 UPDATE case_erasure SET manifest_version=manifest_version+1 WHERE case_id=NEW.case_id;
END;
--> statement-breakpoint
-- Trial packages, including already missing objects, need a receipt too.
CREATE TRIGGER hold_trial_packages AFTER INSERT ON case_erasure
BEGIN
 INSERT OR IGNORE INTO erasure_manifest(case_id,object_key)
 SELECT case_id,object_key FROM trial_reviews t WHERE t.case_id=NEW.case_id AND NOT EXISTS(
 SELECT 1 FROM case_object_writes w WHERE w.case_id=t.case_id AND w.object_key=t.object_key);
END;
--> statement-breakpoint
INSERT OR IGNORE INTO erasure_manifest(case_id,object_key)
SELECT t.case_id,t.object_key FROM trial_reviews t JOIN case_erasure x ON x.case_id=t.case_id WHERE x.state IN ('held','cleared');
--> statement-breakpoint
CREATE TRIGGER retired_case_session BEFORE INSERT ON session
WHEN EXISTS(SELECT 1 FROM case_erasure WHERE actor=NEW.userId)
BEGIN
 SELECT RAISE(ABORT,'retired_identity');
END;
--> statement-breakpoint
-- Content and active authority are incompatible with completed erasure.
-- Keep account, event, grant and ledger tombstones for reconciliation.
CREATE VIEW erased_case_residue AS
 SELECT c.id case_id FROM care_cases c WHERE
 EXISTS(SELECT 1 FROM session WHERE userId=c.patient)
 OR EXISTS(SELECT 1 FROM user WHERE id=c.patient AND emailVerified<>0)
 OR NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=c.id AND archived=1)
 OR EXISTS(SELECT 1 FROM care_grants WHERE case_id=c.id AND revoked IS NULL)
 OR EXISTS(SELECT 1 FROM care_invitations WHERE case_id=c.id AND accepted IS NULL AND expires>unixepoch())
 OR EXISTS(SELECT 1 FROM case_object_writes WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM room_intents WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM symptom_checkins WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM safety_receipts WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_tasks WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_escalations WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM plan_entries WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM record_decisions WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_documents WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM patient_snapshots WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM ai_runs WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM support_requests WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_transfers WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM upload_links WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM source_assignments WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_delegations WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM circle_updates WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM proxy_visits WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM keepsake_audience WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM guide_translations WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM visit_reminders WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM companion_turns WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM task_outcomes WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM condition_decisions WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM backup_requests WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM visit_shares WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM visit_tasks WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM trial_dispositions WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM trial_reviews WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM helper_requests WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM support_choices WHERE case_id=c.id);
