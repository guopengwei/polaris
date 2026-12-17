-- A direct canonical trial search publishes its runnable receipt and owner
-- together. This trigger is restricted to the versioned admission payload;
-- legacy consumers, single-trial reassessments and Case Refresh are unchanged.
CREATE TRIGGER trial_matching_atomic_admission
AFTER INSERT ON llm_jobs
WHEN NEW.worker='trial-matcher'
 AND NEW.job_type='trial-matching'
 AND json_extract(CASE WHEN json_valid(NEW.payload) THEN NEW.payload END,
                  '$.trialMatchingAdmission.contract')='trial-matching-owner/1'
BEGIN
 SELECT RAISE(ABORT,'trial_matching_admission_invalid')
 WHERE NEW.status<>'queued' OR NEW.phase<>'search'
    OR NEW.legacy_table IS NOT 'trial_matching_jobs'
    OR NEW.legacy_job_id IS NOT NEW.id OR NEW.requested_by IS NULL
    OR NEW.refresh_item_id IS NOT NULL OR NEW.dispatch_pending_at IS NULL
    OR json_extract(NEW.payload,'$.patientId') IS NOT NEW.patient_id
    OR json_extract(NEW.payload,'$.requestedBy') IS NOT NEW.requested_by
    OR COALESCE(length(json_extract(NEW.payload,'$.trialMatchingAdmission.generationKey')),0)=0
    OR COALESCE(length(json_extract(NEW.payload,'$.trialMatchingAdmission.traceId')),0)=0
    OR json_type(NEW.payload,'$.assessmentLimit') IS NOT 'integer'
    OR COALESCE(json_extract(NEW.payload,'$.trialMatchingAdmission.paymentMode'),'')
       NOT IN ('charge','reserved')
    OR json_type(NEW.payload,'$.language') IS NOT 'text'
    OR NOT EXISTS (
       SELECT 1 FROM patient_context_snapshots s
       WHERE s.id=json_extract(NEW.payload,'$.snapshotId')
         AND s.patient_id=NEW.patient_id AND s.snapshot_level='patient'
         AND s.input_hash=json_extract(NEW.payload,'$.contextHash')
    );
 -- A charged direct admission must still own a usable reservation. A
 -- compensating writer and admission cannot both win the serialized check.
 SELECT RAISE(ABORT,'trial_matching_admission_funding_unavailable')
 WHERE json_extract(NEW.payload,'$.trialMatchingAdmission.paymentMode')='charge'
   AND NOT EXISTS (
     SELECT 1 FROM job_payment_records p
     WHERE p.job_id=NEW.id AND p.user_id=NEW.requested_by
       AND p.service_type='trial_matcher'
       AND p.payment_status IN ('reserved','free_trial','free_admin')
   );
 INSERT INTO trial_matching_jobs (
   id,patient_id,requested_by,snapshot_id,context_hash,language,
   prompt_version,schema_version,generation_key,assessment_limit,match_count,
   status,queued_at,trace_id,created_at,updated_at
 ) VALUES (
   NEW.id,NEW.patient_id,NEW.requested_by,
   json_extract(NEW.payload,'$.snapshotId'),json_extract(NEW.payload,'$.contextHash'),
   json_extract(NEW.payload,'$.language'),NEW.prompt_version,NEW.schema_version,
   json_extract(NEW.payload,'$.trialMatchingAdmission.generationKey'),
   json_extract(NEW.payload,'$.assessmentLimit'),0,
   'queued',NEW.queued_at,json_extract(NEW.payload,'$.trialMatchingAdmission.traceId'),
   NEW.created_at,NEW.updated_at
 );
END;
--> statement-breakpoint
-- The terminalizer checks for the existing positive publication before
-- recording non-completion. Also fence the converse ordering, so a late
-- current marker cannot publish after an exact canonical failure won.
CREATE TRIGGER guard_current_trial_after_terminal_failure
BEFORE INSERT ON trial_candidate_assessments
WHEN NEW.lifecycle='current' AND EXISTS (
 SELECT 1 FROM llm_jobs j WHERE j.id=NEW.id AND j.worker='trial-matcher'
   AND j.job_type='trial-candidate-assessment' AND j.patient_id=NEW.patient_id
   AND json_extract(CASE WHEN json_valid(j.payload) THEN j.payload END,
     '$.expectedSnapshotId')=NEW.snapshot_id
   AND (j.status IN ('failed','canceled') OR
     json_extract(CASE WHEN json_valid(j.terminal_outcome) THEN j.terminal_outcome END,
       '$.status') IN ('failed','canceled'))
)
BEGIN
 SELECT RAISE(ABORT,'trial_assessment_execution_terminal');
END;
