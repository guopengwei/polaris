# Deployment

Polaris is deployed as a graph of 19 Cloudflare Workers. Use the repository
scripts so service-bound Workers exist before the main app and all targets use
the same build. A deployment mutates remote state; always name the intended
environment in the release record.

## Release prerequisites

- authenticated Wrangler access to the intended Cloudflare account;
- a clean, reviewed commit and the canonical `pnpm-lock.yaml`;
- target resources and bindings already provisioned;
- required target secrets already set;
- migration compatibility between the currently deployed and new code; and
- authorization to enable any provider, email, payment, PHI, or clinical
  release gate included in the configuration.

Before either environment:

```bash
pnpm install --frozen-lockfile
pnpm env:check
pnpm lint
pnpm test
pnpm build
pnpm deploy:all:dry-run
```

`pnpm env:check` validates a local `.dev.vars` file; it does not inspect remote
Worker secrets. A release host that intentionally has no `.dev.vars` must not
create or copy production secret values merely to satisfy that local check.
Instead, verify the required secret names for every affected target against
`WORKER_SECRETS` in `scripts/env/push-secrets.mjs` using read-only Wrangler
inventory, for example:

```bash
pnpm exec wrangler secret list \
  --config wrangler.guideline.jsonc \
  --format json
```

Record the missing-local-file exception and the remote inventory result in the
release record. Do not use this exception when the release adds or rotates a
secret; that change must follow the reviewed secret-push procedure.

The dry run validates discovery and order but does not build or contact
Cloudflare. Review its list against [Worker topology](../architecture/workers.md).

## Deployment behavior

`scripts/deploy-all-workers.mjs` builds once and deploys targets in four phases:

1. service and workload Workers: guideline, Deep Search, AI, document, second
   opinion, trials, Molecular Tumor Board, professional reports, PDF, and Case
   Refresh;
2. the built main application;
3. queue consumers and scheduled operational Workers; and
4. the sole analytics Worker.

Each target is retried up to five times. The script stops at the first target
that still fails, leaving a partial release that must be assessed before
resuming. It does not roll back already deployed targets.

The main app is deployed from `build/server/wrangler.json`, not directly from
the root `wrangler.jsonc`. For a named environment, the script merges the
source environment block into that built config after the React Router build.
Set `CLOUDFLARE_ENV=staging` for a staging build so the Vite Cloudflare plugin
also selects staging during compilation. For an ordinary staging deployment:

```bash
CLOUDFLARE_ENV=staging pnpm deploy:all:staging
```

`--skip-build` also skips the script's environment merge. When reusing a staging
build, prepare its deployment config explicitly before deploying:

```bash
CLOUDFLARE_ENV=staging pnpm build
node --input-type=module -e 'import { prepareAppBuildConfig } from "./scripts/deploy-all-workers.mjs"; prepareAppBuildConfig("staging");'
pnpm deploy:all:staging --skip-build
```

Build production with `CLOUDFLARE_ENV` unset. Never reuse the staging build for a
production deployment.

## Staging

Staging is a named, remote-only Cloudflare environment. It uses isolated
Workers and durable resources. The checked-in config intentionally disables
outbound email, payment credentials, production OAuth, inherited proxy routes,
OpenAI fallback, and all analytics cron schedules. Enabling Gemini makes the
approved staging Workers capable of sending uploaded content to that provider;
use synthetic or otherwise authorized data.

### Provision a new staging stack

Provision these named resources once:

```bash
pnpm exec wrangler d1 create polaris-staging-db
pnpm exec wrangler kv namespace create polaris-staging-app-kv
pnpm exec wrangler r2 bucket create polaris-staging-storage

for queue in \
  polaris-ai-tasks-staging \
  polaris-analysis-orchestration-events-staging \
  polaris-analysis-orchestration-events-dead-letter-staging \
  polaris-campaign-exports-staging \
  polaris-deep-search-tasks-staging \
  polaris-documents-staging \
  polaris-guideline-staging \
  polaris-guideline-dead-letter-staging \
  polaris-molecular-tumor-board-staging \
  polaris-molecular-tumor-board-dead-letter-staging \
  polaris-notifications-staging \
  polaris-payments-staging \
  polaris-pro-reports-queue-staging \
  polaris-report-pdf-staging \
  polaris-second-opinion-staging \
  polaris-second-opinion-dead-letter-staging \
  polaris-trial-matching-staging \
  polaris-trial-matching-dead-letter-staging; do
  pnpm exec wrangler queues create "$queue"
done
```

Put the returned D1 and KV IDs in every matching `env.staging` binding. Queue
and R2 bindings use the checked-in names. The first deployment creates Worker
services and the staging Analytics Engine dataset used by the configs. Never
reuse production resource identifiers.

