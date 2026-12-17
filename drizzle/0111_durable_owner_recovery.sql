-- A publication is usable only by its own execution. No inferred links by
-- patient/time. Standalone legacy keys may be versioned cache keys; Case
-- Refresh pins the exact generation in both the canonical and owner rows.
CREATE VIEW recoverable_guideline_results AS
SELECT j.id AS job_id, g.result_id AS result_ref, g.language,
  json_object('status','completed','resultRef',g.result_id) AS completed_intent
FROM llm_jobs j JOIN guideline_jobs g ON g.id=j.id AND g.patient_id=j.patient_id
WHERE j.worker='guideline' AND j.job_type=g.type AND COALESCE(j.legacy_job_id,j.id)=g.id
  AND g.status='completed' AND g.completed_at IS NOT NULL
  AND g.prompt_version=j.prompt_version AND g.schema_version=j.schema_version
  AND json_valid(j.payload) AND json_valid(g.result)
  AND g.context_hash=json_extract(j.payload,'$.contextHash')
  AND g.type=json_extract(j.payload,'$.type')
  AND (j.result_ref IS NULL OR j.result_ref=g.result_id)
  AND ((j.refresh_item_id IS NULL AND COALESCE(g.generation_key,'') NOT GLOB 'case-refresh-item:*'
    AND (j.idempotency_key IS NULL OR g.generation_key = j.idempotency_key))
    OR (g.generation_key=j.idempotency_key AND EXISTS (
      SELECT 1 FROM case_refresh_items i JOIN case_refreshes r ON i.refresh_id=r.id
      WHERE i.id=j.refresh_item_id AND r.patient_id=j.patient_id AND r.release_set_id=j.release_set_id
        AND (i.canonical_job_id IS NULL OR i.canonical_job_id=j.id)
        AND i.work_type='guideline_' || j.job_type
        AND j.idempotency_key='case-refresh-item:' || i.id || CASE WHEN i.retry_generation>1
          THEN ':generation:' || i.retry_generation ELSE '' END
    )))
  AND ((g.type='analysis' AND g.result_id='guideline:' || j.id
    AND json_extract(g.result,'$.id')=g.result_id
    AND COALESCE(json_extract(g.result,'$.status'),'completed')='completed'
    AND COALESCE(json_extract(g.result,'$.patientId'),g.patient_id)=g.patient_id
    AND COALESCE(json_extract(g.result,'$.contextHash'),g.context_hash)=g.context_hash
    AND g.guideline_id=json_extract(j.payload,'$.guidelineId')
    AND EXISTS (SELECT 1 FROM guideline_analysis_runs a WHERE a.id=g.result_id AND a.generation_key=a.id
      AND a.status='completed' AND a.patient_id=g.patient_id AND a.context_hash=g.context_hash
      AND a.prompt_version=g.prompt_version AND a.schema_version=g.schema_version AND a.language=g.language
      AND json_valid(a.analysis) AND json_type(a.analysis)='object'
      AND (j.refresh_item_id IS NULL OR a.snapshot_id=(SELECT r.snapshot_id FROM case_refresh_items i
        JOIN case_refreshes r ON r.id=i.refresh_id WHERE i.id=j.refresh_item_id))))
    OR (g.type='recommendation' AND g.result_id IS NULL
      AND json_type(g.result,'$.recommendations')='array'));
