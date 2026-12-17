ALTER TABLE `release_sets` ADD `retains_existing_results` integer DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE `release_set_events` ADD `activation_scope` text;
--> statement-breakpoint
-- Events written by earlier releases have no scope and are audit records only.
-- New events are the atomic compare-and-swap command for the pointer and its effects.
CREATE TRIGGER guard_scoped_release_activation
BEFORE INSERT ON release_set_events
WHEN NEW.activation_scope IS NOT NULL
BEGIN
  SELECT RAISE(IGNORE) WHERE
    NEW.revision != 1 + COALESCE((SELECT revision FROM release_activations WHERE id = 'global'), 0)
    OR NEW.previous_release_set_id IS NOT COALESCE(
      (SELECT active_release_set_id FROM release_activations WHERE id = 'global'),
      (SELECT id FROM release_sets WHERE status = 'active')
    );
  SELECT RAISE(ABORT, 'invalid_activation_scope')
    WHERE NEW.activation_scope NOT IN ('future_runs_only', 'refresh_existing');
END;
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
    WHERE NEW.activation_scope = 'refresh_existing' AND artifact_id IS NOT NULL;
END;
