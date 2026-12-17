-- Preserve user/operator exclusions and their historical links during broad activation.
DROP TRIGGER apply_scoped_release_activation;
--> statement-breakpoint
CREATE TRIGGER apply_scoped_release_activation
AFTER INSERT ON release_set_events
WHEN NEW.activation_scope IS NOT NULL
BEGIN
  INSERT INTO release_activations (id, active_release_set_id, previous_release_set_id, revision, activated_by, activated_at, updated_at)
  VALUES ('global', NEW.release_set_id, NEW.previous_release_set_id, NEW.revision, NEW.actor_id, NEW.occurred_at, NEW.occurred_at)
  ON CONFLICT(id) DO UPDATE SET active_release_set_id = excluded.active_release_set_id,
    previous_release_set_id = excluded.previous_release_set_id, revision = excluded.revision,
    activated_by = excluded.activated_by, activated_at = excluded.activated_at, updated_at = excluded.updated_at;

  UPDATE release_sets SET retains_existing_results = 0, updated_at = NEW.occurred_at
    WHERE NEW.activation_scope = 'refresh_existing' AND retains_existing_results = 1;
  UPDATE release_sets SET status = 'retired', updated_at = NEW.occurred_at,
    retains_existing_results = (NEW.activation_scope = 'future_runs_only' AND runtime_mode = 'case_refresh')
    WHERE id = NEW.previous_release_set_id AND id != NEW.release_set_id;
  UPDATE release_sets SET status = 'active', retains_existing_results = 0,
    activated_by = NEW.actor_id, activated_at = NEW.occurred_at, updated_at = NEW.occurred_at
    WHERE id = NEW.release_set_id;

  UPDATE patient_analysis_state SET currentness = 'stale', reason_code = 'release_contract_changed',
    refresh_id = NULL, refresh_item_id = NULL, revision = revision + 1, updated_at = NEW.occurred_at
    WHERE NEW.activation_scope = 'refresh_existing' AND artifact_id IS NOT NULL
      AND currentness <> 'excluded';
END;
--> statement-breakpoint
-- A present head (including an intentionally cleared one) owns the selection.
-- The fallback applies only to patients not yet migrated to snapshot heads.
CREATE VIEW patient_snapshot_selection AS
SELECT u.id AS patient_id, COALESCE(h.dirty, 0) AS dirty,
  CASE WHEN h.patient_id IS NOT NULL THEN h.snapshot_id ELSE
    (SELECT s.id FROM patient_context_snapshots s WHERE s.patient_id = u.id
      ORDER BY s.generated_at DESC, s.created_at DESC, s.rowid DESC LIMIT 1)
  END AS snapshot_id
FROM user u LEFT JOIN patient_snapshot_heads h ON h.patient_id = u.id;
--> statement-breakpoint
-- The command-scoped event is the durable dispatch intent. Claim the same
-- unexecuted reservation exactly once; the old review remains open until
-- queue handoff. A later source failure gets a distinct review fingerprint.
CREATE TRIGGER case_mtb_regeneration_claim
AFTER INSERT ON case_refresh_events WHEN NEW.event_type = 'mtb_regeneration_requested'
BEGIN
  UPDATE case_refresh_items SET status = 'retrying', terminal_reason = NULL,
    retry_generation = retry_generation + 1, revision = revision + 1,
    dispatch_failures = 0, next_reconcile_at = NULL,
    failure_category = NULL, failure_code = NULL, failure_phase = NULL,
    failure_retryable = NULL, diagnostic_fingerprint = NULL,
    completed_at = NULL, started_at = NULL, updated_at = NEW.accepted_at
  WHERE id = NEW.refresh_item_id AND refresh_id = NEW.refresh_id
    AND revision = NEW.revision AND work_type = 'molecular_tumor_board'
    AND status = 'review_required' AND canonical_job_id IS NULL
    AND terminal_reason = 'molecular_tumor_board_sources_unreadable'
    AND EXISTS (
      SELECT 1 FROM case_refreshes r
      JOIN patient_snapshot_selection s ON s.patient_id = r.patient_id AND s.dirty = 0
        AND s.snapshot_id = r.snapshot_id
      JOIN clinical_review_tasks t ON t.refresh_id = r.id AND t.refresh_item_id = NEW.refresh_item_id
        AND t.patient_id = r.patient_id AND t.status IN ('open','claimed')
      JOIN patient_resolution_commands c ON c.issue_id = 'review:' || t.id
        AND c.patient_id = r.patient_id AND c.source_revision = t.revision
      WHERE r.id = NEW.refresh_id AND r.status IN ('planned','queued','running','waiting_for_review')
        AND COALESCE(r.reason_code,'') <> 'operator_paused'
        AND r.planning_revision = r.initialized_revision
        AND NEW.event_id = 'regenerate:' || c.id AND c.command_kind = 'resolve'
        AND json_extract(c.decision, '$.type') = 'regenerate'
        AND NOT EXISTS (SELECT 1 FROM patient_analysis_state a WHERE a.patient_id = r.patient_id
          AND a.report_family = 'molecular_tumor_board'
          AND (a.currentness = 'excluded' OR a.refresh_item_id IS NOT NEW.refresh_item_id))
    );
  SELECT RAISE(ABORT, 'case_mtb_regeneration_conflict') WHERE changes() <> 1;
  UPDATE case_refreshes SET status = 'planned', completed_at = NULL,
    revision = revision + 1, next_reconcile_at = NULL, updated_at = NEW.accepted_at
    WHERE id = NEW.refresh_id AND status = 'waiting_for_review';
  UPDATE patient_analysis_state SET currentness = 'refreshing', reason_code = 'patient_resolution',
    revision = revision + 1, updated_at = NEW.accepted_at
    WHERE refresh_item_id = NEW.refresh_item_id AND report_family = 'molecular_tumor_board';
