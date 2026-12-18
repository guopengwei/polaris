# Care Space Worker continuity review, 17 December 2026

**Keep all existing work on v1.** This is a review of local configuration at
the [v1 baseline](care-space-local-2026-12-17.md#reproduction-and-scope).
It confers no release or retirement authority. There is no transfer of
patients, secrets, messages, balances or provider receipts between systems.
All v2 destinations below describe responsibility for new cases only.
Offline and disabled entries have no active v2 writer.

## Writers, schedules and recovery

Numbers follow [deployment order](../../scripts/deploy-all-workers.mjs).
Each queue lists every configured producer by number, including producers
that can enqueue their own continuation. The consumer is the Worker on that
row. Times are UTC. The queue column uses base names. Staging uses the same
producer and consumer relationships with separate names.

| ID | Config | Consumed queue | Producer IDs | Base cron | V2 scope and retained work |
| ---: | --- | --- | --- | --- | --- |
| 1 | [`wrangler.guideline.jsonc`](../../wrangler.guideline.jsonc) | `polaris-guideline` | 1, 10, 11 | `* * * * *` | Workflows, guideline checks offline only. Keep the synchronous writer and sweeper in v1. |
| 2 | [`wrangler.deep-search.jsonc`](../../wrangler.deep-search.jsonc) | `polaris-deep-search-tasks` | 2, 10, 11 | `* * * * *` | Disabled. Keep grounded search and its retries in v1. |
| 3 | [`wrangler.ai.jsonc`](../../wrangler.ai.jsonc) | `polaris-ai-tasks` | 3, 4, 11 | `* * * * *` | Workflows, synthetic excerpt guides only. Keep shared AI jobs and recovery in v1. |
| 4 | [`wrangler.doc.jsonc`](../../wrangler.doc.jsonc) | `polaris-documents` | 4, 10, 11 | `* * * * *` | Workflows handles ingestion. Ops retries interrupted starts. V1 retains queue leases, sweeps and snapshot repairs. |
| 5 | [`wrangler.second-opinion.jsonc`](../../wrangler.second-opinion.jsonc) | `polaris-second-opinion` | 5, 10, 11 | `* * * * *` | Workflows, Second Opinion checks offline only. Keep the synchronous writer and sweeper in v1. |
| 6 | [`wrangler.trials.jsonc`](../../wrangler.trials.jsonc) | `polaris-trial-matching` | 6, 10, 11 | `* * * * *` | Workflows, synthetic trial assessment offline only. Discovery and publication stay in v1. |
| 7 | [`wrangler.molecular-tumor-board.jsonc`](../../wrangler.molecular-tumor-board.jsonc) | `polaris-molecular-tumor-board` | 7, 10, 11 | `* * * * *` | Workflows, offline tumor board package tests only. No report dispatch. |
| 8 | [`wrangler.pro-reports.jsonc`](../../wrangler.pro-reports.jsonc) | `polaris-pro-reports-queue` | 8, 11 | `* * * * *` | Workflows, offline education and chart examples only. No report dispatch. |
| 9 | [`wrangler.pdf.jsonc`](../../wrangler.pdf.jsonc) | `polaris-report-pdf` | 1, 2, 5, 6, 7, 8, 10, 11 | — | Workflows, fixture guide PDF only. Ops retries pending starts. |
| 10 | [`wrangler.case-refresh.jsonc`](../../wrangler.case-refresh.jsonc) | `polaris-case-refresh` | 1, 4, 5, 6, 7, 9, 10, 11 | `* * * * *` | Guide replacement planning in Analysis and start repair in Ops. Other family planning stays in v1. |
| 11 | [`wrangler.jsonc`](../../wrangler.jsonc) | `polaris-analysis-orchestration-events` | 1, 5, 6, 7, 11 | `* * * * *` | Web, authentication, case reads and writes, room hints and simulated Stripe events. Ops repairs starts. |
| 12 | [`wrangler.payments.jsonc`](../../wrangler.payments.jsonc) | `polaris-payments` | 11, 15 | — | Excluded. V1 retains external reward deliveries and outstanding liabilities. |
| 13 | [`wrangler.notifications.jsonc`](../../wrangler.notifications.jsonc) | `polaris-notifications` | 11, 13 | `*/15 * * * *` | Ops, local receipts and visit reminders. V1 retains email submissions and reconciliation. |
| 14 | [`wrangler.gemini-proxy.jsonc`](../../wrangler.gemini-proxy.jsonc) | — | — | — | Disabled. V1 retains proxy authentication, path restrictions and timeouts. No v2 voice token service. |
| 15 | [`wrangler.payouts.jsonc`](../../wrangler.payouts.jsonc) | — | — | `*/30 * * * *` | Excluded. Keep pending payout schedules and settlement in v1. |
| 16 | [`wrangler.cohorts.jsonc`](../../wrangler.cohorts.jsonc) | — | — | `*/15 * * * *` | Excluded. Keep cohort matching and checkpoint repair in v1. |
| 17 | [`wrangler.exports.jsonc`](../../wrangler.exports.jsonc) | `polaris-campaign-exports` | 11, 17 | `* * * * *` | Excluded. Keep consent, campaign export and dispatch recovery in v1. |
| 18 | [`wrangler.cleanup.jsonc`](../../wrangler.cleanup.jsonc) | — | — | `0 2 * * *` | Ops, pending cleanup indicators. Only local erasure drills run. Keep scheduled orphan cleanup in v1. |
| 19 | [`wrangler.analytics.jsonc`](../../wrangler.analytics.jsonc) | — | — | `0 * * * *`, `*/30 * * * *`, `*/15 * * * *` | Ops, aggregate fixture health only. Keep hosted cost, queue, ingestion, streaming and smoke checks in v1. |

Each v1 environment above declares 14 primary queues. The base config has
11 dead-letter queues for rows 1–11. Staging has 12 because campaign
exports also declare one. Payment and notification consumers declare none.
Eleven base Workers run every minute. Only rows 1–3, 5–8, 10, 11 and 17
retain that schedule in staging. All other staging crons are empty.

[Web](../../wrangler.v2.jsonc) and [Workflows](../../wrangler.workflows.jsonc)
produce one separate notification queue. [Ops](../../wrangler.ops.jsonc)
owns its consumer and declares a separate dead-letter destination. Only
local development schedules repair every five minutes. Neither remote
config enables a schedule. No hosted queue or dead-letter drain was tested.

The v1 application can also call document, AI, guideline, Second Opinion and
Deep Search services directly. Both the document Workflow and its legacy
queue can own admitted work. A quiet queue cannot establish that these
services, HTTP handlers, Workflow instances or scheduled repairs are idle.

## Secret names and metrics

The [v1 manifest](../../config/env.manifest.json) assigns these names to
the numbered targets. An empty target list provides no push authority.
Keep every name in v1. The [v2 manifest](../../config/v2/env.manifest.json)
contains only two local Web fixture names and disables remote use.
Neither inventory establishes the presence or validity of deployed values.

| V1 secret name | Configured target IDs |
| --- | --- |
| `BETTER_AUTH_SECRET` | 11, 13 |
| `GOOGLE_CLIENT_ID` | 11, 13 |
| `GOOGLE_CLIENT_SECRET` | 11, 13 |
| `GEMINI_API_KEY` | 1, 2, 3, 4, 5, 6, 7, 8, 11, 13, 14 |
| `OPENAI_API_KEY` | 1, 2, 3, 4, 5, 6, 11, 13 |
| `LLM_CACHE_ENCRYPTION_KEYS` | 3, 6, 11, 13 |
| `ANALYTICS_API_TOKEN` | 19 |
| `CAMPAIGN_EXPORT_ENCRYPTION_KEY` | — |
| `API_AUTH_TOKEN` | 1, 5, 11 |
| `PROXY_API_TOKEN` | 14 |
| `PAYMENT_PROVIDER_API_KEY` | 12 |
| `STRIPE_SECRET_KEY` | 11 |
| `STRIPE_WEBHOOK_SECRET` | 11 |
| `BACKFILL_TOKEN` | — |
| `CLINICAL_REPROCESS_TOKEN` | — |

All rows except the Gemini proxy bind the v1 metrics dataset for their
environment. Retain those datasets and the analytics schedules with v1.
[Fixture counters](../../app/lib/v2/repair.server.ts) cover due work, late
handoffs, missing snapshots, outstanding writes, duplicate receipts and
guide ledger mismatches. Hosted provider cost and authorization failure
monitoring, observation thresholds and a recovery owner remain open.

Before any later retirement decision, compare this record with the actual
version inventory, active bindings, pending retries, open handoffs and
outstanding obligations. Record the responsible owner for each unresolved
item. Keep the [recovery rules](../operations/care-space-local.md) in force.
