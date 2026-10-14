#!/usr/bin/env node
import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
  parseLimit,
} from "../run-all/cli.mjs";

const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;
export async function repairDeepSearchTerminalIntent({
  db,
  jobId,
  reason,
  write = false,
  limit = 100,
}) {
  const candidates =
    await db.query(`SELECT j.id, j.attempt, j.terminal_outcome FROM llm_jobs j
 JOIN deep_search_reports r ON r.id=COALESCE(j.legacy_job_id,j.id)
 WHERE j.worker='deep-search' AND j.status='processing' AND json_valid(j.terminal_outcome)
 AND json_extract(j.terminal_outcome,'$.status')='completed' AND r.full_report IS NULL
 AND r.status IN ('queued','processing') ${jobId ? `AND j.id=${quote(jobId)}` : ""}
 ORDER BY j.updated_at,j.id LIMIT ${Math.max(1, Math.min(limit, 100))}`);
  if (write) {
    if (!jobId || !reason?.trim())
      throw new Error("write_requires_job_id_and_reason");
    await db.query(`INSERT INTO llm_terminal_repairs(job_id,previous_outcome,previous_attempt,previous_trace_id,reason,created_at)
   SELECT id,terminal_outcome,attempt,trace_id,${quote(reason)},unixepoch() FROM llm_jobs
   WHERE id=${quote(jobId)} AND NOT EXISTS(SELECT 1 FROM llm_terminal_repairs WHERE job_id=${quote(jobId)})`);
  }
  return {
    write,
    candidates,
    nextStep: write
      ? "Scheduled terminal reconciliation will fail the owner and settle its payment."
      : "Review each candidate, then supply --job-id, --reason and --write.",
  };
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const result = await repairDeepSearchTerminalIntent({
    db: createWranglerD1Adapter({
      database: args.database ?? "DB",
      config: args.config ?? "wrangler.jsonc",
      remote: args.remote === "true",
      environment: args.env,
    }),
    jobId: args["job-id"],
    reason: args.reason,
    write: args.write === "true",
    limit: parseLimit(args.limit),
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
if (isDirectExecution(import.meta.url))
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
