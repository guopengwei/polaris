# Worker topology

The repository contains 19 Wrangler deployment targets. `wrangler*.jsonc` is
authoritative for names, entrypoints, bindings, queues, cron schedules, and
environment overrides. `scripts/deploy-all-workers.mjs` is authoritative for
deployment order.

## Application and workload Workers

| Config | Entrypoint | Role | Trigger/interface |
| --- | --- | --- | --- |
| `wrangler.jsonc` | `workers/app.ts` | React Router SSR, APIs, orchestration | HTTP, 1-minute recovery cron, orchestration queue; five service bindings |
| `wrangler.doc.jsonc` | `workers/doc/index.ts` | document ingestion, extraction, recovery, snapshot refresh | document queue, 1-minute sweeper, internal fetch |
| `wrangler.ai.jsonc` | `workers/ai/index.ts` | shared AI tasks and clinical summaries | AI queue, 1-minute dispatch recovery/stuck-job sweep, internal fetch |
| `wrangler.guideline.jsonc` | `workers/guideline/index.ts` | guideline analysis and recommendations | guideline queue, 1-minute dispatch recovery/stuck-job sweep, internal fetch |
| `wrangler.second-opinion.jsonc` | `workers/second-opinion/index.ts` | second-opinion reports | queue, 1-minute dispatch recovery/stuck-job sweep, internal fetch |
| `wrangler.deep-search.jsonc` | `workers/deep-search/index.ts` | grounded multi-round research reports | queue, 1-minute dispatch recovery/stuck-job sweep, internal fetch |
| `wrangler.trials.jsonc` | `workers/trial-matcher/index.ts` | trial discovery, assessment, and publication | queue, 1-minute dispatch recovery/stuck-job sweep |
| `wrangler.molecular-tumor-board.jsonc` | `workers/molecular-tumor-board/index.ts` | source-selected MTB reports | queue, 1-minute dispatch recovery/stuck-job sweep |
| `wrangler.pro-reports.jsonc` | `workers/pro-reports/index.ts` | patient education and HIS/EMR drafts | queue, 1-minute dispatch recovery/stuck-job sweep |
| `wrangler.pdf.jsonc` | `workers/pdf/index.ts` | report PDF rendering and storage | PDF queue |
| `wrangler.case-refresh.jsonc` | `workers/case-refresh/index.ts` | release-aware case planning, Worker-wide admission, currentness, and revision-aware terminal reconciliation | Case Refresh queue, 1-minute reconciler |
| `wrangler.notifications.jsonc` | `workers/notifications/index.ts` | reminders and report email delivery | queue, 15-minute cron |
| `wrangler.exports.jsonc` | `workers/exports/index.ts` | consented campaign export bundles | queue, 1-minute dispatch recovery |
| `wrangler.payments.jsonc` | `workers/payments/index.ts` | external reward/payment batch delivery | queue |
| `wrangler.payouts.jsonc` | `workers/payouts/index.ts` | schedules pending payout work | 30-minute cron, payment producer |
| `wrangler.cohorts.jsonc` | `workers/cohorts/index.ts` | campaign cohort matching | daily cron, operational fetch |
| `wrangler.cleanup.jsonc` | `workers/cleanup/index.ts` | expiry and orphan cleanup | daily cron |
| `wrangler.gemini-proxy.jsonc` | `workers/gemini-proxy/index.ts` | restricted Gemini Live/API proxy | authenticated HTTP/custom route |

The main app has service bindings named `DOC_SERVICE`, `AI_SERVICE`,
`GUIDELINE_SERVICE`, `SECOND_OPINION_SERVICE`, and `DEEP_SEARCH_SERVICE`.
Production and staging bind them to environment-specific Worker names.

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

## Clinical generation boundaries

Guideline and Second Opinion evidence packets keep the patient snapshot,
reference guideline, and prior machine analysis separately identified. The
shared packet builder no longer silently clips each source at 16,000 characters.
Sources exceeding the total packet budget produce a visible omission marker;
these generation paths stop before model invocation when evidence is incomplete.
Guideline assessed scalars and rows require report-path bindings, exact source
excerpts, and registered guideline headings. Unbound scalar content is replaced
with an insufficient-evidence state. Hereditary classification has an explicit
`not_assessed` value; missing legacy values never default to sporadic.

Second Opinion's record pass has no search tool. External research uses its
separate validated collection pass. Its manifest assigns provenance only to
validated field bindings, rather than attributing every model statement to both
patient and guideline inputs. Research briefs preserve structured field paths,
array associations, variants, numeric values, units, polarity, and timing;
identifier-bearing or oversized free text fails closed rather than becoming an
underspecified vocabulary query.

Patient education currently produces a partial record-excerpt discussion aid
requiring clinician review. Structured section entries must quote supplied
snapshot text exactly. It does not generate medication administration advice or
invent plans, contacts, or appointments, and search is disabled. Provider output
must finish successfully before storage or PDF enqueue. Reusable artifacts carry
the education contract version, snapshot identity, completion state, and review
status; legacy unvalidated fragments are regenerated.