### Initialize and deploy staging

```bash
pnpm staging:bootstrap-secrets
pnpm db:apply:staging
pnpm db:seed:staging
pnpm staging:seed-qa-users
pnpm deploy:all:staging
# Run only when provider-backed staging testing is approved:
pnpm staging:enable-gemini
```

Bootstrap writes `.wrangler/staging-bootstrap.json` with mode `0600`. It holds
the staging QA password and generated secrets. Keep it local and out of logs,
docs, issues, and commits. Rerun `pnpm staging:seed-qa-users` after rotating the
QA password; the operation replaces the test credentials and invalidates their
sessions.

For an ordinary staging update, apply required migrations before deploying the
first Worker that depends on them, then run `pnpm deploy:all:staging`. Do not
reseed unless the release specifically needs the canonical fixtures restored.

## Production

Production uses the top-level configuration in every Wrangler file. There is
no `--env production` Wrangler environment; the deployment script normalizes
the package command accordingly.

1. Push only secrets that were added or intentionally rotated:

   ```bash
   pnpm env:push:production
   ```

2. Apply required backward-compatible migrations before code that reads or
   writes the new shape:

   ```bash
   pnpm db:apply-prod
   ```

3. Deploy the complete graph:

   ```bash
   pnpm deploy:all:production
   ```

### Durable-dispatch releases

For releases that add or change canonical dispatch state, apply migrations
`0057_durable_llm_job_dispatch.sql` and
`0058_durable_campaign_export_dispatch.sql` before deploying any Worker. The
migrations are additive and old consumers ignore the new queue field, so the
normal complete-graph deployment order remains compatible.

After deployment, confirm that all changed workload Workers expose the
one-minute schedule and their own producer binding. Then query durable state:

```bash
pnpm exec wrangler d1 execute polaris-prod-db --remote \
  --config wrangler.jsonc --command \
  "SELECT worker, job_type, COUNT(*) AS pending_dispatches
   FROM llm_jobs
   WHERE status = 'queued'
     AND queue_enqueued_at IS NULL
     AND COALESCE(dispatch_pending_at, queued_at) < strftime('%s','now') - 90
   GROUP BY worker, job_type;"
```

The result must be empty. Also verify that no campaign export has remained
queued without `queue_enqueued_at` for more than 90 seconds and that failed
dispatches have only the PHI-safe `queue_send_failed` marker. Run terminal
state reconciliation in dry-run mode:

```bash
pnpm jobs:reconcile-terminal-state -- --remote --limit=100
```

Review every returned job/result pair before using `--write`. This cleanup is
not required for new dispatches to function and must not delay rollback.

For a notification retry change, also verify that no due email remains
`pending` at or above the retry limit after the next 15-minute cron. Exhausted
rows must become `failed` without a provider send, retry counts below the limit
remain eligible, and future `scheduled_at` rows must remain pending.

`pnpm run deploy` deploys only the built main application. Use it only for an
intentional app-only release whose Worker interfaces, bindings, queues, and
schema remain compatible. `deploy:version` and `deploy:promote` expose Wrangler
version upload/promotion for the main app; they do not version the entire
multi-Worker graph.

### Run-all v2 canary

An initial rollout deploys the guideline and second-opinion Workers before the
app while the production percentage remains `0`. The checked-in production
percentage is currently `5`, representing the first monitored canary stage;
staging is `100`. Verify staging for a positive guideline result, an expected
empty result, and a provider failure. Then run the read-only production audit:

```bash
pnpm run-all:audit -- --remote
```

After review, use `5` for 24 hours, `25` for 24 hours, then `100`. Disable
`RUN_ALL_ORCHESTRATION_V2` immediately if any duplicate charge occurs, a
terminal run retains a reservation, more than 1% of runs remain active beyond
15 minutes, or unexpected failures exceed both 2% and twice the preceding
seven-day v1 baseline. Preserve v2 rows for forward recovery; do not delete or
rewrite them during rollback.

For the coordinated analysis remediation release, provision every configured
production and staging DLQ first, apply migrations 0061 and 0062, then deploy
all queue consumers (especially trial matcher, professional reports, PDF,
documents, and analysis workers) before the app/SSR producer. Deploy analytics
and operations targets last. Roll back by disabling
`TRIAL_CANDIDATE_ASSESSMENT_ASYNC_V1`, retaining the trial consumer until its
queue drains, and then rolling back code; keep additive migrations and DLQs.

Monitor `llm_job.terminal_sync_failed`, queue attempts and DLQ depth,
reserved-payment age, active run-all age, stale documents, PDF failure rate,
and current-assessment queue-to-publication latency.