--> statement-breakpoint
-- No historical rewrite. One explicit operator repair preserves the old
-- immutable claim. Only exhausted, unfinalized jobs with matching results
-- can be redirected, never a refunded reservation or a different owner.
DROP TRIGGER validate_deep_search_terminal_repair;
--> statement-breakpoint
DROP TRIGGER apply_deep_search_terminal_repair;
--> statement-breakpoint
DROP TRIGGER llm_terminal_intent_fence;
--> statement-breakpoint
CREATE TRIGGER validate_deep_search_terminal_repair BEFORE INSERT ON llm_terminal_repairs
WHEN length(trim(NEW.reason)) = 0 OR (NOT EXISTS (
 SELECT 1 FROM llm_jobs j JOIN deep_search_reports r ON r.id=COALESCE(j.legacy_job_id,j.id)
 WHERE j.id=NEW.job_id AND j.worker='deep-search' AND j.status='processing'
 AND j.terminal_outcome=NEW.previous_outcome AND j.attempt=NEW.previous_attempt
 AND j.trace_id IS NEW.previous_trace_id
 AND json_valid(j.terminal_outcome) AND json_extract(j.terminal_outcome,'$.status')='completed'
 AND r.status IN ('queued','processing') AND r.full_report IS NULL
) AND NOT EXISTS (
 SELECT 1 FROM llm_jobs j JOIN recoverable_guideline_results g ON g.job_id=j.id
 WHERE j.id=NEW.job_id AND j.status IN ('processing','queued') AND j.attempt=NEW.previous_attempt
 AND j.terminal_outcome=NEW.previous_outcome AND j.trace_id IS NEW.previous_trace_id
 AND (j.lease_expires_at IS NULL OR j.lease_expires_at<=unixepoch())
 AND json_valid(j.terminal_outcome) AND json_extract(j.terminal_outcome,'$.status')='failed'
 AND ((j.attempt>=j.max_attempts AND json_extract(j.terminal_outcome,'$.code')='attempt_budget_exhausted')
   OR (j.sweep_attempts>=3 AND json_extract(j.terminal_outcome,'$.code')='LLM job marked as failed by stuck-job sweeper (exceeded sweep retry cap)'))
 AND NOT EXISTS (SELECT 1 FROM job_payment_records p WHERE (p.job_id=j.id OR p.id=(SELECT i.payment_record_id FROM case_refresh_items i WHERE i.id=j.refresh_item_id))
   AND p.service_type='guideline_' || j.job_type AND p.payment_status IN ('refunding','refunded'))
)) BEGIN SELECT RAISE(ABORT,'invalid_deep_search_terminal_repair'); END;
--> statement-breakpoint
CREATE TRIGGER llm_terminal_intent_fence BEFORE UPDATE ON llm_jobs
WHEN OLD.terminal_outcome IS NOT NULL AND (
 NEW.terminal_outcome IS NOT OLD.terminal_outcome OR NEW.attempt <> OLD.attempt OR
 NEW.dispatch_generation <> OLD.dispatch_generation OR NEW.phase <> OLD.phase OR NEW.job_type <> OLD.job_type OR
 (NEW.trace_id IS NOT OLD.trace_id AND NOT (NEW.trace_id IS NULL AND NEW.status=json_extract(OLD.terminal_outcome,'$.status'))) OR
 (NEW.status <> OLD.status AND NEW.status <> json_extract(OLD.terminal_outcome,'$.status'))
) AND NOT (
 NEW.status=OLD.status AND NEW.attempt=OLD.attempt AND NEW.trace_id IS OLD.trace_id
 AND NEW.dispatch_generation=OLD.dispatch_generation AND NEW.phase=OLD.phase AND NEW.job_type=OLD.job_type
 AND EXISTS (SELECT 1 FROM llm_terminal_repairs repair WHERE repair.job_id=OLD.id
  AND repair.previous_outcome=OLD.terminal_outcome AND repair.previous_attempt=OLD.attempt
  AND repair.previous_trace_id IS OLD.trace_id)
 AND ((OLD.worker='deep-search' AND NEW.terminal_outcome IS '{"status":"failed","code":"invalid_completed_intent_repaired"}')
   OR (OLD.worker='guideline' AND EXISTS (SELECT 1 FROM recoverable_guideline_results g
     WHERE g.job_id=OLD.id AND NEW.terminal_outcome=g.completed_intent)))
) BEGIN SELECT RAISE(IGNORE); END;
--> statement-breakpoint
CREATE TRIGGER apply_deep_search_terminal_repair AFTER INSERT ON llm_terminal_repairs
BEGIN
 UPDATE llm_jobs SET terminal_outcome='{"status":"failed","code":"invalid_completed_intent_repaired"}',
   last_error='invalid_completed_intent_repaired',available_at=unixepoch(),updated_at=unixepoch()
 WHERE id=NEW.job_id AND terminal_outcome=NEW.previous_outcome AND attempt=NEW.previous_attempt
   AND trace_id IS NEW.previous_trace_id AND status='processing' AND worker='deep-search';
 UPDATE llm_jobs SET terminal_outcome=(SELECT g.completed_intent FROM recoverable_guideline_results g WHERE g.job_id=NEW.job_id),
   last_error='guideline_exhaustion_repaired',available_at=unixepoch(),updated_at=unixepoch()
 WHERE id=NEW.job_id AND terminal_outcome=NEW.previous_outcome AND attempt=NEW.previous_attempt
   AND trace_id IS NEW.previous_trace_id AND status IN ('queued','processing') AND worker='guideline';
