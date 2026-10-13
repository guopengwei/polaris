-- No object deletion is authorized until this single relational DELETE succeeds.
-- Immutable clinical/audit references and owned proxies deliberately reject deletion;
-- they require an explicit retention/transfer decision, never partial erasure.
CREATE TRIGGER account_artifact_manifest BEFORE DELETE ON user BEGIN
  INSERT INTO artifact_deletion_jobs (id,source_type,source_id,status,created_at,updated_at)
  VALUES ('account:' || OLD.id,'account',OLD.id,'pending',unixepoch(),unixepoch())
  ON CONFLICT(source_type,source_id) DO UPDATE SET status='pending',completed_at=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT storage_key AS artifact_key FROM documents  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT storage_key AS artifact_key FROM document_upload_attempts  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT extracted_text_storage_key AS artifact_key FROM document_insights  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT markdown_storage_key AS artifact_key FROM document_insights  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT storage_key AS artifact_key FROM document_recovery_pages  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT storage_key AS artifact_key FROM document_attachments  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT storage_key AS artifact_key FROM task_attachments  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT storage_key AS artifact_key FROM data_exports  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT validation_report_key AS artifact_key FROM data_exports  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT package_artifact_key AS artifact_key FROM trial_candidate_assessment_packages  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT artifact_key AS artifact_key FROM trial_candidate_assessment_candidate_index  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT pdf_key AS artifact_key FROM deep_search_reports  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT pdf_key AS artifact_key FROM guideline_analysis_runs  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT pdf_key AS artifact_key FROM guideline_jobs  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT pdf_key AS artifact_key FROM second_opinion_reports  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT pdf_key AS artifact_key FROM molecular_tumor_board_reports  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT pdf_key AS artifact_key FROM llm_jobs  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT pdf_key AS artifact_key FROM trial_search_pdfs  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT validation_report_key AS artifact_key FROM campaign_export_jobs  WHERE patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT a.storage_key AS artifact_key FROM message_attachments a JOIN messages m ON a.message_id=m.id JOIN message_threads t ON m.thread_id=t.id WHERE m.sender_id = OLD.id OR t.patient_id = OLD.id OR t.caregiver_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT o.artifact_key AS artifact_key FROM ai_task_outputs o JOIN ai_tasks t ON o.task_id=t.id WHERE t.patient_id = OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT a.artifact_key AS artifact_key FROM trial_match_checkpoints a JOIN trial_matching_jobs j ON a.job_id=j.id WHERE j.patient_id=OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT a.search_artifact_key AS artifact_key FROM trial_match_manifests a JOIN trial_matching_jobs j ON a.job_id=j.id WHERE j.patient_id=OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT a.input_artifact_key AS artifact_key FROM trial_match_assessment_batches a JOIN trial_matching_jobs j ON a.job_id=j.id WHERE j.patient_id=OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT a.result_artifact_key AS artifact_key FROM trial_match_assessment_batches a JOIN trial_matching_jobs j ON a.job_id=j.id WHERE j.patient_id=OLD.id
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
SELECT CASE WHEN instr(OLD.image, '?') > 0 THEN substr(OLD.image,1,instr(OLD.image,'?')-1) ELSE OLD.image END AS artifact_key WHERE CASE WHEN instr(OLD.image, '?') > 0 THEN substr(OLD.image,1,instr(OLD.image,'?')-1) ELSE OLD.image END IN ('user-avatar/' || OLD.id || '.png','user-avatar/' || OLD.id || '.jpeg','user-avatar/' || OLD.id || '.jpg','user-avatar/' || OLD.id || '.webp')
  ) WHERE artifact_key IS NOT NULL AND trim(artifact_key) <> ''
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
END;

--> statement-breakpoint
CREATE TRIGGER revoke_invalid_patient_upload_links AFTER UPDATE OF banned, is_proxy, proxy_owner_id ON user BEGIN
 UPDATE patient_document_upload_links SET status='revoked',revoked_at=unixepoch(),updated_at=unixepoch()
 WHERE status='active' AND ((patient_id=NEW.id AND (NEW.banned=1 OR NEW.is_proxy=0 OR NEW.proxy_owner_id IS NOT caregiver_id)) OR (caregiver_id=NEW.id AND NEW.banned=1));
END;
