import { sql } from "drizzle-orm";
import type { LlmJobWriteGuard } from "./types";

/** Include in the mutation itself: a preceding ownership read cannot fence a write. */
export function executionFence(guard?: LlmJobWriteGuard | null) {
  return guard
    ? sql`EXISTS (SELECT 1 FROM llm_jobs execution_owner
    WHERE execution_owner.id = ${guard.jobId}
      AND execution_owner.status = 'processing'
      AND execution_owner.attempt = ${guard.attempt}
      AND execution_owner.trace_id = ${guard.traceId}
      AND execution_owner.terminal_outcome IS NULL)`
    : undefined;
}
