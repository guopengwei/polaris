-- Harden trial matching consistency and dedupe historical conflicts.

-- Keep the best-ranked row for duplicate patient + NCT pairs.
WITH ranked_matches AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY patient_id, nct_id
      ORDER BY ranking_score DESC, matched_at DESC, created_at DESC, id DESC
    ) AS rn
  FROM clinical_trial_matches
)
DELETE FROM clinical_trial_matches
WHERE id IN (SELECT id FROM ranked_matches WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS clinical_trial_matches_patient_nct_unique
  ON clinical_trial_matches (patient_id, nct_id);

-- Keep only the newest active matching job per patient, fail the rest.
WITH ranked_jobs AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY patient_id
      ORDER BY created_at DESC, id DESC
    ) AS rn
  FROM trial_matching_jobs
  WHERE status IN ('pending', 'queued', 'processing')
)
UPDATE trial_matching_jobs
SET
  status = 'failed',
  last_error = CASE
    WHEN last_error IS NULL OR trim(last_error) = ''
      THEN 'Superseded by newer active trial matching job'
    ELSE last_error
  END,
  completed_at = COALESCE(
    completed_at,
    CAST(strftime('%s', 'now') AS INTEGER)
  ),
  updated_at = CAST(strftime('%s', 'now') AS INTEGER)
WHERE id IN (SELECT id FROM ranked_jobs WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS trial_matching_jobs_active_patient_unique
  ON trial_matching_jobs (patient_id)
  WHERE status IN ('pending', 'queued', 'processing');
