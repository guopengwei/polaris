CREATE TABLE llm_jobs (
  id TEXT PRIMARY KEY NOT NULL,
  worker TEXT NOT NULL,
  job_type TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  requested_by TEXT,
  status TEXT NOT NULL DEFAULT 'queued',
  phase TEXT NOT NULL DEFAULT 'default',
  priority TEXT NOT NULL DEFAULT 'interactive',
  attempt INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  sweep_attempts INTEGER NOT NULL DEFAULT 0,
  trace_id TEXT,
  idempotency_key TEXT,
  payload TEXT,
  result_ref TEXT,
  last_error TEXT,
  available_at INTEGER NOT NULL,
  queued_at INTEGER NOT NULL,
  claimed_at INTEGER,
  lease_expires_at INTEGER,
  completed_at INTEGER,
  legacy_table TEXT,
  legacy_job_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (patient_id) REFERENCES user(id) ON DELETE CASCADE,
  FOREIGN KEY (requested_by) REFERENCES user(id) ON DELETE SET NULL
);

CREATE INDEX llm_jobs_worker_status_available_idx
  ON llm_jobs (worker, status, available_at);

CREATE INDEX llm_jobs_patient_created_idx
  ON llm_jobs (patient_id, created_at);

CREATE UNIQUE INDEX llm_jobs_idempotency_key_unique
  ON llm_jobs (idempotency_key)
  WHERE idempotency_key IS NOT NULL;