END;
--> statement-breakpoint
-- Both standalone owner writes precede canonical job registration. Fence
-- inserts separately, including the interval between task and report inserts.
CREATE VIEW case_mtb_executions AS
SELECT r.patient_id, i.id AS item_id, i.status, i.canonical_job_id, i.updated_at,
  'case-refresh-item:' || i.id || CASE WHEN i.retry_generation > 1
    THEN ':generation:' || i.retry_generation ELSE '' END AS generation_key
FROM case_refresh_items i JOIN case_refreshes r ON r.id = i.refresh_id
WHERE i.work_type = 'molecular_tumor_board';
--> statement-breakpoint
CREATE TRIGGER case_mtb_task_guard BEFORE INSERT ON ai_tasks
WHEN NEW.task_type = 'molecular_tumor_board' AND NEW.status IN ('queued','processing')
  AND NEW.idempotency_key GLOB 'case-refresh-item:*'
BEGIN
  SELECT RAISE(ABORT, 'case_refresh_stale_generation') WHERE NOT EXISTS (
    SELECT 1 FROM case_mtb_executions e WHERE e.generation_key = NEW.idempotency_key
      AND e.patient_id = NEW.patient_id AND e.status = 'admitted' AND e.canonical_job_id IS NULL
  );
END;
--> statement-breakpoint
CREATE TRIGGER case_mtb_report_guard BEFORE INSERT ON molecular_tumor_board_reports
WHEN NEW.status IN ('queued','processing') AND NEW.generation_key GLOB 'case-refresh-item:*'
BEGIN
  SELECT RAISE(ABORT, 'case_refresh_stale_generation') WHERE NOT EXISTS (
    SELECT 1 FROM ai_tasks t WHERE t.id = NEW.id AND t.patient_id = NEW.patient_id
      AND t.idempotency_key = NEW.generation_key AND t.task_type = 'molecular_tumor_board'
      AND t.status IN ('queued','processing')
  );
END;
--> statement-breakpoint
-- This also fires for the operator stop inside migration 0101. A partial
-- registration may have a task but no report, or no canonical id yet.
CREATE TRIGGER case_mtb_owner_retire AFTER UPDATE OF status ON case_refresh_items
WHEN NEW.work_type = 'molecular_tumor_board'
  AND NEW.status IN ('canceled','excluded','failed','not_applicable','review_required')
BEGIN
  UPDATE ai_tasks SET status = 'failed', last_error = 'case_refresh_stopped',
    completed_at = NEW.updated_at, updated_at = NEW.updated_at
    WHERE task_type = 'molecular_tumor_board' AND status IN ('queued','processing')
      AND idempotency_key = (SELECT generation_key FROM case_mtb_executions WHERE item_id = NEW.id)
      AND patient_id = (SELECT patient_id FROM case_refreshes WHERE id = NEW.refresh_id)
      AND (NEW.canonical_job_id IS NULL OR id = NEW.canonical_job_id);
  UPDATE molecular_tumor_board_reports SET status = 'failed', last_error = 'case_refresh_stopped',
    completed_at = NEW.updated_at, updated_at = NEW.updated_at
    WHERE status IN ('queued','processing')
      AND generation_key = (SELECT generation_key FROM case_mtb_executions WHERE item_id = NEW.id)
      AND patient_id = (SELECT patient_id FROM case_refreshes WHERE id = NEW.refresh_id)
      AND (NEW.canonical_job_id IS NULL OR id = NEW.canonical_job_id);
END;
--> statement-breakpoint
-- Repair existing stranded owners too, without advancing the item revision.
UPDATE case_refresh_items SET status = status
WHERE id IN (
  SELECT e.item_id FROM case_mtb_executions e
  JOIN ai_tasks t ON t.idempotency_key = e.generation_key AND t.patient_id = e.patient_id
  LEFT JOIN molecular_tumor_board_reports m ON m.id = t.id AND m.generation_key = e.generation_key
  WHERE e.status IN ('canceled','excluded','failed','not_applicable','review_required')
    AND (t.status IN ('queued','processing') OR m.status IN ('queued','processing'))
);
