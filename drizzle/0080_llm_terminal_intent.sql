-- The first guarded terminal intent owns all subsequent settlement effects.
ALTER TABLE llm_jobs ADD COLUMN terminal_outcome TEXT;
--> statement-breakpoint
CREATE TRIGGER llm_terminal_intent_fence BEFORE UPDATE ON llm_jobs
WHEN OLD.terminal_outcome IS NOT NULL AND (
 NEW.terminal_outcome IS NOT OLD.terminal_outcome OR NEW.attempt <> OLD.attempt OR
 (NEW.trace_id IS NOT OLD.trace_id AND NOT (NEW.trace_id IS NULL AND NEW.status=json_extract(OLD.terminal_outcome,'$.status'))) OR
 (NEW.status <> OLD.status AND NEW.status <> json_extract(OLD.terminal_outcome,'$.status'))
) BEGIN SELECT RAISE(IGNORE); END;
