-- Register the intent *before* writing a new R2 generation. A committed
-- account deletion wins over any later attempt, even if an ID is reused.
CREATE TABLE report_pdf_derivatives (
  artifact_key text PRIMARY KEY NOT NULL,
  patient_id text NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  write_fence_until integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX report_pdf_derivatives_patient_idx ON report_pdf_derivatives(patient_id);
--> statement-breakpoint
CREATE TRIGGER report_pdf_registration_guard BEFORE INSERT ON report_pdf_derivatives BEGIN
  SELECT RAISE(ABORT, 'report_pdf_owner_unavailable')
  WHERE NEW.patient_id IN ('', '.', '..') OR instr(NEW.patient_id, '/') > 0
     OR instr(NEW.artifact_key, 'reports/' || NEW.patient_id || '/') <> 1
     OR NOT EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
     OR EXISTS (SELECT 1 FROM artifact_deletion_jobs WHERE source_type = 'account' AND source_id = NEW.patient_id);
END;
--> statement-breakpoint
-- The original manifest trigger and this extension may run in either order.
-- Never complete an erasure while an already-started upload may still land.
CREATE TRIGGER account_report_derivative_manifest BEFORE DELETE ON user BEGIN
  INSERT INTO artifact_deletion_jobs(id, source_type, source_id, status, created_at, updated_at, next_attempt_at)
  SELECT 'account:' || OLD.id, 'account', OLD.id, 'pending', unixepoch(), unixepoch(),
    (SELECT max(write_fence_until) FROM report_pdf_derivatives WHERE patient_id = OLD.id)
  WHERE EXISTS (SELECT 1 FROM report_pdf_derivatives WHERE patient_id = OLD.id)
  ON CONFLICT(source_type, source_id) DO UPDATE SET status = 'pending', next_attempt_at = excluded.next_attempt_at,
    completed_at = NULL, updated_at = unixepoch();

  INSERT INTO artifact_deletion_items(id, job_id, artifact_type, artifact_key, status, created_at, updated_at)
  SELECT lower(hex(randomblob(16))), 'account:' || OLD.id, 'account-artifact', artifact_key, 'pending', unixepoch(), unixepoch()
  FROM report_pdf_derivatives WHERE patient_id = OLD.id
  ON CONFLICT(job_id, artifact_key) DO UPDATE SET status = 'pending', completed_at = NULL, last_error = NULL, updated_at = unixepoch();
END;
--> statement-breakpoint
-- Only report translation envelopes expose an existing report ID in their
-- unencrypted metadata. Never infer ownership from text or decrypt a cache.
CREATE VIEW report_translation_sources AS
  SELECT 'support:translate:guideline-analysis:v1' AS namespace, id AS artifact_id FROM guideline_analysis_runs
  UNION ALL SELECT 'support:translate:second-opinion:v1', id FROM second_opinion_reports;
--> statement-breakpoint
-- Remove orphaned/invalid entries; bound the lifetime of surviving legacy rows.
DELETE FROM llm_cache_entries
WHERE namespace IN ('support:translate:guideline-analysis:v1','support:translate:second-opinion:v1')
  AND NOT EXISTS (SELECT 1 FROM report_translation_sources s WHERE s.namespace = llm_cache_entries.namespace
    AND s.artifact_id = CASE WHEN json_valid(payload) THEN json_extract(payload,'$.metadata.artifactId') END);
--> statement-breakpoint
UPDATE llm_cache_entries SET expires_at = unixepoch() + 86400
WHERE namespace IN ('support:translate:guideline-analysis:v1','support:translate:second-opinion:v1')
  AND (expires_at IS NULL OR expires_at > unixepoch() + 86400);
--> statement-breakpoint
CREATE TRIGGER report_translation_insert_guard BEFORE INSERT ON llm_cache_entries
WHEN NEW.namespace IN ('support:translate:guideline-analysis:v1','support:translate:second-opinion:v1') BEGIN
  SELECT RAISE(ABORT, 'report_translation_source_unavailable') WHERE NOT EXISTS (SELECT 1 FROM report_translation_sources s WHERE s.namespace = NEW.namespace
      AND s.artifact_id = json_extract(NEW.payload,'$.metadata.artifactId'));
END;
--> statement-breakpoint
CREATE TRIGGER report_translation_update_guard BEFORE UPDATE OF payload, namespace, expires_at ON llm_cache_entries
WHEN NEW.namespace IN ('support:translate:guideline-analysis:v1','support:translate:second-opinion:v1') BEGIN
  SELECT RAISE(ABORT, 'report_translation_source_unavailable') WHERE NOT EXISTS (SELECT 1 FROM report_translation_sources s WHERE s.namespace = NEW.namespace
      AND s.artifact_id = json_extract(NEW.payload,'$.metadata.artifactId'));
END;
--> statement-breakpoint
CREATE TRIGGER delete_guideline_translations AFTER DELETE ON guideline_analysis_runs BEGIN
  DELETE FROM llm_cache_entries WHERE namespace = 'support:translate:guideline-analysis:v1'
    AND json_extract(payload,'$.metadata.artifactId') = OLD.id;
END;
--> statement-breakpoint
CREATE TRIGGER delete_second_opinion_translations AFTER DELETE ON second_opinion_reports BEGIN
  DELETE FROM llm_cache_entries WHERE namespace = 'support:translate:second-opinion:v1'
    AND json_extract(payload,'$.metadata.artifactId') = OLD.id;
END;

--> statement-breakpoint
CREATE TRIGGER report_translation_insert_ttl AFTER INSERT ON llm_cache_entries
WHEN NEW.namespace IN ('support:translate:guideline-analysis:v1','support:translate:second-opinion:v1')
  AND (NEW.expires_at IS NULL OR NEW.expires_at > unixepoch() + 86400) BEGIN
  -- Rolling compatibility with writers that still send a null TTL.
  UPDATE llm_cache_entries SET expires_at = unixepoch() + 86400 WHERE cache_key = NEW.cache_key;
END;

--> statement-breakpoint
CREATE TRIGGER report_translation_update_ttl AFTER UPDATE OF namespace, expires_at ON llm_cache_entries
WHEN NEW.namespace IN ('support:translate:guideline-analysis:v1','support:translate:second-opinion:v1')
  AND (NEW.expires_at IS NULL OR NEW.expires_at > unixepoch() + 86400) BEGIN
  -- Rolling compatibility with writers that still send a null TTL.
  UPDATE llm_cache_entries SET expires_at = unixepoch() + 86400 WHERE cache_key = NEW.cache_key;
END;
