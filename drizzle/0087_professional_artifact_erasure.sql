-- Only professional result references are R2 keys. Include deterministic keys
-- for crashes between artifact publication and canonical result publication.
CREATE TRIGGER account_professional_artifact_manifest BEFORE DELETE ON user BEGIN
  INSERT INTO artifact_deletion_jobs (id,source_type,source_id,status,created_at,updated_at)
  VALUES ('account:' || OLD.id,'account',OLD.id,'pending',unixepoch(),unixepoch())
  ON CONFLICT(source_type,source_id) DO UPDATE SET status='pending',completed_at=NULL,updated_at=unixepoch();
  INSERT INTO artifact_deletion_items (id,job_id,artifact_type,artifact_key,status,created_at,updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending',unixepoch(),unixepoch()
  FROM (
    SELECT result_ref AS artifact_key FROM llm_jobs
      WHERE patient_id=OLD.id AND worker='pro-reports' AND job_type IN ('his_export','patient_education')
    UNION
    SELECT CASE job_type WHEN 'his_export' THEN 'pro-reports/his-export/' || id || '.json'
      ELSE 'pro-reports/patient-education/' || id || '.md' END FROM llm_jobs
      WHERE patient_id=OLD.id AND worker='pro-reports' AND job_type IN ('his_export','patient_education')
    UNION
    SELECT json_extract(terminal_outcome, '$.resultRef') FROM llm_jobs
      WHERE patient_id=OLD.id AND worker='pro-reports' AND json_valid(terminal_outcome)
  ) WHERE artifact_key LIKE 'pro-reports/%'
  ON CONFLICT(job_id,artifact_key) DO UPDATE SET status='pending',completed_at=NULL,last_error=NULL,updated_at=unixepoch();
END;
