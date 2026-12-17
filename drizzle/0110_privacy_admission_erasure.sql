-- An unambiguous version even for successive decisions in the same second.
ALTER TABLE patient_caregivers ADD COLUMN grant_revision integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE campaign_export_jobs ADD COLUMN request_binding text;
--> statement-breakpoint
CREATE TRIGGER advance_grant_revision
AFTER UPDATE OF status,relationship,role,access_level,manage_confirmed_at,manage_confirmed_by,
  revoked_at,deleted_at,invitation_expires_at ON patient_caregivers
BEGIN
  UPDATE patient_caregivers SET grant_revision=OLD.grant_revision+1 WHERE id=NEW.id;
  INSERT INTO support_audit_entries(id,actor_id,patient_id,action,resource_type,resource_id,metadata,created_at)
  SELECT lower(hex(randomblob(16))),NEW.patient_id,NEW.patient_id,'manage_reconfirmation_required',
    'caregiver_access',NEW.id,json_object('source','grant_transition','requestedLevel','manage'),unixepoch()
  WHERE NEW.status='accepted' AND NEW.deleted_at IS NULL AND NEW.revoked_at IS NULL
    AND NEW.role='manage' AND (NEW.manage_confirmed_at IS NULL OR NEW.manage_confirmed_by IS NOT NEW.patient_id)
    AND (OLD.status<>'accepted' OR OLD.role<>'manage' OR
      (OLD.manage_confirmed_at IS NOT NULL AND OLD.manage_confirmed_by IS OLD.patient_id));
END;
--> statement-breakpoint
CREATE TRIGGER review_new_manage_grant AFTER INSERT ON patient_caregivers
WHEN NEW.status='accepted' AND NEW.deleted_at IS NULL AND NEW.revoked_at IS NULL
  AND NEW.role='manage' AND (NEW.manage_confirmed_at IS NULL OR NEW.manage_confirmed_by IS NOT NEW.patient_id)
BEGIN
  INSERT INTO support_audit_entries(id,actor_id,patient_id,action,resource_type,resource_id,metadata,created_at)
    VALUES(lower(hex(randomblob(16))),NEW.patient_id,NEW.patient_id,'manage_reconfirmation_required',
      'caregiver_access',NEW.id,json_object('source','grant_creation','requestedLevel','manage'),unixepoch());
END;
--> statement-breakpoint
-- Job ID is a digest of a random operation key; the separate digest binds the
-- principal, scope and revision. Only a new admission produces an audit event.
CREATE TRIGGER audit_research_export_request AFTER INSERT ON campaign_export_jobs
WHEN NEW.request_binding IS NOT NULL
BEGIN
  INSERT INTO support_audit_entries(id,actor_id,patient_id,action,resource_type,resource_id,metadata,created_at)
    VALUES('request:' || NEW.id,NEW.requested_by,NEW.patient_id,'requested_campaign_export',
      'data_campaign',NEW.campaign_id,json_object('jobId',NEW.id,'campaignId',NEW.campaign_id,
        'consentRevision',json_extract(NEW.payload,'$.metadata.consentRevision'),
        'initiatedBy',json_extract(NEW.payload,'$.metadata.initiatedBy'),
        'includeDocuments',json(NEW.payload -> 'includeDocuments'),
        'includeBiomarkers',json(NEW.payload -> 'includeBiomarkers'),
        'includeTimeline',json(NEW.payload -> 'includeTimeline')),NEW.created_at);
END;
--> statement-breakpoint
-- Job identity and outcome survive terminal delivery. The queue envelope does not.
CREATE TRIGGER retire_export_payload AFTER UPDATE OF status ON campaign_export_jobs
WHEN NEW.status IN ('completed','canceled','failed') AND NEW.payload IS NOT NULL
BEGIN
  UPDATE campaign_export_jobs SET payload=NULL WHERE id=NEW.id;
END;
--> statement-breakpoint
UPDATE campaign_export_jobs SET status='canceled',error_code='OWNER_ERASED',error_message=NULL,
  execution_token=NULL,lease_expires_at=NULL,completed_at=unixepoch(),updated_at=unixepoch()
WHERE status IN ('queued','processing') AND (patient_id IS NULL OR requested_by IS NULL);
--> statement-breakpoint
UPDATE campaign_export_jobs SET payload=NULL WHERE status IN ('completed','canceled','failed');
--> statement-breakpoint
UPDATE integration_dead_letters SET payload=json_object('jobId',substr(id,8))
WHERE queue_name='polaris-campaign-exports' AND id LIKE 'export:%';
--> statement-breakpoint
-- Both deletion entry points use this boundary. Unknown, failed or in-flight
-- states need reconciliation, not a guess about forfeiture or retention.
CREATE TRIGGER protect_research_settlement BEFORE DELETE ON user
BEGIN
  SELECT RAISE(ABORT,'research_settlement_required') WHERE EXISTS (
    SELECT 1 FROM reward_ledger_entries r
      LEFT JOIN payment_batch_items i ON i.ledger_entry_id=r.id
      LEFT JOIN payment_batches b ON b.id=i.batch_id
      LEFT JOIN payment_records p ON p.ledger_entry_id=r.id
    WHERE r.patient_id=OLD.id AND (
      r.status NOT IN ('completed','paid','reconciled') OR
      (i.id IS NOT NULL AND (i.status<>'completed' OR b.status IS NOT 'reconciled'
        OR p.status IS NOT 'completed' OR p.batch_id IS NOT i.batch_id)) OR
      (p.id IS NOT NULL AND (p.status<>'completed' OR p.patient_id<>OLD.id OR
        p.batch_id IS NOT i.batch_id OR p.amount_cents<>r.amount_cents OR p.currency<>r.currency)))
  ) OR EXISTS (
    SELECT 1 FROM payment_records p JOIN reward_ledger_entries r ON r.id=p.ledger_entry_id
    WHERE p.patient_id=OLD.id AND (p.status<>'completed' OR r.patient_id<>OLD.id)
  ) OR EXISTS (
    SELECT 1 FROM data_exports e WHERE e.patient_id=OLD.id AND e.payment_reference IS NOT NULL
      AND e.payment_status NOT IN ('paid','completed','reconciled')
  );
  UPDATE campaign_export_jobs SET status='canceled',error_code='OWNER_ERASED',error_message=NULL,
    execution_token=NULL,lease_expires_at=NULL,completed_at=unixepoch(),updated_at=unixepoch()
    WHERE (patient_id=OLD.id OR requested_by=OLD.id) AND status IN ('queued','processing');
  UPDATE campaign_export_jobs SET payload=NULL,request_binding=NULL
    WHERE patient_id=OLD.id OR requested_by=OLD.id;
END;
