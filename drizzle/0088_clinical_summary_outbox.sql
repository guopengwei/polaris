-- Admit the owner and canonical dispatch intent with one database statement.
CREATE TRIGGER clinical_summary_execution_outbox
AFTER INSERT ON ai_tasks
WHEN NEW.task_type = 'admin_clinical_summary'
 AND json_valid(NEW.payload)
 AND json_extract(NEW.payload, '$.runtimeV2') = 1
BEGIN
 INSERT INTO llm_jobs (
   id, worker, job_type, patient_id, requested_by, request_key, idempotency_key,
   payload, status, phase, priority, legacy_table, legacy_job_id,
   dispatch_pending_at, available_at, queued_at, created_at, updated_at
 ) VALUES (
   NEW.id, 'ai', NEW.task_type, NEW.patient_id, NEW.patient_id,
   NEW.idempotency_key, NEW.idempotency_key || ':' || NEW.id,
   json_object('documentIds', json('[]'), 'payload', json(NEW.payload),
               'language', json_extract(NEW.payload, '$.language')),
   'queued', 'default', NEW.priority, 'ai_tasks', NEW.id,
   NEW.queued_at, NEW.queued_at, NEW.queued_at, NEW.queued_at, NEW.updated_at
 );
END;
