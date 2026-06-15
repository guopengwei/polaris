ALTER TABLE documents ADD COLUMN document_date_source TEXT;
ALTER TABLE documents ADD COLUMN document_date_confidence TEXT;
ALTER TABLE documents ADD COLUMN document_date_note TEXT;

ALTER TABLE timeline_events ADD COLUMN event_date_source TEXT NOT NULL DEFAULT 'legacy_unknown';
ALTER TABLE timeline_events ADD COLUMN event_date_confidence TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE timeline_events ADD COLUMN event_date_note TEXT;

ALTER TABLE biomarker_results ADD COLUMN observed_at_source TEXT NOT NULL DEFAULT 'legacy_unknown';
ALTER TABLE biomarker_results ADD COLUMN observed_at_confidence TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE biomarker_results ADD COLUMN observed_at_note TEXT;

CREATE INDEX IF NOT EXISTS timeline_events_date_confidence_idx
  ON timeline_events(patient_id, event_date_confidence);
CREATE INDEX IF NOT EXISTS biomarker_results_observed_confidence_idx
  ON biomarker_results(patient_id, observed_at_confidence);
CREATE INDEX IF NOT EXISTS documents_date_confidence_idx
  ON documents(patient_id, document_date_confidence);
