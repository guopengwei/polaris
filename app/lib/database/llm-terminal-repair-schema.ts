import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { llmJobs } from "./job-schema";
export const llmTerminalRepairs = sqliteTable("llm_terminal_repairs", {
  jobId: text("job_id")
    .primaryKey()
    .references(() => llmJobs.id, { onDelete: "cascade" }),
  previousOutcome: text("previous_outcome").notNull(),
  previousAttempt: integer("previous_attempt").notNull(),
  previousTraceId: text("previous_trace_id"),
  reason: text("reason").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});
