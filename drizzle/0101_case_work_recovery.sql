ALTER TABLE `ai_tasks` ADD `mtb_input_claim` text;--> statement-breakpoint
ALTER TABLE `ai_tasks` ADD `mtb_start_state` text;--> statement-breakpoint
CREATE UNIQUE INDEX `ai_tasks_active_mtb_input_unique` ON `ai_tasks` (`patient_id`,`mtb_input_claim`) WHERE "ai_tasks"."mtb_input_claim" IS NOT NULL AND "ai_tasks"."status" IN ('queued', 'processing');--> statement-breakpoint
CREATE INDEX `ai_tasks_mtb_start_idx` ON `ai_tasks` (`mtb_start_state`,`updated_at`) WHERE "ai_tasks"."mtb_start_state" IN ('preparing', 'aborted');--> statement-breakpoint
ALTER TABLE `case_refresh_items` ADD `dispatch_failures` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `case_refresh_items` ADD `next_reconcile_at` integer;--> statement-breakpoint
CREATE INDEX `case_refresh_items_reconcile_idx` ON `case_refresh_items` (`next_reconcile_at`,`id`) WHERE "case_refresh_items"."canonical_job_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE `case_refreshes` ADD `next_reconcile_at` integer;--> statement-breakpoint
CREATE INDEX `case_refreshes_reconcile_idx` ON `case_refreshes` (`status`,`next_reconcile_at`,`id`);
--> statement-breakpoint
-- Serialize new execution registration with cancellation and dispatch exhaustion.
-- Existing canonical jobs, including historical generations, remain immutable.
CREATE TRIGGER case_refresh_registration_guard
BEFORE INSERT ON llm_jobs
WHEN NEW.status = 'queued' AND NEW.refresh_item_id IS NOT NULL
  AND NEW.idempotency_key GLOB 'case-refresh-item:*'
  AND NOT EXISTS (
    SELECT 1 FROM case_refresh_items i JOIN case_refreshes r ON r.id = i.refresh_id
    WHERE i.id = NEW.refresh_item_id AND i.status = 'admitted'
      AND i.canonical_job_id IS NULL AND r.patient_id = NEW.patient_id
      AND r.status NOT IN ('canceled', 'excluded')
      AND NEW.idempotency_key = CASE WHEN i.retry_generation > 1
        THEN 'case-refresh-item:' || i.id || ':generation:' || i.retry_generation
        ELSE 'case-refresh-item:' || i.id END
  )
BEGIN
  SELECT RAISE(ABORT, 'case_refresh_stale_generation');
END;
--> statement-breakpoint
-- Retire the execution and capacity in the parent CAS itself. The payment
-- reconciler can now finish even if the caller disappears after that write.
CREATE TRIGGER case_refresh_operator_stop
AFTER UPDATE OF status ON case_refreshes
WHEN NEW.status IN ('canceled','excluded')
  AND NEW.reason_code IN ('operator_cancel','operator_exclude')
BEGIN
  UPDATE llm_jobs SET status = 'canceled', failure_category = 'orchestration',
    failure_code = NEW.reason_code, failure_phase = 'operator_action',
    failure_retryable = 0, completed_at = NEW.updated_at,
    lease_expires_at = NULL, updated_at = NEW.updated_at
    WHERE status IN ('queued','processing') AND terminal_outcome IS NULL
      AND refresh_item_id IN (SELECT id FROM case_refresh_items WHERE refresh_id = NEW.id);
  UPDATE case_refresh_items SET status = NEW.status, terminal_reason = NEW.reason_code,
    completed_at = NEW.updated_at, revision = revision + 1, updated_at = NEW.updated_at
    WHERE refresh_id = NEW.id AND status IN
      ('planned','blocked','admitted','queued','running','retrying','review_required');
  UPDATE analysis_admission_reservations SET state = 'released',
    released_at = NEW.updated_at, updated_at = NEW.updated_at
    WHERE state = 'active' AND refresh_item_id IN
      (SELECT id FROM case_refresh_items WHERE refresh_id = NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER case_refresh_reject_late_planning
BEFORE INSERT ON case_refresh_items
WHEN NEW.status IN ('planned','blocked','review_required') AND EXISTS (
  SELECT 1 FROM case_refreshes WHERE id = NEW.refresh_id
    AND status IN ('canceled','excluded') AND reason_code IN ('operator_cancel','operator_exclude')
)
BEGIN
  SELECT RAISE(ABORT, 'case_refresh_operator_stopped');
END;
--> statement-breakpoint
-- A late canonical receipt must not turn an expired direct-start claim back
-- into paid work. Registration and the ownership handoff are one statement.
CREATE TRIGGER mtb_register_start
BEFORE INSERT ON llm_jobs
WHEN NEW.worker = 'molecular-tumor-board' AND EXISTS (
  SELECT 1 FROM ai_tasks WHERE id = NEW.id AND mtb_input_claim IS NOT NULL
)
BEGIN
  SELECT RAISE(ABORT, 'mtb_start_expired') WHERE EXISTS (
    SELECT 1 FROM ai_tasks WHERE id = NEW.id AND mtb_start_state = 'aborted'
  );
  UPDATE ai_tasks SET mtb_start_state = 'canonical'
    WHERE id = NEW.id AND mtb_start_state IN ('legacy','preparing');
END;
--> statement-breakpoint
CREATE TRIGGER mtb_abort_start
AFTER UPDATE OF mtb_start_state ON ai_tasks
WHEN NEW.mtb_start_state = 'aborted' AND OLD.mtb_start_state = 'preparing'
BEGIN
  UPDATE molecular_tumor_board_reports SET status = 'failed',
    last_error = 'mtb_start_interrupted', completed_at = NEW.updated_at, updated_at = NEW.updated_at
    WHERE id = NEW.id AND patient_id = NEW.patient_id AND status = 'queued';
END;
--> statement-breakpoint
CREATE TRIGGER mtb_reject_expired_report
BEFORE INSERT ON molecular_tumor_board_reports
WHEN NEW.status = 'queued' AND EXISTS (
  SELECT 1 FROM ai_tasks WHERE id = NEW.id AND mtb_start_state = 'aborted'
)
BEGIN
  SELECT RAISE(ABORT, 'mtb_start_expired');
END;
