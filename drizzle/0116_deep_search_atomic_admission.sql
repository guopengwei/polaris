-- The canonical dispatch receipt and its visible report are admitted together.
-- Historical/regeneration producers do not send this versioned marker.
CREATE TRIGGER deep_search_atomic_admission
AFTER INSERT ON llm_jobs
WHEN NEW.worker = 'deep-search' AND NEW.job_type = 'deep-search'
 AND json_extract(CASE WHEN json_valid(NEW.payload) THEN NEW.payload END,
                  '$.deepSearchAdmission.contract') = 'deep-search-owner/1'
BEGIN
 SELECT RAISE(ABORT, 'deep_search_admission_invalid')
 WHERE NEW.status <> 'queued' OR NEW.phase <> 'researching'
    OR NEW.legacy_table IS NOT 'deep_search_reports'
    OR NEW.legacy_job_id IS NOT NEW.id OR NEW.requested_by IS NULL
    OR NEW.request_key IS NULL OR NEW.idempotency_key IS NOT NEW.id
    OR NEW.refresh_item_id IS NOT NULL OR NEW.dispatch_pending_at IS NULL
    OR json_extract(NEW.payload, '$.reportId') IS NOT NEW.id
    OR json_extract(NEW.payload, '$.patientId') IS NOT NEW.patient_id
    OR json_extract(NEW.payload, '$.promptVersion') IS NOT NEW.prompt_version
    OR json_extract(NEW.payload, '$.schemaVersion') IS NOT NEW.schema_version
    OR json_type(NEW.payload, '$.userQuery') IS NOT 'text'
    OR json_type(NEW.payload, '$.totalRounds') IS NOT 'integer'
    OR json_type(NEW.payload, '$.language') IS NOT 'text'
    OR json_type(NEW.payload, '$.deepSearchAdmission.model') IS NOT 'text'
    OR COALESCE(json_extract(NEW.payload, '$.deepSearchAdmission.paymentMode'), '')
       NOT IN ('charge', 'reserved')
    OR NOT EXISTS (
      SELECT 1 FROM patient_context_snapshots s
      WHERE s.id = json_extract(NEW.payload, '$.snapshotId')
        AND s.patient_id = NEW.patient_id AND s.snapshot_level = 'patient'
        AND s.input_hash = json_extract(NEW.payload, '$.analysisLineage.contextHash')
    );
 -- If the reconciler compensates an orphan before admission, its payment
 -- cannot admit work. Conversely a committed job blocks orphan compensation.
 SELECT RAISE(ABORT, 'deep_search_admission_funding_unavailable')
 WHERE json_extract(NEW.payload, '$.deepSearchAdmission.paymentMode') = 'charge'
   AND NOT EXISTS (
     SELECT 1 FROM job_payment_records p
     WHERE p.job_id = NEW.id AND p.user_id = NEW.requested_by
       AND p.service_type = 'deep_search' AND p.id =
           json_extract(NEW.payload, '$.deepSearchAdmission.paymentRecordId')
       AND (
         (p.payment_status = 'free_admin' AND p.credits_charged = 0
           AND p.reservation_transaction_id IS NULL)
         OR (
           p.payment_status IN ('reserved', 'free_trial') AND p.credits_charged > 0
           AND EXISTS (
             SELECT 1 FROM credit_transactions t
             WHERE t.id = p.reservation_transaction_id AND t.user_id = p.user_id
               AND t.service_type = p.service_type AND t.job_id = p.job_id
               AND t.amount = -p.credits_charged AND t.type =
                 CASE p.payment_status WHEN 'reserved' THEN 'reservation' ELSE 'free_trial' END
           )
         )
       )
   );
 SELECT RAISE(ABORT, 'deep_search_upgrade_authorization_unavailable')
 WHERE json_extract(NEW.payload, '$.deepSearchAdmission.paymentMode') = 'reserved'
   AND NOT EXISTS (
     SELECT 1 FROM analysis_report_upgrade_grants g
     JOIN job_payment_records p ON p.id = g.payment_record_id
     WHERE g.engine = 'deep_search' AND g.patient_id = NEW.patient_id
       AND ('upgrade:' || g.legacy_artifact_id)
           = json_extract(NEW.payload, '$.deepSearchAdmission.dependencyKey')
       AND g.status = 'active' AND substr(g.job_id, 1, 11) = 'scheduling:'
       AND g.target_prompt_version = NEW.prompt_version
       AND g.target_schema_version = NEW.schema_version
       AND p.user_id = g.actor_id AND p.service_type = 'deep_search'
       AND p.payment_status = 'free_upgrade' AND p.credits_charged = 0
   );
 INSERT INTO deep_search_reports (
   id, patient_id, patient_snapshot_id, user_query, prompt_version,
   schema_version, generation_key, status, total_rounds, biomarker_context,
   model, metadata, created_at, updated_at
 ) VALUES (
   NEW.id, NEW.patient_id, json_extract(NEW.payload, '$.snapshotId'),
   json_extract(NEW.payload, '$.userQuery'), NEW.prompt_version,
   NEW.schema_version, NEW.idempotency_key, 'queued',
   json_extract(NEW.payload, '$.totalRounds'),
   json_extract(NEW.payload, '$.biomarkerContext'),
   json_extract(NEW.payload, '$.deepSearchAdmission.model'),
   json_object('requestedBy', NEW.requested_by,
               'language', json_extract(NEW.payload, '$.language'),
               'queuedAt', strftime('%Y-%m-%dT%H:%M:%fZ', NEW.queued_at, 'unixepoch')),
   NEW.created_at, NEW.updated_at
 );
END;
