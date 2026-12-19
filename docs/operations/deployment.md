# Deployment

V1 and Care Space v2 coexist. V1 keeps its existing entry point at
`polaris.dpath.ai`. Only v2 Web owns the new `neopolaris.dpath.ai` custom
domain. Neither deployment redirects users or transfers accounts, patient
records, credits or queued work. The [v2 deployment](#care-space-v2) serves
individually issued accounts. The earlier shared demo data is isolated.

V1 is deployed as a graph of 19 Cloudflare Workers. Use the repository
scripts so service-bound Workers exist before the main app and all targets use
the same build. A deployment mutates remote state; always name the intended
environment in the release record.

The [clinical pipeline audit release](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records the completed October 15 UTC staging/production rollout, migrations
0090–0092, font verification, final Worker versions and live-check limits. It
preserved the clinical release activation pointer. Use dated receipts for what
actually deployed and the procedures below for subsequent releases.

The subsequent [structured MTB release](../validation/mtb-structured-result-production-release-2026-10-16.md)
records migration 0093 and the October 16 staging/production deployment. It
enabled the production viewer before structured generation, retained external
grounding as disabled in production, and preserved the clinical release pointer.
Authenticated generation remains an outstanding verification step; the receipt
distinguishes those limits from successful deployment and runtime checks.

The [November 30 governance release](../validation/architecture-governance-release-2026-11-30.md) records the rollout of migration 0095, the active staging and production Worker versions, their rollback inventory and the online verification results.

The [December 2 document Workflow release](../validation/document-workflows-2026-12-02.md) records migration 0096, the active app and document Worker versions, and the staging runtime check.

### Run all and trial screening

The December 3 changes require the app, Case Refresh, PDF, Second Opinion and trial Workers in the same deployment. The PDF Worker needs the Case Refresh producer binding. Verify Google Search grounding on the Second Opinion consumer and the app, and verify the trial consumer's parallelism is three. The checked-in release manifest specifies prompt 4 and report schema 2 for Second Opinion and trial matching. Check the active clinical release separately from the Worker revision to determine which contracts new Case Refresh requests receive. In-flight trial jobs retain their pinned prompt version. [Timing and release verification](../validation/run-all-trial-screening-2026-12-03.md)

Production activated these contracts for future runs only at revision 8 on December 3 Pacific. The cutover preserved all 357 saved report states across 70 patients. [Production activation record](../validation/run-all-trial-screening-2026-12-03.md#future-runs-only)

## Deploying either system

Manually dispatch [Deploy Polaris](../../.github/workflows/prepare-release.yml).
Choose `system=v1` or `system=v2` and `target=staging`, `production` or `all`.
The default is v1 staging. `all` runs staging and production independently for
the selected system. A failed staging run leaves production running. Duplicate
deployments of the same system to the same destination serialize.

The workflow deploys the selected ref directly. It has no main-only condition,
GitHub environment approval, prior Verify result, browser check or rehearsal
dependency. Verify remains available on its own. No check result is inferred
from the ref or build. Anyone who can dispatch a ref with deployment credentials
can execute that ref's code with those credentials.

The jobs read `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from repository
or organization secrets. Environment-only secrets are unavailable. A v1
`target=all` run also uses `RELEASE_MANIFEST_SIGNING_KEY` when configured.
Credential permissions and external hosting settings remain separate.

```sh
gh workflow run prepare-release.yml --ref main -f system=v1 -f target=staging
gh workflow run prepare-release.yml --ref main -f system=v2 -f target=production
```

## Care Space v2

Production Web uses `neopolaris.dpath.ai` with Workers.dev disabled. Staging
uses `polaris-web-staging.dpathsg.workers.dev`, following the v1 account naming
convention. The production zone needs custom-domain access for the initial
attachment. Ops and Workflows have no public routes. Ops processes the v2
notification queue and runs every five minutes.

For each environment, replace `<env>` with `staging` or `production`.

1. Use resource prefix `polaris-v2-live` for production and
   `polaris-v2-staging` for staging. Provision D1 with suffix `-db`, R2
   with `-storage`, and the queues with `-notifications` and
   `-notifications-dead`. Set `POLARIS_V2_PRODUCTION_DATABASE_ID` or
   `POLARIS_V2_STAGING_DATABASE_ID` in the invoking environment. Reserved
   source IDs are for offline compilation. The launcher rejects the old
   shared demo database ID, v1 IDs and identical staging and production IDs.
2. Set a separate high-entropy `V2_LIVE_SESSION_SECRET` on `polaris-web`.
   Set `GEMINI_API_KEY` as a secret only on the production Web Worker for
   [patient-requested Gemini features](../product/insights.md#external-requests).
   Visit Questions, guideline comparisons, excerpt extraction, trial
   comparisons and Record Assistant share six requests per patient per
   minute. Photo transcription has a separate flow. Registry search sends
   the reviewed terms to ClinicalTrials.gov under separate consent.
   Keep the value out of Wrangler vars, deployment bundles, source control
   and logs. Staging and development disable both external providers.
   The v2 build excludes local preview secrets.
   Production uses private Better Auth sessions. Public registration, test
   profile selection and simulated credit purchases are unavailable.
   Staging uses `V2_SESSION_SECRET`, `V2_FIXTURE_WEBHOOK_SECRET` and
   `V2_DEMO_PASSWORD` on `polaris-web-staging`. Staging participants can
   select any fixture identity. Local development stays on loopback.
3. Build, apply migrations and deploy as shown below. Verify the v2 journal
   includes [0062](../../drizzle/v2/0062_timeline_labs_insights.sql) before
   serving the new patient routes. After the build, run
   `pnpm v2:fonts --env "$destination"` on initial setup or font changes.
4. Check the [private launch receipt](../validation/neopolaris-private-2026-12-18.md)
   for the provider limitations and sign-in tests. Use synthetic data while
   clinical and operational qualification remains open.

```sh
destination=staging
CLOUDFLARE_ENV="$destination" pnpm v2:build
pnpm v2:db --env "$destination"
POLARIS_TARGET=v2 pnpm deploy:all --env "$destination" --skip-build
```

Use a sample patient to check the [patient tools](care-space-local.md#check-patient-insights-after-migration-0062)
and existing Care Guide links. Verify that a helper cannot open Labs or
Timeline. If a check fails, stop rollout and restore the prior compatible
Web version. Keep the additive schema and erasure protections in place.

### Private account issuance

From a verified production build, run
`node scripts/v2/issue-account.mjs patient <handle>` or
`node scripts/v2/issue-account.mjs helper <handle>` for each requested account.
Use unique lowercase handles. Each credential file is created exclusively
with mode 0600 in `~/.config/polaris-operator/neopolaris/private/`.
It contains the site, private ID and randomly generated password on separate
lines. Protect this directory. No credential is sent by email. If issuance
fails, reconcile the user and account rows before retrying.

A private ID ends in `@neopolaris.invalid`. It identifies a locally issued
account and cannot receive email. The patient chooses the helper's ID and
access level in Circle. The helper must accept in Inbox. Patient credits
come from the v1 production trial allowance once at issuance. The v2 guide
still consumes one credit. No v1 wallet or case is linked.

For offline planning, use `POLARIS_TARGET=v2 pnpm deploy:all --env production --dry-run`.
Use [the local rehearsal](care-space-local.md) for isolated synthetic tests.
For version uploads to an existing installation use `POLARIS_TARGET=v2`
with `node scripts/release/upload-worker-versions.mjs <env>` after building
that environment. Add `--deploy` only to publish the versions. App-only
`pnpm deploy:version` uses both `POLARIS_TARGET=v2` and `CLOUDFLARE_ENV`.
The rest of this runbook covers v1.

## V1 deployments

The immutable deployment script publishes each Worker’s triggers after its version takes traffic. This registers the document Workflow class before the main app uploads its cross-script binding. For the production Gemini proxy, the release checks the account’s custom-domain attachment against the configured Worker, environment, hostname and zone. A matching attachment lets Wrangler publish other triggers without requesting zone route access. A missing or changed mapping goes through normal Wrangler route publication. After deploying the graph, the script checks that each expected version serves 100% of its Worker’s traffic before writing the version inventory. The recorder verifies the canonical manifest digest and HMAC before writing release members to D1.

## Optional v1 verification

To run the full browser suite separately, dispatch `staging-browser.yml`
with `require_attention=true` on the deployed ref and use fresh
[synthetic fixtures](../development/testing-and-quality.md#release-attention-fixtures).

Review [all pending migrations](database.md#workflow-and-report-migrations)
for each target that has yet to apply them. Plan maintenance for incompatible migrations. Both targets use
[automated migration checks](database.md#automated-migration-checks). A successful build cannot establish
whether old writers are still active.

### Preflight checks for each environment

- Confirm Wrangler access to the intended Cloudflare account.
- Use a clean, reviewed commit and the canonical `pnpm-lock.yaml`.
- Check that resources, bindings and secrets are in place for the target.
- Verify migration compatibility with the deployed and incoming code.
- Confirm authorization for any provider, email, payment, PHI or clinical
  release gate that the configuration enables.

Suggested local checks for v1 follow.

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
Individual Wrangler `deploy --dry-run` packaging checks also do not prove module
startup. When changing runtime dependencies, exercise the bundle in workerd and
verify actual deployment acceptance; the October PDF startup failure passed
packaging before its runtime import problem was found.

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
It does not pause queues, suspend direct HTTP or cron writers, apply migrations,
or change the clinical release activation pointer. Arrange any required schema
barrier before starting the graph deployment.

The main app is deployed from `build/server/wrangler.json`, not directly from
the root `wrangler.jsonc`. For a named environment, the script merges the
source environment block into that built config after the React Router build.
Both manual commands require an explicit `--env staging` or `--env production`
for writes; `--dry-run` only prints a plan. The named aliases supply the target.
The script sets `CLOUDFLARE_ENV` for compilation and rejects conflicting values. For an ordinary staging deployment:

```bash
CLOUDFLARE_ENV=staging pnpm deploy:all:staging
```

`--skip-build` still checks the generated Worker name and environment and merges
the staging block before any deploy. To reuse a staging build:

```bash
CLOUDFLARE_ENV=staging pnpm build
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
  polaris-ai-tasks-dead-letter-staging \
  polaris-ai-tasks-staging \
  polaris-analysis-orchestration-events-dead-letter-staging \
  polaris-analysis-orchestration-events-staging \
  polaris-campaign-exports-staging \
  polaris-case-refresh-dead-letter-staging \
  polaris-case-refresh-staging \
  polaris-deep-search-tasks-dead-letter-staging \
  polaris-deep-search-tasks-staging \
  polaris-documents-dead-letter-staging \
  polaris-documents-staging \
  polaris-guideline-dead-letter-staging \
  polaris-guideline-staging \
  polaris-molecular-tumor-board-dead-letter-staging \
  polaris-molecular-tumor-board-staging \
  polaris-notifications-staging \
  polaris-payments-staging \
  polaris-pro-reports-dead-letter-staging \
  polaris-pro-reports-queue-staging \
  polaris-report-pdf-dead-letter-staging \
  polaris-report-pdf-staging \
  polaris-second-opinion-dead-letter-staging \
  polaris-second-opinion-staging \
  polaris-trial-matching-dead-letter-staging \
  polaris-trial-matching-staging; do
  pnpm exec wrangler queues create "$queue"
done
```

Put the returned D1 and KV IDs in every matching `env.staging` binding. Queue
and R2 bindings use the checked-in names. The first deployment creates Worker
services and the staging Analytics Engine dataset used by the configs. Never
reuse production resource identifiers.
The list includes producer queues and native DLQs from all current staging
manifests. Reconcile it with every `env.staging.queues` block when adding a Worker
or queue; creating only the main application's queue bindings is insufficient.

### Initialize and deploy staging

```bash
pnpm staging:bootstrap-secrets
# Stop for separately approved empty-database bootstrap and first graph
# provisioning. The guarded remote aliases require an existing installation.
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

For an ordinary staging update involving migrations, follow the same deployment
workflow as production. Do not reseed unless the release specifically needs the canonical
fixtures restored.

## Production

Production uses the top-level configuration in every Wrangler file. There is
no `--env production` Wrangler environment; the deployment script normalizes
the package command accordingly.

1. Push only secrets that were added or intentionally rotated:

   ```bash
   pnpm env:push:production
   ```

2. Use the [release workflow](#case-refresh-release-preparation-and-cutover)
   for migrations and graph deployment. Never use an app-only or manual deploy
   to bridge an outstanding schema boundary.

### Gemini 4 Hydrogen rollout

The [November 14 production receipt](../validation/gemini-hydrogen-production-release-2026-11-14.md)
records the completed deployment and clinical activation at revision 7.

The Hydrogen change updates generation model defaults and family contracts.
Gemini Live dictation retains its independent model because Hydrogen does not
support the Live API. No secret rotation or feature-flag change is required.

Apply `0094_update_gemini_models_to_gemini_4_hydrogen.sql` before deploying the
Workers. It replaces the report model column's default while copying existing
model values, without rebuilding the parent table or deleting child rows.
Retain a production D1 Time Travel bookmark before applying it. Verify the new
default, foreign-key integrity, and preserved report/round/citation counts.

Use `Deploy Polaris` with `system=v1` to deploy immutable Worker versions and
record the signed Hydrogen contracts. Use `target=all` for clinical release preparation. Verify the prepared release and complete the existing Admin
Operations activation procedure below. Deployment alone does not update the
active clinical release pointer. Existing reports keep their original model
provenance; do not bulk-relabel historical artifacts.

### Immutable report generation cutover

Migration 0092 removes the unique input indexes targeted by old GA/SO upserts.
For environments before that boundary, use the complete
[clinical pipeline cutover](clinical-pipeline-audit-rollout.md): capture a D1
bookmark, suspend queue delivery and direct HTTP/scheduled writers, apply
0090–0092, deploy the matching graph, verify it and resume. Queue pause and zero
durable job counts do not establish untracked HTTP drain. GA/SO jobs expire ten
minutes after `queuedAt`, so assess existing job age throughout the pause.

Afterward, verify the nonunique lookup indexes, planning/dirty-head columns,
foreign-key invariants, active Worker versions, queue delivery, and
[dirty-head progress](runtime.md#dirty-patient-snapshot-recovery). Migration 0090
marks existing heads dirty; bounded reconciliation can require multiple passes.
Provision and read back the pinned [PDF font assets](report-pdf.md) before
accepting renderer readiness. Deployment does not regenerate historical PDFs
or adjudicate historical reports.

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

`pnpm run deploy --env staging` (or explicit `--env production`) deploys only the built main application. Use it only for an
intentional app-only release whose Worker interfaces, bindings, queues, and
schema remain compatible. `deploy:version` uploads a main-app version only.
`deploy:promote <staging|production> <signed-manifest>` uses the
signing key and a signed schema-version-2 manifest for the current checkout,
for this environment, current migration watermark and all companion versions
already live. It refuses a raw version ID or an older incompatible manifest.

### Legacy run-all v2 compatibility

These controls describe the retained pre-Case Refresh path, not a new canary
instruction for the active Case Refresh runtime. Do not change legacy percentages
as part of an unrelated full-graph deployment. Inspect retained runs with:

```bash
pnpm run-all:audit -- --remote
```

The original v2 rollout used 0/5/25/100 percent stages, with payment, age and
failure-rate stop conditions. Any authorized compatibility recovery must preserve
v2 rows and ledger history. Current standard-family work follows Case Refresh's
release pointer and admission model. Disabling a legacy producer does not
cancel durable jobs; keep compatible consumers until those jobs drain.

Monitor `llm_job.terminal_sync_failed`, queue attempts and DLQ depth,
reserved-payment age, active run-all age, stale documents, PDF failure rate,
and current-assessment queue-to-publication latency.

## Case Refresh release preparation and cutover

The v1 job checks [migration compatibility](database.md#automated-migration-checks)
when SQL is pending. A pre-0100 installation needs a separate upgrade.
With `target=all` and a signing key, each job records its own signed version set
and legacy rollback baseline after deploying. The inventory includes a browser
revision only if independently supplied and matched. Retain the version
artifacts for both environments. Clinical activation remains a separate action.

### Direct production deployment

```sh
gh workflow run prepare-release.yml --ref main -f target=production
```

This v1 target builds production, captures the D1 recovery bookmark, applies
pending migrations and verifies traffic for all 19 versions. It publishes
`v1-production-versions`. It leaves the clinical release pointer unchanged.
Use `target=all` with a signing key to prepare clinical contracts.

Check pending SQL for compatibility with the current writers and consumers.
Durable work checks cannot detect every in-flight request. A partial
deployment may require forward repair.

### Clinical activation

Before activation, complete the history cohort from Admin Operations and
verify that it reached `verify/completed` after two zero-delta scans. Confirm
all prepared-release Worker members are verified and the Case Refresh
invariant counts are zero. Rehearse activation and rollback in staging.

Admin Operations counts PDF delivery separately when the selected canonical
job completed and its release, policy, prompt and schema match the PDF-required
contract. A failed PDF stays a critical delivery incident. Wrong owners,
versions or terminal transitions still count as invariant violations. A
future-only switch preserves that job and its report for the existing
[PDF recovery procedure](report-pdf.md#distribution-and-recovery-authorization).

To rehearse a future-only cutover, dispatch `staging-browser.yml` separately on
the deployed ref with `prepared_release_id` set to the recorded staging ID
and `rehearse_future_activation=true`. The staging browser signs
in as the synthetic administrator, activates the qualified SHA for future runs
and restores the previous release with the same scope. Production activation
requires its own Admin Operations action.

Production activation is only the fresh-session, compare-and-swap action in
Admin Operations. After migration 0099, enter the reason under the prepared
release that matches the deployed SHA and choose the intended scope.
The app refuses a forward activation for a different build revision.
The previous clinical contract remains available for pointer rollback; that
operation never installs old binaries.

- **Activate for future runs only** switches new requests to the prepared contracts. Existing reports and in-flight runs retain their release. Verify the pointer revision and its `release_set_events.activation_scope = 'future_runs_only'`, the new family prompt versions and zero `case_refreshes` rows with `trigger = 'release_change'` for the new release. An earlier backlog can still exist under the previous release.
- **Activate and refresh existing cases** marks saved report states stale and schedules eligible families under the new Case Refresh release. The legacy target's confirmation marks saved states stale and stops new Case Refresh planning.

Rollback selects the previous release through the same form and scope. A
future-only rollback preserves already selected reports and pending runs.
Keep the scope-aware app and Case Refresh Worker deployed while a release
retains selected results. Pre-0099 binaries interpret pointer changes as a
historical refresh and can pick up an older release backlog.
Keep compatibility
readers and mirror behavior for seven days and delete them only after no old
runtime jobs remain and rollback is rehearsed again.

The preparation workflow records a signed `legacy` runtime baseline before the
first activation. Legacy mode keeps the pointer and audit revision durable but
does not admit snapshot or release refresh work. The baseline becomes the
initial release's `previous_release_set_id` and is the staging and production
rollback target. Subsequent releases export this existing baseline from D1. The
recorder uses the configuration files at its original Git SHA and checks the
reconstructed payload against its stored digest. Use a checkout containing the
baseline commit when running the recorder outside CI.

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

The original activation and soak baseline are recorded in
[Production Case Refresh cutover — 2026-09-05](../validation/production-case-refresh-cutover-2026-09-05.md).
The [October clinical pipeline receipt](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records a later code/schema rollout that preserved that pointer. A newer Worker
deployment does not itself activate a different clinical release set.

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

If deployment stops, use the deployment log to identify the last successful target.
Do not blindly rerun until you know whether the deployed subset is compatible
with the old remainder. Fix the failing target or restore compatible Worker
versions/configuration, then complete verification.

Prefer a compatible forward fix. When a feature has an independent checked-in
release gate, disabling that exact gate can stop new work without deleting
durable jobs or artifacts. Database migrations are not automatically rolled
back; destructive reverse migrations require a separately reviewed recovery
plan.

Never restore revision-zero admissions after 0104 or unregistered PDF writers
after 0105. Keep out-of-band rollback and trigger changes locked during the
cutover: repository gates cannot intercept direct Dashboard or Wrangler actions.

After migration 0092, a restored code version must support immutable report
generations and the nonunique input indexes. Do not deploy an old input-upsert
writer or recreate input uniqueness after multiple generations exist. A rollback
of the clinical activation pointer must also leave compatible deployed code and
the migrated database in place.

The `polaris-analytics` target is the only analytics deployment and
schedule owner. Its monitor implementations remain separate modules under
`workers/analytics/`, but they are deployed together through
`wrangler.analytics.jsonc`.

The v1 staging website serves the build commit in `polaris-revision.json`
for independent browser verification.
