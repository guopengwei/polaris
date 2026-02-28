ALTER TABLE guideline_jobs ADD COLUMN pdf_key TEXT;
ALTER TABLE guideline_analysis_runs ADD COLUMN pdf_key TEXT;
ALTER TABLE second_opinion_reports ADD COLUMN pdf_key TEXT;
ALTER TABLE deep_search_reports ADD COLUMN pdf_key TEXT;
ALTER TABLE molecular_tumor_board_reports ADD COLUMN pdf_key TEXT;

CREATE TABLE trial_search_pdfs (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  context_hash TEXT NOT NULL,
  pdf_key TEXT NOT NULL,
  match_count INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(patient_id, context_hash)
);

CREATE INDEX trial_search_pdfs_patient_idx ON trial_search_pdfs(patient_id);
