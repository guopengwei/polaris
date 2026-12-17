ALTER TABLE case_refresh_items ADD COLUMN requested_language TEXT;

CREATE TABLE mtb_replacement_cohorts (
  id TEXT PRIMARY KEY NOT NULL,
  target_prompt_version INTEGER NOT NULL DEFAULT 8 CHECK (target_prompt_version = 8),
  release_set_id TEXT NOT NULL REFERENCES release_sets(id),
  status TEXT NOT NULL DEFAULT 'inventory' CHECK (status IN ('inventory', 'ready', 'running', 'paused', 'completed')),
  inventory_complete INTEGER NOT NULL DEFAULT 0,
  cursor TEXT NOT NULL DEFAULT '',
  high_water_mark INTEGER NOT NULL,
  admission_limit INTEGER NOT NULL DEFAULT 0 CHECK (admission_limit >= 0),
  revision INTEGER NOT NULL DEFAULT 1,
  admin_user_id TEXT NOT NULL REFERENCES user(id),
  reason TEXT NOT NULL,
  last_error TEXT,
  lease_token TEXT,
  lease_expires_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX mtb_replacement_cohort_version_unique ON mtb_replacement_cohorts(target_prompt_version);

CREATE TABLE mtb_replacement_entries (
  id TEXT PRIMARY KEY NOT NULL,
  cohort_id TEXT NOT NULL REFERENCES mtb_replacement_cohorts(id),
  patient_id TEXT NOT NULL REFERENCES user(id),
  source_report_id TEXT NOT NULL REFERENCES molecular_tumor_board_reports(id),
  language TEXT,
  status TEXT NOT NULL DEFAULT 'inventoried' CHECK (status IN ('inventoried', 'approved', 'scheduled', 'completed', 'review_required')),
  snapshot_id TEXT REFERENCES patient_context_snapshots(id),
  refresh_id TEXT REFERENCES case_refreshes(id),
  refresh_item_id TEXT REFERENCES case_refresh_items(id),
  replacement_report_id TEXT REFERENCES molecular_tumor_board_reports(id),
  reason_code TEXT,
  approved_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX mtb_replacement_patient_unique ON mtb_replacement_entries(patient_id);
CREATE INDEX mtb_replacement_cohort_status_idx ON mtb_replacement_entries(cohort_id, status, patient_id);

CREATE TABLE mtb_replacement_events (
  id TEXT PRIMARY KEY NOT NULL,
  cohort_id TEXT NOT NULL REFERENCES mtb_replacement_cohorts(id),
  actor_id TEXT REFERENCES user(id),
  action TEXT NOT NULL,
  revision INTEGER NOT NULL,
  reason TEXT NOT NULL,
  occurred_at INTEGER NOT NULL
);
CREATE INDEX mtb_replacement_event_cohort_idx ON mtb_replacement_events(cohort_id, occurred_at);
