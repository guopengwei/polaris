# Worker topology

The repository contains 23 Wrangler deployment targets. `wrangler*.jsonc` is
authoritative for names, entrypoints, bindings, queues, cron schedules, and
environment overrides. `scripts/deploy-all-workers.mjs` is authoritative for
deployment order.

## Application and workload Workers

| Config | Entrypoint | Role | Trigger/interface |
| --- | --- | --- | --- |
| `wrangler.jsonc` | `workers/app.ts` | React Router SSR, APIs, orchestration | HTTP, 5-minute cron, orchestration queue; five service bindings |
| `wrangler.doc.jsonc` | `workers/doc/index.ts` | document ingestion, extraction, recovery, snapshot refresh | document queue, 5-minute sweeper, internal fetch |
| `wrangler.ai.jsonc` | `workers/ai/index.ts` | shared AI tasks and clinical summaries | AI queue, 5-minute sweeper, internal fetch |
| `wrangler.guideline.jsonc` | `workers/guideline/index.ts` | guideline analysis and recommendations | guideline queue, 5-minute sweeper, internal fetch |
| `wrangler.second-opinion.jsonc` | `workers/second-opinion/index.ts` | second-opinion reports | queue, 5-minute sweeper, internal fetch |
| `wrangler.deep-search.jsonc` | `workers/deep-search/index.ts` | grounded multi-round research reports | queue, internal fetch |
| `wrangler.trials.jsonc` | `workers/trial-matcher/index.ts` | trial discovery, assessment, and publication | queue, 5-minute sweeper |
| `wrangler.molecular-tumor-board.jsonc` | `workers/molecular-tumor-board/index.ts` | source-selected MTB reports | queue, 5-minute sweeper |
| `wrangler.pro-reports.jsonc` | `workers/pro-reports/index.ts` | patient education and HIS/EMR drafts | queue |
| `wrangler.pdf.jsonc` | `workers/pdf/index.ts` | report PDF rendering and storage | PDF queue |
| `wrangler.notifications.jsonc` | `workers/notifications/index.ts` | reminders and report email delivery | queue, 15-minute cron |
| `wrangler.exports.jsonc` | `workers/exports/index.ts` | consented campaign export bundles | queue |
| `wrangler.payments.jsonc` | `workers/payments/index.ts` | external reward/payment batch delivery | queue |
| `wrangler.payouts.jsonc` | `workers/payouts/index.ts` | schedules pending payout work | 30-minute cron, payment producer |
| `wrangler.cohorts.jsonc` | `workers/cohorts/index.ts` | campaign cohort matching | daily cron, operational fetch |
| `wrangler.cleanup.jsonc` | `workers/cleanup/index.ts` | expiry and orphan cleanup | daily cron |
| `wrangler.gemini-proxy.jsonc` | `workers/gemini-proxy/index.ts` | restricted Gemini Live/API proxy | authenticated HTTP/custom route |

The main app has service bindings named `DOC_SERVICE`, `AI_SERVICE`,
`GUIDELINE_SERVICE`, `SECOND_OPINION_SERVICE`, and `DEEP_SEARCH_SERVICE`.
Production and staging bind them to environment-specific Worker names.

## Analytics targets

`wrangler.analytics.jsonc` is the canonical merged dispatcher. It runs cost
checks hourly, document-ingestion checks every 15 minutes, and queue,
streaming, and smoke checks every 30 minutes. Its HTTP handler exposes scoped
manual checks.

Five legacy overlap configs remain deployable:

- `wrangler.analytics-cost.jsonc`
- `wrangler.analytics-doc-ingestion.jsonc`
- `wrangler.analytics-queue.jsonc`
- `wrangler.analytics-smoke.jsonc`
- `wrangler.analytics-stream.jsonc`

They duplicate the merged schedules in production and exist only for the
analytics cutover/rollback window. Staging disables every analytics cron. Do
not add new monitor behavior only to a legacy target.

## Shared Worker modules

`workers/shared/` holds cross-worker interfaces for bindings, database access,
queue envelopes, errors, retry policy, logging, metrics, redaction, language
guardrails, report output, grounded evidence, lineage, snapshots, and LLM job
runtime behavior. A workload Worker owns its clinical orchestration and result
contract; shared modules own only behavior that is genuinely common across
multiple adapters.

## Queue topology

The app produces work for documents, AI, notifications, payments, Deep Search,
guidelines, second opinion, trials, exports, MTB, pro reports, analysis
orchestration, and stale guideline PDF repair. Analysis Workers may also
produce PDF jobs and orchestration events. Several consumers can enqueue a
continuation on their own queue. Exact queue names and retry/dead-letter
settings are environment-specific and live in the matching Wrangler config.
