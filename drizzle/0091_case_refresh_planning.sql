-- Keep initialization unpublished until the complete command has materialized.
ALTER TABLE case_refreshes ADD COLUMN planning_command TEXT;
ALTER TABLE case_refreshes ADD COLUMN planning_revision INTEGER NOT NULL DEFAULT 1;
ALTER TABLE case_refreshes ADD COLUMN initialized_revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE case_refreshes ADD COLUMN language TEXT NOT NULL DEFAULT 'en';
ALTER TABLE case_refresh_items ADD COLUMN initialized_at INTEGER;
ALTER TABLE case_refresh_items ADD COLUMN planning_revision INTEGER NOT NULL DEFAULT 1;

UPDATE case_refreshes
SET language = COALESCE((SELECT preferredLanguage FROM user WHERE id = COALESCE(case_refreshes.actor_id, case_refreshes.patient_id)), 'en');

-- Only the old final planning event proves that initialization reached its end.
-- Never infer an interrupted request's missing families from a partial item set.
UPDATE case_refreshes
SET initialized_revision = planning_revision
WHERE EXISTS (SELECT 1 FROM case_refresh_events e WHERE e.refresh_id = case_refreshes.id AND e.event_type = 'refresh_planned');
UPDATE case_refresh_items
SET initialized_at = created_at
WHERE refresh_id IN (SELECT id FROM case_refreshes WHERE initialized_revision = planning_revision);

UPDATE case_refreshes SET reason_code = 'planning_command_missing'
WHERE initialized_revision != planning_revision
  AND status IN ('planned', 'waiting_for_review', 'queued', 'running');
