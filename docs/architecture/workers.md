# Worker topology

The v1 release contains 19 Wrangler deployment targets. `wrangler*.jsonc` is
authoritative for names, entrypoints, bindings, queues, cron schedules, and
environment overrides. `scripts/deploy-all-workers.mjs` is authoritative for
deployment order.

The separate [v2 Care Space rehearsal](../operations/care-space-local.md)
uses three additional configs. They are excluded from the v1 topology below.
`wrangler.workflows.jsonc` owns ingestion, excerpt guides and PDF rendering.
`wrangler.v2.jsonc` owns the web shell and SQLite-backed CareCaseRoom.
`wrangler.ops.jsonc` owns the fixture queue consumer and scheduled repair.
The v2 graph has its own D1, R2, notification queue and dead-letter name
per environment. V1 stays on `polaris.dpath.ai`. The [v2 Web deployment](../operations/deployment.md#care-space-v2)
uses `neopolaris.dpath.ai` in production and a separate Workers.dev origin in
staging. Hosted profiles are password-protected shared demos.
The [continuity review](../validation/care-space-continuity-2026-12-17.md)
maps each existing writer, queue producer, schedule and secret name to the
work that remains in v1 or has an isolated fixture counterpart.

## Application and workload Workers

| Config | Entrypoint | Role | Trigger/interface |
| --- | --- | --- | --- |
| `wrangler.jsonc` | `workers/app.ts` | React Router SSR, APIs, orchestration | HTTP, 1-minute recovery cron, orchestration queue; five service bindings |
| `wrangler.doc.jsonc` | `workers/doc/entrypoint.ts` | document ingestion, guarded extraction publication, recovery, pending document snapshot refresh | document Workflow, document queue, 1-minute sweeper, internal fetch |
| `wrangler.ai.jsonc` | `workers/ai/index.ts` | shared AI tasks and clinical summaries | AI queue, 1-minute dispatch recovery/stuck-job sweep, internal fetch |
| `wrangler.guideline.jsonc` | `workers/guideline/index.ts` | guideline analysis and recommendations | guideline queue, 1-minute dispatch recovery/stuck-job sweep, internal fetch |
| `wrangler.second-opinion.jsonc` | `workers/second-opinion/index.ts` | second-opinion reports | queue, 1-minute dispatch recovery/stuck-job sweep, internal fetch |
| `wrangler.deep-search.jsonc` | `workers/deep-search/index.ts` | grounded multi-round research reports | queue, 1-minute dispatch recovery/stuck-job sweep, internal fetch |
| `wrangler.trials.jsonc` | `workers/trial-matcher/index.ts` | trial discovery, assessment, and publication | queue, 1-minute dispatch recovery/stuck-job sweep |
| `wrangler.molecular-tumor-board.jsonc` | `workers/molecular-tumor-board/index.ts` | source-selected MTB reports | queue, 1-minute dispatch recovery/stuck-job sweep |
| `wrangler.pro-reports.jsonc` | `workers/pro-reports/index.ts` | patient education and HIS/EMR drafts | queue, 1-minute dispatch recovery/stuck-job sweep |
| `wrangler.pdf.jsonc` | `workers/pdf/index.ts` | report PDF rendering and storage | PDF queue |
| `wrangler.case-refresh.jsonc` | `workers/case-refresh/index.ts` | resumable case planning, Worker-wide admission, currentness, terminal reconciliation, and dirty snapshot recovery | Case Refresh queue, 1-minute reconciler |
| `wrangler.notifications.jsonc` | `workers/notifications/index.ts` | reminders and report email delivery | queue, 15-minute cron |
| `wrangler.exports.jsonc` | `workers/exports/index.ts` | consented campaign export bundles | queue, 1-minute dispatch recovery |
| `wrangler.payments.jsonc` | `workers/payments/index.ts` | external reward/payment batch delivery | queue |
| `wrangler.payouts.jsonc` | `workers/payouts/index.ts` | schedules pending payout work | 30-minute cron, payment producer |
| `wrangler.cohorts.jsonc` | `workers/cohorts/index.ts` | campaign cohort matching | 15-minute cron, up to four checkpointed pages per tick, operational fetch |
| `wrangler.cleanup.jsonc` | `workers/cleanup/index.ts` | expiry and orphan cleanup | daily cron |
| `wrangler.gemini-proxy.jsonc` | `workers/gemini-proxy/index.ts` | restricted Gemini Live/API proxy | authenticated HTTP/custom route |

The main app has service bindings named `DOC_SERVICE`, `AI_SERVICE`,
`GUIDELINE_SERVICE`, `SECOND_OPINION_SERVICE`, and `DEEP_SEARCH_SERVICE`.
Production and staging bind them to environment-specific Worker names.

The Guideline and Second Opinion Workers retain authenticated synchronous HTTP
generation interfaces as well as queue and cron handlers. Pausing queue delivery
alone does not disable these writers. Schema changes that remove a writer's
conflict target require the coordinated cutover described in
[Clinical pipeline rollout](../operations/clinical-pipeline-audit-rollout.md).

## Analytics target

`wrangler.analytics.jsonc` is the sole analytics deployment and schedule
owner. It runs cost checks hourly, document-ingestion checks every 15 minutes,
and queue, streaming, and smoke checks every 30 minutes. Its HTTP handler
returns 404, and public Worker and preview URLs are disabled. Staging disables
every analytics cron.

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

Document ingestion delivers batches of up to five messages in production and
staging. The document Worker processes those messages concurrently using its
existing `DOC_WORKER_CONCURRENCY` limit, and acknowledges or retries each
message independently. Cloudflare Queues can deliver a smaller batch when its
batch timeout expires before five messages are available.

Snapshot recovery has two owners with distinct inputs. The document cron repairs
completed processing jobs whose snapshot-refresh stage is pending. The Case
Refresh cron scans durable dirty patient heads in batches of at most 50, then
reconciles snapshot drift. Manual profile, fact and task changes therefore do
not depend on another document job to refresh current context. See
[Clinical evidence and Patient Snapshots](clinical-evidence.md).

## Clinical generation boundaries

Each analysis Worker owns the evidence and completeness checks required before
its artifact is published. Patient records, guideline text, prior machine
analyses and external research retain separate source identities. Guideline and
Second Opinion executions own immutable result IDs; a cache lookup does not
permit overwriting a completed generation. MTB retries consume the same pinned
source package. Patient Education requires its governed record-excerpt and
completion contract before storage or PDF enqueue.

See [Clinical analysis contracts](clinical-analysis-contracts.md) for per-family
budgets, source bindings, citation checks, unknown states, completion policies
and the differences between production and staging grounding flags. The
[PDF runbook](../operations/report-pdf.md) covers the shared renderer, full font
assets, actual-runtime validation and versioned presentation derivatives.

New document uploads can pin the `DocumentIngestionWorkflow` class in the document Worker. The app binds the same Workflow using its environment-specific script name. D1 owns the accepted job, payment eligibility, capacity reservation, current generation and publication state. Workflow parameters contain a job ID and generation. Stage text is stored under the patient and document's R2 prefix. The legacy document queue and its processing lease remain in use for previously admitted work. See [document Workflow operations](../operations/runtime.md#document-workflow-admission-and-recovery).

### Email authority and request metrics

The notification queue wakes an existing D1 outbox entry. It cannot create one.
Only the report producer records the approved recipient, requester, workspace
grant, report revision and R2 object identity. The consumer checks the current
distribution policy and grant after loading the bytes and submits only on a
guarded lease transition. Keep the notification Worker's analysis-version
switches aligned with the app. Older, unverifiable report or task entries are
cancelled; request a new delivery through the app if still needed.

Immediate and scheduled template mail use one dispatcher. A missing provider
acknowledgement stays in `submitting` until reconciled, never automatically
resent. Task email contains a generic authenticated dashboard link. Each tick
admits at most 25 new urgent and 25 other upcoming task occurrences, excluding
durable keys before applying each limit. It can catch up while a task is still
due; this is not an unlimited throughput guarantee. Changes in grant, verified
address, preferences, due time, completion or deletion suppress stale notices.

HTTP request metrics use fixed route labels and a constant fallback in both
structured and JSON dimensions. This applies to new events only; historical
telemetry requires a separate authorized retention review.
