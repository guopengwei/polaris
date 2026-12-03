-- A consent event is the durable command. Its state, audit and job updates commit together.
CREATE TRIGGER apply_marketplace_consent_event
AFTER INSERT ON consent_events
WHEN NEW.event_type IN ('consent_granted', 'consent_revoked')
  AND json_extract(CASE WHEN json_valid(NEW.payload) THEN NEW.payload ELSE '{}' END, '$.transitionVersion') = 1
BEGIN
  INSERT INTO patient_consents (
    id, patient_id, campaign_id, consent_given, consent_date, consent_form_version,
    payload_hash, ip_address, user_agent, metadata, revoked_at, revoke_reason, created_at, updated_at
  ) VALUES (
    NEW.consent_id, json_extract(NEW.payload, '$.patientId'), json_extract(NEW.payload, '$.campaignId'),
    NEW.event_type = 'consent_granted', NEW.created_at, json_extract(NEW.payload, '$.consent.formVersion'),
    json_extract(NEW.payload, '$.consent.payloadHash'), json_extract(NEW.payload, '$.ipAddress'),
    json_extract(NEW.payload, '$.userAgent'), json_extract(NEW.payload, '$.consent.metadata'),
    CASE WHEN NEW.event_type = 'consent_revoked' THEN NEW.created_at END,
    json_extract(NEW.payload, '$.revokeReason'), NEW.created_at, NEW.created_at
  ) ON CONFLICT(id) DO UPDATE SET
    consent_given = excluded.consent_given, consent_date = excluded.consent_date,
    consent_form_version = excluded.consent_form_version, payload_hash = excluded.payload_hash,
    ip_address = coalesce(excluded.ip_address, patient_consents.ip_address),
    user_agent = coalesce(excluded.user_agent, patient_consents.user_agent),
    metadata = excluded.metadata, revoked_at = excluded.revoked_at,
    revoke_reason = excluded.revoke_reason, updated_at = excluded.updated_at;
  INSERT INTO support_audit_entries (id, actor_id, patient_id, action, resource_type, resource_id, metadata, created_at)
    VALUES (NEW.id, json_extract(NEW.payload, '$.actorId'), json_extract(NEW.payload, '$.patientId'),
      CASE NEW.event_type WHEN 'consent_granted' THEN 'granted_campaign_consent' ELSE 'revoked_campaign_consent' END,
      'data_campaign', json_extract(NEW.payload, '$.campaignId'),
      json_set(json_remove(NEW.payload, '$.consent', '$.metadata', '$.transitionVersion', '$.patientId', '$.actorId'),
        '$.canceledExportJobIds', json((SELECT json_group_array(id) FROM (
          SELECT id FROM campaign_export_jobs WHERE NEW.event_type = 'consent_revoked'
          AND patient_id = json_extract(NEW.payload, '$.patientId') AND campaign_id = json_extract(NEW.payload, '$.campaignId')
          AND status IN ('queued','processing') ORDER BY id LIMIT 10)))), NEW.created_at);
  UPDATE campaign_export_jobs SET status = 'canceled', error_code = 'CONSENT_REVOKED', error_message = NULL,
    execution_token = NULL, lease_expires_at = NULL, completed_at = NEW.created_at, updated_at = NEW.created_at
    WHERE NEW.event_type = 'consent_revoked' AND patient_id = json_extract(NEW.payload, '$.patientId')
    AND campaign_id = json_extract(NEW.payload, '$.campaignId') AND status IN ('queued','processing');
END;
--> statement-breakpoint
-- Provider acceptance and terminal payout results are projected in the parent
-- statement. Reconciliation never calls the payout provider.
CREATE TRIGGER payment_batch_project_outcome
AFTER UPDATE OF status ON payment_batches
WHEN NEW.status IN ('submitted','reconciled','failed')
BEGIN
  UPDATE payment_batch_items
  SET status = CASE NEW.status WHEN 'submitted' THEN 'processing' WHEN 'reconciled' THEN 'completed' ELSE 'failed' END,
      updated_at = NEW.updated_at,
      error_code = CASE WHEN NEW.status = 'failed' THEN 'provider_error' END,
      error_message = CASE WHEN NEW.status = 'failed' THEN 'payment_batch_failed' END,
      metadata = CASE WHEN json_type(CASE WHEN json_valid(NEW.metadata) THEN NEW.metadata END, '$.provider.reference') = 'text'
        THEN json_set(CASE WHEN json_valid(metadata) THEN metadata ELSE '{}' END, '$.providerReference',
          json_extract(NEW.metadata, '$.provider.reference')) ELSE metadata END
  WHERE batch_id = NEW.id AND (status = 'pending' OR (status = 'processing' AND NEW.status <> 'submitted'));

  UPDATE payment_records
  SET status = i.status,
      reference = coalesce(payment_records.reference, CASE WHEN json_type(CASE WHEN json_valid(NEW.metadata) THEN NEW.metadata END, '$.provider.reference') = 'text'
        THEN json_extract(NEW.metadata, '$.provider.reference') END),
      processed_at = CASE WHEN i.status = 'processing' THEN payment_records.processed_at ELSE coalesce(payment_records.processed_at, i.updated_at) END,
      updated_at = i.updated_at
  FROM payment_batch_items i
  WHERE i.batch_id = NEW.id AND payment_records.batch_id = NEW.id AND payment_records.ledger_entry_id = i.ledger_entry_id
    AND payment_records.status IN ('pending','processing') AND payment_records.status <> i.status;

  UPDATE reward_ledger_entries
  SET status = i.status, updated_at = i.updated_at
  FROM payment_batch_items i
  WHERE i.batch_id = NEW.id AND reward_ledger_entries.id = i.ledger_entry_id
    AND reward_ledger_entries.status IN ('pending','processing') AND reward_ledger_entries.status <> i.status;

  UPDATE data_exports
  SET payment_status = CASE i.status WHEN 'completed' THEN 'paid' ELSE i.status END
  FROM payment_batch_items i JOIN reward_ledger_entries r ON r.id = i.ledger_entry_id
  WHERE i.batch_id = NEW.id AND data_exports.id = r.export_id AND r.patient_id = data_exports.patient_id AND r.campaign_id = data_exports.campaign_id
    AND data_exports.payment_status IN ('pending','processing') AND data_exports.payment_status <> i.status;
END;
--> statement-breakpoint
-- Reuse the same projection for pre-migration receipts without changing their
-- recorded outcome times, existing terminal children, or provider references.
UPDATE payment_batches SET status = status WHERE status IN ('submitted','reconciled','failed');
