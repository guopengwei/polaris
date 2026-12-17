-- A -> B -> A is a fresh activation, even for the identical snapshot.
ALTER TABLE case_refreshes ADD activation_revision integer NOT NULL DEFAULT 0;
--> statement-breakpoint
-- Preserve ownership for linked pre-upgrade work, including future-only
-- transitions. A refresh-existing cutover already unlinked stale artifacts.
UPDATE case_refreshes SET activation_revision =
  (SELECT revision FROM release_activations WHERE id = 'global')
WHERE EXISTS (SELECT 1 FROM release_activations WHERE id = 'global')
  AND id IN (SELECT refresh_id FROM patient_analysis_state WHERE refresh_id IS NOT NULL);
--> statement-breakpoint
-- A fully superseded review retains its original activation. Do not change
-- decisions, selections, items, or billing. The release checks reuse this CTE
-- before migration and verify the stored revision afterwards.
WITH historical_review_pins AS (
  SELECT r.id AS refresh_id, e.revision AS original_revision
  FROM case_refreshes r
  JOIN release_sets s ON s.id = r.release_set_id AND s.status = 'retired'
  JOIN release_activations a ON a.id = 'global' AND a.activated_at > r.created_at
    AND a.active_release_set_id <> r.release_set_id
  JOIN release_set_events e ON e.release_set_id = r.release_set_id
    AND e.event_type = 'activated' AND e.occurred_at < r.created_at
    AND e.revision > 0 AND e.revision < a.revision
  WHERE r.status = 'waiting_for_review' AND r.initialized_revision = r.planning_revision
    AND NOT EXISTS (SELECT 1 FROM patient_analysis_state p WHERE p.refresh_id = r.id)
    AND NOT EXISTS (
      SELECT 1 FROM release_set_events other WHERE other.event_id <> e.event_id AND (
        other.revision = e.revision OR other.occurred_at = r.created_at
        OR (other.occurred_at < r.created_at AND
          (other.occurred_at >= e.occurred_at OR other.revision >= e.revision))
        OR (other.occurred_at > r.created_at AND other.revision <= e.revision)
      )
    )
    AND EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.refresh_id = r.id)
    AND NOT EXISTS (
      SELECT 1 FROM case_refresh_items i WHERE i.refresh_id = r.id AND (
        i.status NOT IN ('blocked', 'completed', 'failed', 'review_required')
        OR NOT EXISTS (
          SELECT 1 FROM patient_analysis_state p
          JOIN case_refreshes newer ON newer.id = p.refresh_id
            AND newer.patient_id = r.patient_id AND newer.created_at > r.created_at
            AND newer.snapshot_id = p.snapshot_id AND newer.release_set_id = p.release_set_id
          JOIN case_refresh_items current_item ON current_item.id = p.refresh_item_id
            AND current_item.refresh_id = newer.id AND current_item.work_type = i.work_type
          WHERE p.patient_id = r.patient_id AND p.report_family = i.work_type
        )
      )
    )
)
-- A missing pin yields NULL and aborts on the NOT NULL constraint even if
-- a new unsafe review appeared after the last preflight read.
UPDATE case_refreshes SET activation_revision = (
  SELECT original_revision FROM historical_review_pins WHERE refresh_id = case_refreshes.id
)
WHERE status = 'waiting_for_review' AND NOT EXISTS (
  SELECT 1 FROM patient_analysis_state p WHERE p.refresh_id = case_refreshes.id
);
--> statement-breakpoint
DROP INDEX case_refreshes_active_patient_release_unique;
--> statement-breakpoint
CREATE UNIQUE INDEX case_refreshes_active_patient_release_unique
  ON case_refreshes(patient_id, snapshot_id, release_set_id, activation_revision)
  WHERE status IN ('planned', 'waiting_for_review', 'queued', 'running');
--> statement-breakpoint
CREATE TABLE release_refresh_repairs (
  patient_id text PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  activation_revision integer NOT NULL,
  attempts integer NOT NULL,
  retry_at integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX release_set_events_scope_revision_idx ON release_set_events(activation_scope, revision);
--> statement-breakpoint
-- Fence delayed insertion between resolving a release and persisting work.
CREATE TRIGGER case_refresh_pin_activation
BEFORE INSERT ON case_refreshes
WHEN NEW.trigger = 'release_change' AND EXISTS (
  SELECT 1 FROM release_activations a WHERE a.id = 'global'
    AND (NEW.activation_revision <> a.revision OR NEW.release_set_id <> a.active_release_set_id)
)
BEGIN
  SELECT RAISE(ABORT, 'case_refresh_activation_changed');
END;
--> statement-breakpoint
-- SQLite runs BEFORE INSERT on the upsert planning path, including conflicts.
-- A delayed old command must not take ownership again after a refresh cutover.
CREATE TRIGGER case_refresh_guard_selection
BEFORE INSERT ON patient_analysis_state
WHEN NEW.refresh_id IS NOT NULL AND EXISTS (
  SELECT 1 FROM case_refreshes r WHERE r.id = NEW.refresh_id
    AND EXISTS (SELECT 1 FROM release_set_events e
      WHERE e.activation_scope = 'refresh_existing' AND e.revision > r.activation_revision)
)
BEGIN
  SELECT RAISE(IGNORE);
END;
--> statement-breakpoint
CREATE TRIGGER case_refresh_guard_publication
BEFORE UPDATE OF refresh_id, currentness ON patient_analysis_state
WHEN NEW.refresh_id IS NOT NULL AND NEW.currentness IN ('refreshing', 'review_required', 'current')
  AND EXISTS (
    SELECT 1 FROM case_refreshes r WHERE r.id = NEW.refresh_id
      AND EXISTS (SELECT 1 FROM release_set_events e
        WHERE e.activation_scope = 'refresh_existing' AND e.revision > r.activation_revision)
  )
BEGIN
  SELECT RAISE(IGNORE);
END;
