ALTER TABLE guideline_analysis_runs
ADD COLUMN audience TEXT NOT NULL DEFAULT 'patient';

ALTER TABLE guideline_jobs
ADD COLUMN audience TEXT NOT NULL DEFAULT 'patient';

DROP INDEX IF EXISTS guideline_analysis_unique;

CREATE UNIQUE INDEX guideline_analysis_unique
ON guideline_analysis_runs (
  patient_id,
  guideline_id,
  context_hash,
  language,
  audience
);

CREATE INDEX IF NOT EXISTS guideline_analysis_audience_idx
ON guideline_analysis_runs (audience);

CREATE INDEX IF NOT EXISTS guideline_jobs_audience_idx
ON guideline_jobs (audience);
