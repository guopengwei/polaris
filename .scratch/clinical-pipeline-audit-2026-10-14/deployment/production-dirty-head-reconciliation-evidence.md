# Production dirty-head reconciliation verification

Recorded at 2026-10-15T06:21:25.546199+00:00.

Read-only, aggregate-only D1 queries used the production DB binding from
`wrangler.case-refresh.jsonc` through the installed Wrangler via
`corepack pnpm --config.verifyDepsBeforeRun=false exec`. No clinical content,
patient IDs, source text or report bodies were retrieved. No remote writes,
Worker invocations, deployments or configuration changes were performed.

- `production-dirty-head-reconciliation.sql.txt`: exact SELECT-only query.
- `production-dirty-head-reconciliation.json.txt`: successful aggregate results.
- Three successive aggregate observations in this investigation found 72 total
  heads and zero dirty heads. The last observation is retained above.
- All 72 heads have a snapshot and a recorded refresh attempt. Attempt times
  group into 50 heads at 2026-10-15T06:16Z and 22 at 2026-10-15T06:17Z.
  Earliest/latest attempts are 06:16:18Z and 06:17:53Z respectively.

`reconcileDirtyPatientSnapshots` in
`app/lib/services/patient-snapshot-read.server.ts` selects at most 50 dirty
heads per pass and records `refresh_attempted_at` before each attempt. Its
runtime caller is `runCaseRefreshReconciler` in
`workers/case-refresh/index.ts`, invoked by the scheduled handler; the checked-in
production cron runs every minute. The 50/22 attempt distribution and zero dirty
rows demonstrate that the migration backlog was processed in two bounded passes.
The reason earlier tail windows saw no events is not established by this query.

Document cron's `repairPendingPatientSnapshots` scans completed document jobs
with a pending snapshot-refresh stage. It can rebuild those patients, but does
not scan all dirty heads or write the refresh-attempt timestamp used above.

Empty context is handled by `ensureLatestSnapshot`: it publishes a null snapshot
head through revision comparison and clears dirty state when that comparison
succeeds. No empty snapshot heads were present in these results. No fix was
needed. This verifies reconciliation operation, not historical clinical validity.
