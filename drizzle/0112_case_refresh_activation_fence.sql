-- New user and operator requests must be pinned to the live pointer at insert.
-- Previously admitted work still follows the chosen activation scope.
CREATE TRIGGER case_refresh_guard_new_user_admission
BEFORE INSERT ON case_refreshes
WHEN NEW.trigger IN ('user_request', 'operator', 'clinical_rework') AND EXISTS (
  SELECT 1 FROM release_activations a WHERE a.id = 'global'
    AND (NEW.activation_revision <> a.revision OR NEW.release_set_id <> a.active_release_set_id)
)
BEGIN
  SELECT RAISE(ABORT, 'case_refresh_activation_changed');
END;
