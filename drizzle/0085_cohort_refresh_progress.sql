CREATE TABLE cohort_refresh_progress (id TEXT PRIMARY KEY, campaign_id TEXT, after_patient_id TEXT, revision INTEGER NOT NULL DEFAULT 0);
