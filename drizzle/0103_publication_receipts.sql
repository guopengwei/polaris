-- D1 single-statement command views. No BEGIN/COMMIT or batch() in callers.
-- Do not expose partial rows, store a second copy of user data, or accept an
-- obsolete writer after a retry has claimed a different object generation.
CREATE VIEW publish_document_upload AS SELECT
  NULL AS attempt_id, NULL AS document_id, NULL AS job_id, NULL AS patient_id,
  NULL AS actor_id, NULL AS storage_key, NULL AS checksum, NULL AS title,
  NULL AS document_type, NULL AS source_type, NULL AS content_type,
  NULL AS size_bytes, NULL AS language, NULL AS metadata, NULL AS trace_id,
  NULL AS execution_engine, NULL AS extraction_policy, NULL AS deadline_at,
  NULL AS payload, NULL AS audit_id, NULL AS notes, NULL AS published_at
WHERE 0;
--> statement-breakpoint
CREATE TRIGGER publish_document_upload_v1 INSTEAD OF INSERT ON publish_document_upload
BEGIN
  SELECT RAISE(ABORT, 'document_upload_intent_changed')
  WHERE NOT EXISTS (
    SELECT 1 FROM document_upload_attempts WHERE id = NEW.attempt_id
      AND patient_id = NEW.patient_id AND actor_id IS NEW.actor_id
      AND checksum = NEW.checksum AND storage_key = NEW.storage_key
      AND status = 'initializing' AND document_id IS NULL AND job_id IS NULL
      AND payment_record_id IS NULL
  );
  INSERT INTO documents (
    id, patient_id, title, document_type, source_type, storage_key, checksum,
    content_type, size_bytes, language, status, priority, version, uploaded_by,
    uploaded_at, archived_at, metadata, created_at, updated_at
  ) VALUES (
    NEW.document_id, NEW.patient_id, NEW.title, NEW.document_type, NEW.source_type,
    NEW.storage_key, NEW.checksum, NEW.content_type, NEW.size_bytes, NEW.language,
    'pending', 'standard', 1, NEW.actor_id, NEW.published_at, NULL, NEW.metadata,
    NEW.published_at, NEW.published_at
  );
  INSERT INTO document_processing_jobs (
    id, document_id, patient_id, job_type, status, priority, attempts, max_attempts,
    trace_id, execution_engine, extraction_policy, deadline_at, payload, queued_at, updated_at
  ) VALUES (
    NEW.job_id, NEW.document_id, NEW.patient_id, 'ingest', 'queued', 'standard', 0, 5,
    NEW.trace_id, NEW.execution_engine, NEW.extraction_policy, NEW.deadline_at,
    NEW.payload, NEW.published_at, NEW.published_at
  );
  INSERT INTO document_audit_entries (id, document_id, action, actor_id, notes, created_at)
  VALUES (NEW.audit_id, NEW.document_id, 'upload', NEW.actor_id, NEW.notes, NEW.published_at);
  SELECT RAISE(ABORT, 'document_upload_audit_missing') WHERE changes() <> 1;
  UPDATE document_upload_attempts
  SET document_id = NEW.document_id, job_id = NEW.job_id, status = 'binary_stored',
      last_error = NULL, updated_at = NEW.published_at
  WHERE id = NEW.attempt_id AND status = 'initializing' AND storage_key = NEW.storage_key;
  SELECT RAISE(ABORT, 'document_upload_receipt_missing') WHERE changes() <> 1;
END;
--> statement-breakpoint
-- Persist immutable input and any legacy completed result descriptors together.
-- The array position is the only source of the batch index.
CREATE VIEW publish_trial_checkpoint AS SELECT
  NULL AS job_id, NULL AS search_key, NULL AS search_digest, NULL AS search_size,
  NULL AS next_index, NULL AS batch_count, NULL AS descriptors, NULL AS published_at
WHERE 0;
--> statement-breakpoint
CREATE TRIGGER publish_trial_checkpoint_v1 INSTEAD OF INSERT ON publish_trial_checkpoint
BEGIN
  SELECT RAISE(ABORT, 'trial_checkpoint_descriptor_count')
  WHERE json_type(NEW.descriptors) IS NOT 'array'
     OR json_array_length(NEW.descriptors) <> NEW.batch_count
     OR NEW.next_index NOT BETWEEN 0 AND NEW.batch_count;
  INSERT INTO trial_match_manifests (
    job_id, schema_version, search_artifact_key, search_sha256, search_size_bytes,
    current_batch_index, total_batches, status, created_at, updated_at
  ) VALUES (NEW.job_id, 1, NEW.search_key, NEW.search_digest, NEW.search_size,
    NEW.next_index, NEW.batch_count, 'staging', NEW.published_at, NEW.published_at);
  INSERT INTO trial_match_assessment_batches (
    id, job_id, batch_index, input_artifact_key, input_sha256, input_size_bytes,
    result_artifact_key, result_sha256, result_size_bytes, status, created_at, updated_at
  )
  SELECT json_extract(v.value, '$.id'), NEW.job_id, v.key,
    json_extract(v.value, '$.inputArtifact.key'), json_extract(v.value, '$.inputArtifact.sha256'),
    json_extract(v.value, '$.inputArtifact.sizeBytes'), json_extract(v.value, '$.resultArtifact.key'),
    json_extract(v.value, '$.resultArtifact.sha256'), json_extract(v.value, '$.resultArtifact.sizeBytes'),
    CASE WHEN v.key < NEW.next_index THEN 'completed' ELSE 'pending' END,
    NEW.published_at, NEW.published_at
  FROM json_each(NEW.descriptors) v;
  SELECT RAISE(ABORT, 'trial_checkpoint_incomplete')
  WHERE changes() <> NEW.batch_count OR EXISTS (
    SELECT 1 FROM trial_match_assessment_batches b WHERE b.job_id = NEW.job_id AND (
      b.batch_index NOT BETWEEN 0 AND NEW.batch_count - 1 OR
      (b.batch_index < NEW.next_index AND (b.result_artifact_key IS NULL OR
        b.result_sha256 IS NULL OR b.result_size_bytes IS NULL)) OR
      (b.batch_index >= NEW.next_index AND b.result_artifact_key IS NOT NULL)
    )
  );
  UPDATE trial_match_manifests SET status = 'ready' WHERE job_id = NEW.job_id AND status = 'staging';
  SELECT RAISE(ABORT, 'trial_checkpoint_not_promoted') WHERE changes() <> 1;
END;
--> statement-breakpoint
-- Only the sequential path advances a cursor. Parallel claims use schema 2.
CREATE TRIGGER advance_trial_checkpoint_v1
AFTER UPDATE OF result_artifact_key ON trial_match_assessment_batches
WHEN OLD.status = 'pending' AND NEW.status = 'completed'
  AND EXISTS (SELECT 1 FROM trial_match_manifests WHERE job_id = NEW.job_id AND schema_version = 1)
BEGIN
  UPDATE trial_match_manifests SET current_batch_index = NEW.batch_index + 1, updated_at = NEW.updated_at
  WHERE job_id = NEW.job_id AND status = 'ready' AND current_batch_index = NEW.batch_index
    AND NEW.batch_index < total_batches AND NEW.result_artifact_key IS NOT NULL
    AND NEW.result_sha256 IS NOT NULL AND NEW.result_size_bytes IS NOT NULL;
  SELECT RAISE(ABORT, 'trial_checkpoint_cursor_conflict') WHERE changes() <> 1;
END;
