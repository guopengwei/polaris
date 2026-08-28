# Analytics Worker retirement and production release

Date: 2026-08-28

Environment: Cloudflare production and staging

Commit: `995ada8ed8fff24bb815161b6a4f9accc6caeea9`

Scope: operational evidence for retiring the five standalone Analytics
Workers in both environments, making `polaris-analytics` the sole analytics
deployment and schedule owner, and deploying the resulting 18-Worker graph to
production. This record describes one release; executable configuration and
current system documentation remain authoritative.

## Outcome

- Deleted the cost, document-ingestion, queue-reliability, smoke, and
  streaming standalone Workers from staging and production.
- Retained `polaris-analytics`, `polaris-analytics-staging`, the production and
  staging Analytics Engine datasets, and `ANALYTICS_API_TOKEN`.
- Removed the five standalone Wrangler configs from deployment, secret, and
  staging-bootstrap inventories.
- Deployed all 18 production targets from the reviewed commit with no failed
  targets.
- Ran no database migration and added, rotated, or deleted no secret.

## Pre-retirement evidence

The deployed `polaris-analytics` Worker was observed across the complete
longest schedule interval. GraphQL Workers invocation metrics showed successful
quarter-hour, half-hour, and hourly invocations with zero errors. These map to
document ingestion; queue and streaming checks plus the configured production
smoke skip; and cost checks respectively. Production smoke is intentionally
configured as disabled.

Repository and remote consumer checks found no route, custom domain, service
binding, or direct caller for the standalone Workers. Their only repository
consumers were the deployment, secret-distribution, staging-bootstrap, test,
and documentation inventories retired by the change.

## Retirement receipt

Each staging target was resolved with its Wrangler config, checked with
`wrangler delete --env staging --dry-run`, and deleted before the corresponding
production targets were checked with `--dry-run` and deleted. Immediately after
deletion, all of these targets were absent:

| Production | Staging |
| --- | --- |
| `polaris-analytics-cost` | `polaris-analytics-cost-staging` |
| `polaris-analytics-doc-ingestion` | `polaris-analytics-doc-ingestion-staging` |
| `polaris-analytics-queue-reliability` | `polaris-analytics-queue-reliability-staging` |
| `polaris-analytics-smoke` | `polaris-analytics-smoke-staging` |
| `polaris-analytics-streaming` | `polaris-analytics-streaming-staging` |

The account script inventory contained only:

- `polaris-analytics`
- `polaris-analytics-staging`

After the Cron Trigger propagation window, invocation metrics from
`2026-08-28T03:18:00Z` through `2026-08-28T07:33:11Z` contained no invocation
for any retired production Worker. The sole analytics Worker continued to
complete its scheduled invocations successfully.

## Production deployment receipt

The commit was pushed to `origin/main` before deployment. The release host did
not have `.dev.vars`; following the documented release-host exception, every
required production secret name was verified against `WORKER_SECRETS` using
read-only Wrangler inventory. No mapped secret was missing.

`pnpm deploy:all:production` built once and deployed all 18 targets in the
checked-in dependency order. The deployment summary reported 18 successes and
zero failures. The principal observed versions were:

| Target | Version | Traffic |
| --- | --- | --- |
| `polaris-app` | `0951ce30-f2c5-428a-bb4f-314568e0452c` | 100% |
| `polaris-analytics` | `f9e77608-21f1-4c79-8419-e69fac45840c` | 100% |

The application root, sign-in page, session endpoint, and direct
`polaris-app` Worker URL returned successful HTTP responses. A post-deploy
`*/15` invocation ran on the new analytics version with outcome `ok`; its
document-ingestion monitor reported no threshold breach.

## Verification

| Check | Result |
| --- | --- |
| Focused UI, i18n, trial, recovery, marketplace, deployment, email, and Analytics tests | Passed: 18 files, 128 tests across the two focused runs |
| `pnpm i18n:check` | Passed: every non-English locale owned 5,072 of 5,072 dictionary leaves with zero translation issues |
| `pnpm lint` | Passed; warning-only repository diagnostics remained |
| `pnpm test` | Passed: 378 files and 2,458 tests; 2 files and 3 tests skipped by existing integration/live-test controls |
| `pnpm build` | Passed client and SSR production builds |
| `pnpm env:check` | Exited 1 because the release host had no `.dev.vars`; the documented release-host exception and remote secret inventory were used instead |
| `pnpm deploy:all:dry-run` | Passed: exactly 18 targets; `wrangler.analytics.jsonc` appeared once |
| Retired config and Worker-name residue searches | No current-system or executable references and no retired remote scripts; exact remote names remain only in this validation receipt |
| Production secret inventory | Every secret required by `WORKER_SECRETS` was present |
| Production deployment | Passed: 18 targets succeeded, 0 failed |
| Post-deploy Analytics cron | Passed on version `f9e77608-21f1-4c79-8419-e69fac45840c` with outcome `ok` |

## Recovery

Source changes can be reversed by reverting commit `995ada8e`. A production
code rollback must use the previous deployed version for each affected Worker;
reverting Git alone does not change remote state.

Recreating the retired Analytics Workers requires a separately authorized
operation: restore their configs from the parent of `995ada8e`, deploy those
exact targets, republish `ANALYTICS_API_TOKEN` from an approved secret source,
and verify their schedules. Do not recreate them through an older
`deploy:all` inventory because that would also roll back unrelated Workers and
configuration.