END;
--> statement-breakpoint
-- The dispatch decision and actionable review are one transaction. The
-- explicit reconciliation lane also covers interrupted pre-migration rows.
CREATE TRIGGER case_mtb_review_intent AFTER UPDATE OF status ON case_refresh_items
WHEN OLD.status='admitted' AND NEW.status='review_required'
  AND NEW.work_type='molecular_tumor_board' AND NEW.canonical_job_id IS NULL
  AND NEW.terminal_reason='molecular_tumor_board_sources_unreadable'
BEGIN
 INSERT INTO clinical_review_tasks (id,patient_id,refresh_id,refresh_item_id,kind,status,reason_code,
    input_fingerprint,policy_version,evidence_references,created_at,updated_at)
 SELECT lower(hex(randomblob(16))),r.patient_id,r.id,NEW.id,'missing_condition_evidence','open',NEW.terminal_reason,
   'mtb:' || NEW.id || ':generation:' || NEW.retry_generation,r.policy_version,'[]',NEW.updated_at,NEW.updated_at
 FROM case_refreshes r WHERE r.id=NEW.refresh_id ON CONFLICT DO NOTHING;
 SELECT RAISE(ABORT,'case_mtb_review_missing') WHERE NOT EXISTS (
   SELECT 1 FROM clinical_review_tasks t WHERE t.refresh_item_id=NEW.id AND t.refresh_id=NEW.refresh_id
     AND t.input_fingerprint='mtb:' || NEW.id || ':generation:' || NEW.retry_generation
     AND t.status IN ('open','claimed') AND t.reason_code=NEW.terminal_reason
 );
 UPDATE analysis_admission_reservations SET state='released',released_at=NEW.updated_at,updated_at=NEW.updated_at
 WHERE refresh_item_id=NEW.id AND state='active';
END;
--> statement-breakpoint
-- The first analysis has no artifact, but its selected intent still needs a
-- successor on a broad cutover. Keep failed/review/excluded history intact.
CREATE TRIGGER release_replan_initial_work AFTER INSERT ON release_set_events
WHEN NEW.activation_scope='refresh_existing'
BEGIN
 UPDATE patient_analysis_state SET currentness='stale', reason_code='release_contract_changed',
   refresh_id=NULL, refresh_item_id=NULL, revision=revision+1, updated_at=NEW.occurred_at
 WHERE artifact_id IS NULL AND refresh_item_id IS NOT NULL AND (
   currentness='refreshing' OR (currentness='stale' AND reason_code IN ('patient_snapshot_changed','validated','validated_historical'))
 ) AND EXISTS (SELECT 1 FROM case_refreshes r WHERE r.id=patient_analysis_state.refresh_id
   AND r.activation_revision<NEW.revision);
END;
--> statement-breakpoint
-- A registered generation owns its weight through all queue waits, phases
-- and lease recoveries. Only pre-registration claims may age out by time.
CREATE VIEW case_live_admissions AS
SELECT i.id AS item_id,j.id AS job_id,j.worker FROM case_refresh_items i
JOIN llm_jobs j ON j.refresh_item_id=i.id AND j.status IN ('queued','processing')
WHERE (i.canonical_job_id=j.id OR (i.canonical_job_id IS NULL AND
 j.idempotency_key='case-refresh-item:' || i.id || CASE WHEN i.retry_generation>1
 THEN ':generation:' || i.retry_generation ELSE '' END));
--> statement-breakpoint
CREATE TRIGGER case_admission_registration BEFORE INSERT ON llm_jobs
WHEN NEW.status='queued' AND NEW.refresh_item_id IS NOT NULL
  AND NEW.idempotency_key GLOB 'case-refresh-item:*'
  AND EXISTS (SELECT 1 FROM analysis_admission_reservations a WHERE a.refresh_item_id=NEW.refresh_item_id)
  AND NOT EXISTS (SELECT 1 FROM analysis_admission_reservations a WHERE a.refresh_item_id=NEW.refresh_item_id
    AND a.worker=NEW.worker AND a.release_set_id=NEW.release_set_id
    AND a.state='active' AND a.lease_expires_at>unixepoch())
BEGIN
 SELECT RAISE(ABORT,'case_refresh_capacity_expired');
END;
