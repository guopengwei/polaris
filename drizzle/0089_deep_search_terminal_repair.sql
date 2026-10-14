-- Explicit operator commands preserve the invalid intent and its original claim.
CREATE TABLE llm_terminal_repairs (
 job_id TEXT PRIMARY KEY REFERENCES llm_jobs(id) ON DELETE CASCADE,
 previous_outcome TEXT NOT NULL,
 previous_attempt INTEGER NOT NULL,
 previous_trace_id TEXT,
 reason TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TRIGGER validate_deep_search_terminal_repair BEFORE INSERT ON llm_terminal_repairs
WHEN length(trim(NEW.reason)) = 0 OR NOT EXISTS (
 SELECT 1 FROM llm_jobs j JOIN deep_search_reports r ON r.id=COALESCE(j.legacy_job_id,j.id)
 WHERE j.id=NEW.job_id AND j.worker='deep-search' AND j.status='processing'
 AND j.terminal_outcome=NEW.previous_outcome AND j.attempt=NEW.previous_attempt
 AND j.trace_id IS NEW.previous_trace_id
 AND json_valid(j.terminal_outcome) AND json_extract(j.terminal_outcome,'$.status')='completed'
 AND r.status IN ('queued','processing') AND r.full_report IS NULL
) BEGIN SELECT RAISE(ABORT,'invalid_deep_search_terminal_repair'); END;
--> statement-breakpoint
DROP TRIGGER llm_terminal_intent_fence;
--> statement-breakpoint
CREATE TRIGGER llm_terminal_intent_fence BEFORE UPDATE ON llm_jobs
WHEN OLD.terminal_outcome IS NOT NULL AND (
 NEW.terminal_outcome IS NOT OLD.terminal_outcome OR NEW.attempt <> OLD.attempt OR
 (NEW.trace_id IS NOT OLD.trace_id AND NOT (NEW.trace_id IS NULL AND NEW.status=json_extract(OLD.terminal_outcome,'$.status'))) OR
 (NEW.status <> OLD.status AND NEW.status <> json_extract(OLD.terminal_outcome,'$.status'))
) AND NOT (
 NEW.terminal_outcome='{"status":"failed","code":"invalid_completed_intent_repaired"}'
 AND NEW.status=OLD.status AND NEW.attempt=OLD.attempt AND NEW.trace_id IS OLD.trace_id
 AND EXISTS (SELECT 1 FROM llm_terminal_repairs repair WHERE repair.job_id=OLD.id
  AND repair.previous_outcome=OLD.terminal_outcome AND repair.previous_attempt=OLD.attempt
  AND repair.previous_trace_id IS OLD.trace_id)
) BEGIN SELECT RAISE(IGNORE); END;
--> statement-breakpoint
CREATE TRIGGER apply_deep_search_terminal_repair AFTER INSERT ON llm_terminal_repairs
BEGIN
 UPDATE llm_jobs SET terminal_outcome='{"status":"failed","code":"invalid_completed_intent_repaired"}',
   last_error='invalid_completed_intent_repaired',available_at=unixepoch(),updated_at=unixepoch()
 WHERE id=NEW.job_id AND terminal_outcome=NEW.previous_outcome AND attempt=NEW.previous_attempt
   AND trace_id IS NEW.previous_trace_id AND status='processing';
END;
