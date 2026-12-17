-- New billable attempts must win the race against orphan compensation.
CREATE TRIGGER professional_admission_guard BEFORE INSERT ON llm_jobs
WHEN NEW.worker='pro-reports' AND NEW.idempotency_key='pro-report-attempt:' || NEW.id
BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1 FROM job_payment_records p
    WHERE p.job_id=NEW.id AND p.service_type=NEW.job_type AND p.user_id=NEW.requested_by
      AND p.payment_status IN ('reserved','free_trial','free_admin','free_upgrade')
  ) THEN RAISE(ABORT, 'pro_report_payment_not_active') END;
END;
--> statement-breakpoint
-- An administrative correction and its mandatory audit either both commit or neither does.
CREATE TRIGGER audit_admin_credit_adjustment AFTER INSERT ON credit_transactions
WHEN NEW.type='adjustment' AND NEW.mutation_mode='trigger_v1' AND NEW.id LIKE 'admin-adjustment:%'
BEGIN
  INSERT INTO support_audit_entries
    (id, actor_id, patient_id, action, resource_type, resource_id, metadata, created_at)
  VALUES (NEW.id, json_extract(NEW.metadata,'$.adjustedBy'), NEW.user_id, 'adjusted_credits',
    'credits', NEW.id, json_object('amount',NEW.amount,'balanceAfter',NEW.balance_after), NEW.created_at);
END;
--> statement-breakpoint
-- The recovered document is the admission command. Use one SQLite statement:
-- a partial batch, page inventory, source audit or public submission cannot commit.
CREATE TRIGGER admit_recovered_document AFTER INSERT ON documents
WHEN NEW.source_type='recovered_report'
  AND json_extract(CASE WHEN json_valid(NEW.metadata) THEN NEW.metadata END,'$.intake.version')=1
BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1 FROM job_payment_records p
    WHERE p.id=json_extract(NEW.metadata,'$.intake.paymentId')
      AND p.user_id=json_extract(NEW.metadata,'$.intake.payer')
      AND p.job_id=json_extract(NEW.metadata,'$.intake.jobId')
      AND p.service_type='document_ingestion'
      AND p.payment_status IN ('reserved','free_trial','free_admin')
  ) THEN RAISE(ABORT,'recovered_payment_inactive') END;
  SELECT CASE WHEN json_type(NEW.metadata,'$.intake.pages') IS NOT 'array'
    OR json_array_length(NEW.metadata,'$.intake.pages') NOT BETWEEN 2 AND 15
    OR json_array_length(NEW.metadata,'$.intake.pages') IS NOT json_extract(NEW.metadata,'$.pageCount')
    THEN RAISE(ABORT,'recovered_inventory_invalid') END;
  INSERT INTO document_recovery_batches
    (id,patient_id,recovered_document_id,uploaded_by,source_type,status,page_count,
     language,priority,payment_record_id,recovery_metadata,queued_at,created_at,updated_at)
  VALUES (json_extract(NEW.metadata,'$.recoveryBatchId'),NEW.patient_id,NEW.id,NEW.uploaded_by,
    json_extract(NEW.metadata,'$.sourceType'),'queued',json_extract(NEW.metadata,'$.pageCount'),
    NEW.language,NEW.priority,json_extract(NEW.metadata,'$.intake.paymentId'),
    json_object('sourceMetadata',json_extract(NEW.metadata,'$.intake.sourceMetadata')),
    NEW.created_at,NEW.created_at,NEW.created_at);
  INSERT INTO document_recovery_pages
    (id,batch_id,patient_id,page_number,storage_key,checksum,content_type,size_bytes,
     original_file_name,created_at,updated_at)
  SELECT lower(hex(randomblob(16))),json_extract(NEW.metadata,'$.recoveryBatchId'),NEW.patient_id,
    page.key+1,json_extract(page.value,'$.storageKey'),json_extract(page.value,'$.checksum'),
    json_extract(page.value,'$.contentType'),json_extract(page.value,'$.sizeBytes'),
    json_extract(page.value,'$.originalFileName'),NEW.created_at,NEW.created_at
  FROM json_each(NEW.metadata,'$.intake.pages') page;
  DELETE FROM document_stage_candidates
    WHERE document_id=NEW.id AND patient_id=NEW.patient_id AND cleanup_after>(unixepoch()+60)*1000
      AND (output_key=NEW.storage_key OR output_key IN (
        SELECT storage_key FROM document_recovery_pages WHERE batch_id=json_extract(NEW.metadata,'$.recoveryBatchId')));
  SELECT CASE WHEN changes()<>json_extract(NEW.metadata,'$.pageCount')+1
    THEN RAISE(ABORT,'recovered_staging_expired') END;
  INSERT INTO document_processing_jobs
    (id,document_id,patient_id,job_type,status,priority,attempts,max_attempts,trace_id,
     payload,queued_at,updated_at)
  VALUES (json_extract(NEW.metadata,'$.intake.jobId'),NEW.id,NEW.patient_id,
    'recover_multipage_report','queued',NEW.priority,0,5,json_extract(NEW.metadata,'$.intake.traceId'),
    json_object('batchId',json_extract(NEW.metadata,'$.recoveryBatchId'),
      'pageCount',json_extract(NEW.metadata,'$.pageCount')),NEW.created_at,NEW.created_at);
  INSERT INTO document_audit_entries (id,document_id,action,actor_id,notes,created_at)
  VALUES (lower(hex(randomblob(16))), NEW.id, 'recovered_report_upload', NEW.uploaded_by,
    'Uploaded recovered report with ' || json_extract(NEW.metadata,'$.pageCount') || ' pages',NEW.created_at);
  UPDATE patient_document_upload_submissions
    SET document_id=NEW.id,status='completed',completed_at=NEW.created_at,updated_at=NEW.created_at
    WHERE json_extract(NEW.metadata,'$.sourceType')='patient_upload_link'
      AND id=json_extract(NEW.metadata,'$.uploadSubmissionId') AND status='claimed'
      AND upload_link_id=json_extract(NEW.metadata,'$.uploadLinkId')
      AND patient_id=NEW.patient_id AND billing_user_id=json_extract(NEW.metadata,'$.intake.payer');
  SELECT CASE WHEN json_extract(NEW.metadata,'$.sourceType')='patient_upload_link' AND changes()<>1
    THEN RAISE(ABORT,'recovered_submission_inactive') END;
  UPDATE documents SET metadata=json_remove(NEW.metadata,'$.intake') WHERE id=NEW.id;
