CREATE TABLE `document_stage_candidates` (
	`output_key` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`cleanup_after` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `document_stage_candidate_document_idx` ON `document_stage_candidates` (`document_id`);--> statement-breakpoint
CREATE INDEX `document_stage_candidate_patient_idx` ON `document_stage_candidates` (`patient_id`);--> statement-breakpoint
CREATE INDEX `document_stage_candidate_cleanup_idx` ON `document_stage_candidates` (`cleanup_after`);--> statement-breakpoint
ALTER TABLE `reminder_schedules` ADD `monthly_anchor_day` integer;
--> statement-breakpoint
-- The receipt now owns the bytes. Transfer ownership atomically, leaving an
-- unreferenced candidate visible to erasure if publication is interrupted.
CREATE TRIGGER document_stage_candidate_published AFTER INSERT ON document_stage_receipts
BEGIN
  DELETE FROM document_stage_candidates WHERE output_key = NEW.output_key;
END;
--> statement-breakpoint
-- A receipt may arrive after preparation collected pointers and before DELETE.
CREATE TRIGGER document_final_stage_manifest BEFORE DELETE ON documents
BEGIN
  INSERT INTO artifact_deletion_items(id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), deletion.id, 'stage-checkpoint', r.output_key, 'pending', unixepoch(), unixepoch()
  FROM artifact_deletion_jobs deletion
  JOIN document_processing_jobs j ON j.document_id=OLD.id
  JOIN document_stage_receipts r ON r.job_id=j.id
  WHERE deletion.source_type='document' AND deletion.source_id=OLD.id
  ON CONFLICT(job_id,artifact_key) DO NOTHING;
END;
--> statement-breakpoint
-- Earlier Workflows could write random keys without a receipt. Their job-scoped
-- prefixes remain derivable until the parent job is erased.
CREATE TRIGGER document_workflow_stage_prefix_manifest BEFORE DELETE ON document_processing_jobs
WHEN OLD.execution_engine='workflow'
BEGIN
  INSERT INTO artifact_deletion_items(id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), deletion.id, 'stage-checkpoint-prefix',
    'insights/' || OLD.patient_id || '/' || OLD.document_id || '/stages/' || OLD.id || '/',
    'pending',unixepoch(),unixepoch()
  FROM artifact_deletion_jobs deletion
  WHERE (deletion.source_type='document' AND deletion.source_id=OLD.document_id)
     OR (deletion.source_type='account' AND deletion.source_id=OLD.patient_id)
  ON CONFLICT(job_id,artifact_key) DO NOTHING;
END;
--> statement-breakpoint
-- A successful cursor claim creates its outbox occurrence in the same write.
-- Preserve the delivery key used by earlier Workers so either version can retry.
CREATE TRIGGER reminder_schedule_occurrence AFTER UPDATE OF last_run_at ON reminder_schedules
WHEN OLD.active = 1 AND NEW.last_run_at = OLD.next_run_at
  AND NEW.next_run_at > OLD.next_run_at
BEGIN
  INSERT INTO reminder_deliveries
    (id, delivery_key, schedule_id, patient_id, channel, scheduled_for, payload, created_at, updated_at)
  SELECT occurrence_key, occurrence_key, NEW.id, NEW.patient_id, channel,
    NEW.last_run_at, NEW.metadata, NEW.updated_at, NEW.updated_at
  FROM (
    SELECT DISTINCT value AS channel,
      'reminder:' || NEW.id || ':' || value || ':' || (NEW.last_run_at * 1000) AS occurrence_key
    FROM json_each(CASE WHEN json_valid(NEW.channels) THEN NEW.channels ELSE '[]' END)
    WHERE type = 'text' AND value IN ('email')
  )
  WHERE true ON CONFLICT DO NOTHING;
END;
