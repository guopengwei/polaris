ALTER TABLE second_opinion_reports
ADD COLUMN language TEXT NOT NULL DEFAULT 'en';

DROP INDEX IF EXISTS second_opinion_unique;
CREATE UNIQUE INDEX IF NOT EXISTS second_opinion_unique
  ON second_opinion_reports (
    patient_id,
    guideline_id,
    context_hash,
    question_hash,
    language
  );

ALTER TABLE guideline_jobs
ADD COLUMN language TEXT NOT NULL DEFAULT 'en';