## Case Refresh release preparation and cutover

Run the manually dispatched `Prepare Case Refresh release` workflow. It applies
only additive target migrations, builds and tests the repository, uploads and
deploys the exact target Worker versions, creates a signed release manifest,
and records the release as prepared. Download and retain the manifest artifact
with the qualification evidence.

The workflow input `target=production` skips every staging step while retaining
production lint, full tests, build, queue provisioning, migrations, all 19
Worker deployments, manifest signing, and release-set recording. Use it only
under an explicit operator instruction to bypass staging, and record that
exception in the production validation receipt.

Before activation, complete the history cohort from Admin Operations and
verify that it reached `verify/completed` after two zero-delta scans. Confirm
all prepared-release Worker members are verified and the Case Refresh
invariant counts are zero. Rehearse activation and rollback in staging.

Production activation is only the fresh-session, compare-and-swap action in
Admin Operations. Do not deploy a flag or edit D1 manually to activate Case
Refresh. Rollback selects the previous prepared release through the same
action; v3 rows remain durable for forward recovery. Keep compatibility
readers and mirror behavior for seven days and delete them only after no old
runtime jobs remain and rollback is rehearsed again.

The preparation workflow records a signed `legacy` runtime baseline before the
first activation. Legacy mode keeps the pointer and audit revision durable but
does not admit snapshot or release refresh work. The baseline becomes the
initial release's `previous_release_set_id` and is the staging and production
rollback target.

Admin Operations lists the ten newest releases and always pins the active and
previous releases. If a rollback target is not visible, do not edit D1; deploy
a compatible read-model fix or use an already-visible authorized action.

Verify Worker-wide admission with unexpired leases:

```sql
SELECT worker, SUM(weight) AS live_weight
FROM analysis_admission_reservations
WHERE state = 'active' AND lease_expires_at > unixepoch()
GROUP BY worker;
```

Compare the result with `CASE_REFRESH_CAPACITY_GUIDELINE` (10),
`CASE_REFRESH_CAPACITY_SECOND_OPINION` (6),
`CASE_REFRESH_CAPACITY_TRIAL_MATCHER` (10), and
`CASE_REFRESH_CAPACITY_MTB` (8). Expired-but-unswept rows are not live
capacity. Any live total above its Worker limit blocks activation and requires
a compatible forward fix.

The current production release and soak baseline are recorded in
[Production Case Refresh cutover — 2026-09-05](../validation/production-case-refresh-cutover-2026-09-05.md).

## Verification

Record the commit, environment, migrations, secret rotations, flag changes,
deployment summary, and observed versions. Then verify the paths affected by
the release:

- application load, sign-in, session refresh, and one unauthorized request;
- the target route/action and its patient/role access rules;
- D1 and R2 reads/writes without unexpected errors;
- produced queue messages, consumer completion, retry state, and dead-letter
  growth;
- scheduled sweeper/monitor logs when their code or config changed;
- report source links, lineage, language, PDF/email parity, and payment state;
- document upload, lazy full-text retrieval, and snapshot refresh for document
  pipeline changes; and
- mobile, large-text, dark-mode, long-label, and RTL presentation for UI work.

For route-shell changes, make the HTTP status part of the smoke test rather
than checking only that HTML exists. React streaming can emit a complete shell
while an SSR error changes the response status. Check at least one public,
authentication, authenticated redirect, and affected persona route. Confirm
one main landmark and one page heading on rendered pages.

Client-only libraries loaded from the root shell must not use `React.lazy`
during SSR. Load them after browser mount, then verify both a normal user agent
and a bot/full-ready render when changing streaming behavior.

For staging, inspect the immutable deployed main-app version when a flag value
is part of acceptance:

```bash
pnpm exec wrangler versions list --env staging --config wrangler.jsonc
pnpm exec wrangler versions view <version-id> --env staging --config wrangler.jsonc
```

## Failure and rollback

If deployment stops, use the summary to identify the last successful target.
Do not blindly rerun until you know whether the deployed subset is compatible
with the old remainder. Fix the failing target or restore compatible Worker
versions/configuration, then complete verification.

Prefer a compatible forward fix. When a feature has an independent checked-in
release gate, disabling that exact gate can stop new work without deleting
durable jobs or artifacts. Database migrations are not automatically rolled
back; destructive reverse migrations require a separately reviewed recovery
plan.

The `polaris-analytics` target is the only analytics deployment and
schedule owner. Its monitor implementations remain separate modules under
`workers/analytics/`, but they are deployed together through
`wrangler.analytics.jsonc`.
