ALTER TABLE `documents` ADD `last_resolution_command_id` text;
--> statement-breakpoint
UPDATE documents SET last_resolution_command_id = (
  SELECT c.id FROM document_insights i JOIN patient_resolution_commands c
    ON i.job_id = 'manual:' || c.id AND c.patient_id = documents.patient_id
  WHERE i.document_id = documents.id AND c.issue_id = 'document:' || documents.id
    AND documents.status_version = c.source_revision + 1
    AND EXISTS (SELECT 1 FROM patient_resolution_phases p WHERE p.command_id = c.id AND p.phase = 'complete')
    AND i.rowid = (SELECT rowid FROM document_insights latest WHERE latest.document_id = documents.id ORDER BY latest.updated_at DESC, latest.rowid DESC LIMIT 1)
  LIMIT 1
) WHERE status = 'ready';
--> statement-breakpoint
ALTER TABLE `biomarker_results` ADD `reviewer_authority` text;