END;
--> statement-breakpoint
-- A dispatch error is not evidence of cancellation. Terminalization durably
-- pins its outcome before it settles a professional report.
CREATE TRIGGER professional_refund_guard BEFORE UPDATE OF payment_status ON job_payment_records
WHEN NEW.service_type IN ('his_export','patient_education') AND NEW.payment_status='refunding'
  AND EXISTS (SELECT 1 FROM llm_jobs j WHERE j.id=NEW.job_id AND j.worker='pro-reports'
    AND j.status IN ('queued','processing') AND j.terminal_outcome IS NULL)
BEGIN
  SELECT RAISE(ABORT,'professional_job_still_runnable');
END;
--> statement-breakpoint
-- The audited outbox is built from the final durable member list, not from
-- bindings proportional to the number of payees. A replay cannot re-admit it.
CREATE TRIGGER audit_payment_batch AFTER UPDATE OF status ON payment_batches
WHEN OLD.status='building' AND NEW.status='pending'
BEGIN
  INSERT INTO support_audit_entries
    (id,actor_id,patient_id,action,resource_type,resource_id,metadata,created_at)
  SELECT 'payout:' || p.id,NEW.submitted_by,p.patient_id,'queued_payment_batch','data_campaign',
    p.campaign_id,json_object('batchId',NEW.id,'paymentId',p.id,'processor',NEW.processor,
      'rewardType',p.payment_method,'amountCents',p.amount_cents,'currency',p.currency,
      'itemCount',json_extract(NEW.metadata,'$.admissionCount'),'stage','admitted'),NEW.updated_at
    FROM payment_records p WHERE p.batch_id=NEW.id;
  SELECT CASE WHEN changes() IS NOT json_extract(NEW.metadata,'$.admissionCount')
    THEN RAISE(ABORT,'payout_audit_incomplete') END;
END;
