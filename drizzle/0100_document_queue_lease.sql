ALTER TABLE `document_processing_jobs` ADD `queue_lease_expires_at` integer;
--> statement-breakpoint
-- Publish an exhausted queue job and its active document in a single write.
CREATE TRIGGER document_queue_interruption_failed
AFTER UPDATE OF status ON document_processing_jobs
WHEN NEW.execution_engine = 'queue'
  AND OLD.status IN ('queued', 'processing') AND NEW.status = 'failed'
  AND NEW.current_stage = 'processing_interrupted'
  AND NEW.attempts >= NEW.max_attempts
  AND NEW.id = (SELECT id FROM document_processing_jobs WHERE document_id = NEW.document_id
                ORDER BY queued_at DESC, rowid DESC LIMIT 1)
  AND EXISTS (SELECT 1 FROM documents WHERE id = NEW.document_id AND patient_id = NEW.patient_id
              AND status IN ('pending', 'processing') AND archived_at IS NULL)
BEGIN
  UPDATE documents SET status = 'failed', status_version = status_version + 1, updated_at = NEW.updated_at
  WHERE id = NEW.document_id;
  UPDATE document_recovery_batches
  SET status = 'failed', last_error = NEW.last_error, completed_at = NEW.completed_at, updated_at = NEW.updated_at
  WHERE recovered_document_id = NEW.document_id AND patient_id = NEW.patient_id AND status IN ('queued', 'processing');
END;
