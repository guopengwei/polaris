CREATE TABLE `condition_decisions` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`prior` text,
	`provenance` text NOT NULL,
	`source` text,
	`label` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`prior`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`source`) REFERENCES `record_decisions`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "condition_provenance" CHECK(("condition_decisions"."provenance"='unknown' AND "condition_decisions"."source" IS NULL AND "condition_decisions"."label" IS NULL)
 OR ("condition_decisions"."provenance" IN ('personal','record') AND ("condition_decisions"."provenance"='record')=("condition_decisions"."source" IS NOT NULL)
 AND "condition_decisions"."label" IS NOT NULL AND length(trim("condition_decisions"."label")) BETWEEN 1 AND 160))
);
--> statement-breakpoint
CREATE INDEX `condition_case` ON `condition_decisions` (`case_id`);
--> statement-breakpoint
-- Pick the newest decision before checking source validity. A superseded
-- choice must never resurface when the new source stops being current.
CREATE VIEW latest_condition AS
 SELECT q.*,e.actor,e.recorded,r.document,r.revision AS source_revision,
 (q.provenance='personal' OR (q.provenance='record' AND d.status='accepted' AND d.revision=r.revision)) AS active
 FROM condition_decisions q JOIN care_events e ON e.id=q.id AND e.case_id=q.case_id
 LEFT JOIN record_decisions r ON r.id=q.source AND r.case_id=q.case_id
 LEFT JOIN care_documents d ON d.case_id=r.case_id AND d.id=r.document
 WHERE q.rowid=(SELECT max(rowid) FROM condition_decisions WHERE case_id=q.case_id);
--> statement-breakpoint
CREATE TRIGGER condition_command INSTEAD OF INSERT ON care_command WHEN NEW.kind='condition'
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions WHERE actor=NEW.actor AND session_id=NEW.session_id AND case_id=NEW.case_id AND scope='patient');
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.input->>'confirmed' IS NOT 1
 OR NEW.input->>'revision' IS NOT (SELECT coalesce(max(revision),0) FROM patient_snapshots WHERE case_id=NEW.case_id);
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.input->>'$.selection.provenance'='record' AND NOT EXISTS(
 SELECT 1 FROM record_decisions r JOIN care_documents d ON d.case_id=r.case_id AND d.id=r.document
 WHERE r.case_id=NEW.case_id AND r.id=NEW.input->>'$.selection.source' AND d.revision=r.revision
 AND d.status='accepted' AND instr(r.quote,NEW.input->>'$.selection.label')>0);
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 -- An unchanged confirmation has a retry receipt but no new clinical input.
 INSERT INTO condition_decisions(id,case_id,prior,provenance,source,label)
 SELECT NEW.id,NEW.case_id,(SELECT id FROM latest_condition WHERE case_id=NEW.case_id),
 NEW.input->>'$.selection.provenance',NEW.input->>'$.selection.source',NEW.input->>'$.selection.label'
 WHERE NOT EXISTS(SELECT 1 FROM latest_condition WHERE case_id=NEW.case_id
 AND provenance=NEW.input->>'$.selection.provenance' AND source IS NEW.input->>'$.selection.source'
 AND label IS NEW.input->>'$.selection.label');
END;
--> statement-breakpoint
CREATE TRIGGER condition_fixed BEFORE UPDATE ON condition_decisions
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
--> statement-breakpoint
CREATE TRIGGER condition_retention BEFORE DELETE ON condition_decisions
WHEN NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id AND state='cleared')
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
--> statement-breakpoint
CREATE TRIGGER erase_condition BEFORE DELETE ON patient_snapshots
WHEN EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id AND state='cleared')
BEGIN
 DELETE FROM condition_decisions WHERE case_id=OLD.case_id AND id=OLD.id;
END;
--> statement-breakpoint
DROP TRIGGER snapshot_after_review;
--> statement-breakpoint
-- Reviews and patient choices use the same synchronous publication step.
-- Both advance the head and invalidate derivatives inside the guarded write.
CREATE VIEW snapshot_request AS SELECT id,case_id FROM care_events WHERE 0;
--> statement-breakpoint
CREATE TRIGGER snapshot_after_review AFTER INSERT ON record_decisions
BEGIN
 INSERT INTO snapshot_request(id,case_id) VALUES(NEW.id,NEW.case_id);
END;
--> statement-breakpoint
CREATE TRIGGER snapshot_after_condition AFTER INSERT ON condition_decisions
BEGIN
 INSERT INTO snapshot_request(id,case_id) VALUES(NEW.id,NEW.case_id);
END;
--> statement-breakpoint
CREATE TRIGGER publish_snapshot INSTEAD OF INSERT ON snapshot_request
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NOT EXISTS(
 SELECT 1 FROM record_decisions WHERE case_id=NEW.case_id AND id=NEW.id
 UNION ALL SELECT 1 FROM condition_decisions WHERE case_id=NEW.case_id AND id=NEW.id);
 INSERT INTO patient_snapshots(id,case_id,revision,sources,manifest)
 SELECT NEW.id,NEW.case_id,1+COALESCE((SELECT max(revision) FROM patient_snapshots WHERE case_id=NEW.case_id),0),
 (SELECT json_group_array(id) FROM (
 SELECT r.id FROM record_decisions r JOIN care_documents d ON d.id=r.document AND r.revision=d.revision
 WHERE d.case_id=NEW.case_id AND d.status='accepted' ORDER BY d.id)),
 json_object('condition',json(coalesce((
 SELECT json_object('id',q.id,'prior',q.prior,'label',q.label,'provenance',q.provenance,
 'actor',q.actor,'authority','patient','recorded',q.recorded,'source',q.source,
 'document',q.document,'sourceRevision',q.source_revision)
 FROM latest_condition q WHERE q.case_id=NEW.case_id AND q.active=1),'"unknown"')),
 'conditionDecision',(SELECT id FROM latest_condition WHERE case_id=NEW.case_id),
 'accepted',json((
 SELECT json_group_array(json_object('document',d.id,'revision',d.revision,'digest',d.digest,
 'decision',r.id,'date',r.report_date,'authority',iif(h.id IS NULL,'patient','helper'),'details',json(r.details)))
 FROM care_documents d JOIN record_decisions r ON d.id=r.document AND d.revision=r.revision
 LEFT JOIN helper_events h ON h.id=r.id WHERE d.case_id=NEW.case_id AND d.status='accepted')),
 'omissions',json((SELECT json_group_array(json_object('document',id,'revision',revision,'status',status))
 FROM care_documents WHERE case_id=NEW.case_id AND status<>'accepted')));
END;
