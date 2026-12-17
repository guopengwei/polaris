-- Release contract: drain legacy exporters before switching. The conditional
-- insert is the serialization point with withdrawal. No partial publications.
CREATE TRIGGER publish_research_export AFTER INSERT ON data_exports
WHEN json_extract(CASE WHEN json_valid(NEW.metadata) THEN NEW.metadata END,'$.publicationVersion') = 1
BEGIN
  INSERT INTO support_audit_entries(id,actor_id,patient_id,action,resource_type,resource_id,metadata,created_at)
    VALUES ('audit:' || NEW.id, NEW.exported_by, NEW.patient_id, 'exported_data', 'data_campaign',
      NEW.campaign_id, json_set(NEW.metadata,'$.exportId',NEW.id,'$.campaignId',NEW.campaign_id),NEW.created_at);
  INSERT INTO reward_ledger_entries(id,patient_id,campaign_id,consent_id,export_id,entry_type,status,
    amount_cents,currency,notes,created_at,updated_at)
    SELECT NEW.payment_reference, NEW.patient_id, NEW.campaign_id, json_extract(NEW.metadata,'$.consentId'),
      NEW.id,'export','pending',json_extract(NEW.metadata,'$.rewardAmountCents'),json_extract(NEW.metadata,'$.rewardCurrency'),
      'Pending sponsor-funded compensation for this export.',NEW.created_at,NEW.created_at
    WHERE NEW.payment_reference IS NOT NULL;
  UPDATE campaign_export_jobs SET status='completed',execution_token=NULL,lease_expires_at=NULL,
    record_count=NEW.record_count,completed_at=NEW.created_at,updated_at=NEW.created_at
    WHERE id=json_extract(NEW.metadata,'$.executionJobId') AND status='processing'
      AND patient_id=NEW.patient_id AND campaign_id=NEW.campaign_id;
  SELECT RAISE(ABORT,'export_ownership_lost') WHERE json_extract(NEW.metadata,'$.executionJobId') IS NOT NULL AND changes() <> 1;
END;
--> statement-breakpoint
-- A cascading intent deletion occurs after the parent's BEFORE DELETE triggers.
-- Preserve the longest drain (including PDF writers) on the independent tombstone.
CREATE TRIGGER fence_original_upload_erasure BEFORE DELETE ON document_upload_attempts
WHEN OLD.status IN ('initializing','failed','binary_stored') AND OLD.document_id IS NULL
BEGIN
  UPDATE artifact_deletion_jobs
     SET next_attempt_at=max(coalesce(next_attempt_at,0),unixepoch()+3600)
   WHERE source_type='account' AND source_id=OLD.patient_id;
END;
--> statement-breakpoint
CREATE TRIGGER guard_original_upload_owner BEFORE INSERT ON document_upload_attempts
WHEN EXISTS (SELECT 1 FROM artifact_deletion_jobs WHERE source_type='account' AND source_id=NEW.patient_id)
BEGIN
  SELECT RAISE(ABORT,'upload_owner_erased');
END;
--> statement-breakpoint
-- A completed deletion retains item types, counts and dates, never raw keys.
CREATE TRIGGER minimize_deletion_receipt AFTER UPDATE OF status ON artifact_deletion_jobs
WHEN NEW.status='completed'
BEGIN
  UPDATE artifact_deletion_items SET artifact_key='erased:' || id,last_error=NULL
  WHERE job_id=NEW.id AND status='completed';
END;
--> statement-breakpoint
UPDATE artifact_deletion_items SET artifact_key='erased:' || id,last_error=NULL
WHERE status='completed' AND job_id IN (SELECT id FROM artifact_deletion_jobs WHERE status='completed');
