ALTER TABLE document_processing_jobs ADD COLUMN execution_engine TEXT NOT NULL DEFAULT 'queue';
ALTER TABLE document_processing_jobs ADD COLUMN execution_generation INTEGER NOT NULL DEFAULT 1;
ALTER TABLE document_processing_jobs ADD COLUMN extraction_policy TEXT NOT NULL DEFAULT 'visual-v1';
ALTER TABLE document_processing_jobs ADD COLUMN dispatch_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE document_processing_jobs ADD COLUMN first_dispatch_at INTEGER;
ALTER TABLE document_processing_jobs ADD COLUMN last_dispatch_attempt_at INTEGER;
ALTER TABLE document_processing_jobs ADD COLUMN first_work_at INTEGER;
ALTER TABLE document_processing_jobs ADD COLUMN next_retry_at INTEGER;
ALTER TABLE document_processing_jobs ADD COLUMN deadline_at INTEGER;
ALTER TABLE document_processing_jobs ADD COLUMN reservation_until INTEGER;
ALTER TABLE document_processing_jobs ADD COLUMN publication_pending INTEGER NOT NULL DEFAULT 0;
CREATE INDEX document_execution_publication_idx ON document_processing_jobs(publication_pending, updated_at);
-- Historical queue_enqueued_at can describe a redispatch. Leave first dispatch unknown.
CREATE INDEX document_execution_dispatch_idx ON document_processing_jobs(execution_engine,status,last_dispatch_attempt_at);
CREATE INDEX document_execution_capacity_idx ON document_processing_jobs(reservation_until);
CREATE TABLE document_stage_receipts (
 job_id TEXT NOT NULL REFERENCES document_processing_jobs(id) ON DELETE CASCADE,
 generation INTEGER NOT NULL, stage TEXT NOT NULL, chunk_index INTEGER NOT NULL,
 input_digest TEXT NOT NULL, output_digest TEXT NOT NULL, output_key TEXT NOT NULL,
 contract TEXT NOT NULL, started_at INTEGER NOT NULL, completed_at INTEGER NOT NULL,
 PRIMARY KEY(job_id,generation,stage,chunk_index)
);
CREATE TRIGGER account_document_stage_manifest BEFORE DELETE ON user
WHEN EXISTS (SELECT 1 FROM document_stage_receipts r JOIN document_processing_jobs j ON j.id=r.job_id WHERE j.patient_id=OLD.id)
BEGIN
 INSERT INTO artifact_deletion_jobs(id,source_type,source_id,status,created_at,updated_at)
 VALUES('account:' || OLD.id,'account',OLD.id,'pending',unixepoch(),unixepoch())
 ON CONFLICT(source_type,source_id) DO NOTHING;
 INSERT INTO artifact_deletion_items(id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
 SELECT lower(hex(randomblob(16))), 'account:' || OLD.id,'stage-checkpoint',r.output_key,'pending',unixepoch(),unixepoch()
 FROM document_stage_receipts r JOIN document_processing_jobs j ON j.id=r.job_id WHERE j.patient_id=OLD.id
 ON CONFLICT(job_id,artifact_key) DO NOTHING;
END;
-- Workflow uploads own revision zero until their first claim. Publish the
-- corresponding document transition in the same SQLite statement as the job.
CREATE TRIGGER document_workflow_status AFTER UPDATE OF status ON document_processing_jobs
WHEN NEW.execution_engine='workflow' AND OLD.status IN ('queued','processing')
 AND NEW.status IN ('processing','failed','completed','needs_manual_review') AND NEW.status<>OLD.status
BEGIN
 UPDATE document_processing_jobs SET publication_pending=1,reservation_until=NULL,next_retry_at=NULL WHERE id=NEW.id AND NEW.status<>'processing';
 UPDATE documents SET status=CASE NEW.status WHEN 'completed' THEN 'ready' WHEN 'needs_manual_review' THEN 'manual_review' ELSE NEW.status END,status_version=status_version+1,updated_at=NEW.updated_at
 WHERE coalesce(NEW.current_stage,'')<>'superseded' AND id=NEW.document_id AND patient_id=NEW.patient_id AND
 ((status='pending' AND status_version=0) OR (status='processing' AND status_version=1 AND NEW.status IN ('completed','needs_manual_review','failed')))
 AND NEW.id=(SELECT id FROM document_processing_jobs WHERE document_id=NEW.document_id ORDER BY queued_at DESC,rowid DESC LIMIT 1);
END;
