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
