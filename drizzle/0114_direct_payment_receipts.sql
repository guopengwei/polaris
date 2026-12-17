-- Prevent duplicate unsettled direct charges for the same exact request.
-- Terminal operations remain immutable; unmarked legacy writers are unchanged.
CREATE UNIQUE INDEX direct_payment_open_scope_unique ON job_payment_records (
  user_id, service_type,
  json_extract(CASE WHEN json_valid(metadata) THEN metadata END, '$.directAdmission.scopeHash')
)
WHERE payment_status IN ('reserving','reserved','free_trial','charging','refunding')
  AND json_extract(CASE WHEN json_valid(metadata) THEN metadata END, '$.pendingAdmission')='direct';
--> statement-breakpoint
-- The legacy owner is written before either dispatch path. Thus compensation
-- and late owner admission are mutually exclusive serialized D1 writes.
CREATE TRIGGER guard_direct_paid_guideline_job BEFORE INSERT ON guideline_jobs
WHEN EXISTS (
  SELECT 1 FROM job_payment_records p WHERE p.job_id=NEW.id
    AND json_extract(CASE WHEN json_valid(p.metadata) THEN p.metadata END, '$.pendingAdmission')='direct'
    AND (
      p.payment_status NOT IN ('reserved','free_trial') OR
      NEW.type IS NOT CASE p.service_type
        WHEN 'second_opinion' THEN 'second-opinion'
        WHEN 'guideline_analysis' THEN 'analysis'
        WHEN 'guideline_recommendation' THEN 'recommendation' END OR
      NEW.patient_id IS NOT json_extract(p.metadata, '$.directAdmission.patientId') OR
      NEW.context_hash IS NOT json_extract(p.metadata, '$.directAdmission.contextHash')
    )
)
BEGIN
  SELECT RAISE(ABORT, 'direct_payment_admission_unavailable');
END;
--> statement-breakpoint
-- A provider-confirmed expiry or fulfilled local purchase closes an order.
-- Local clock expiry alone does not establish that no payment was captured.
CREATE TRIGGER protect_unsettled_checkout BEFORE DELETE ON user
WHEN EXISTS (
  SELECT 1 FROM stripe_checkout_sessions s
  WHERE s.user_id=OLD.id AND s.status='pending'
)
BEGIN
  SELECT RAISE(ABORT, 'checkout_settlement_required');
END;
