# Runtime Topology

This document maps the deployed workers, queues, service bindings, and major
runtime dependencies defined by the `wrangler*.jsonc` files.

## Main App And Service Workers

| Runtime | Entry | Trigger | Main purpose |
| --- | --- | --- | --- |
| `polaris-app` | `workers/app.ts` | HTTP | Primary React Router application and route actions/loaders |
| `polaris-api` | `workers/api/index.ts` | HTTP/service binding | Internal API surface and queue producers |
| `polaris-doc` | `workers/doc/index.ts` | Queue consumer | Document extraction and document-related follow-on jobs |
| `polaris-ai` | `workers/ai/index.ts` | Queue consumer + cron | Shared AI task orchestration and sweepers |
| `polaris-guideline` | `workers/guideline/index.ts` | Queue consumer + cron | Guideline analysis and recommendation jobs |
| `polaris-second-opinion` | `workers/second-opinion/index.ts` | Queue consumer + cron | Second opinion generation and retries |
| `polaris-deep-search` | `workers/deep-search/index.ts` | Queue consumer | Multi-round deep research and citation generation |
| `polaris-trial-matcher` | `workers/trial-matcher/index.ts` | Queue consumer | Trial search and matching |
| `polaris-molecular-tumor-board` | `workers/molecular-tumor-board/index.ts` | Queue consumer + cron | MTB report generation and stale-job sweeping |
| `polaris-pro-reports` | `workers/pro-reports/index.ts` | Queue consumer | Specialized report generation |
| `polaris-pdf` | `workers/pdf/index.ts` | Queue consumer | PDF rendering and storage |

## Operational Workers

| Runtime | Entry | Trigger | Main purpose |
| --- | --- | --- | --- |
| `polaris-notifications` | `workers/notifications/index.ts` | Queue consumer + cron | Notification fanout and email processing |
| `polaris-payments` | `workers/payments/index.ts` | Queue consumer | External payment processing |
| `polaris-payouts` | `workers/payouts/index.ts` | Cron + payment queue producer | Payout batch automation |
| `polaris-campaign-exports` | `workers/exports/index.ts` | Queue consumer | Data export generation and delivery |
| `polaris-cohort-matcher` | `workers/cohorts/index.ts` | Cron | Cohort and campaign-related background work |
| `polaris-cleanup` | `workers/cleanup/index.ts` | Cron | Data cleanup / stale state maintenance |
| `polaris-gemini-proxy` | `workers/gemini-proxy/index.ts` | HTTP | Proxy entrypoint for Gemini access patterns |

## Analytics And Monitoring Workers

| Runtime | Entry | Trigger | Main purpose |
| --- | --- | --- | --- |
| `polaris-analytics-cost` | `workers/analytics/cost-monitor.ts` | Cron | Cost anomaly detection |
| `polaris-analytics-doc-ingestion` | `workers/analytics/doc-ingestion-monitor.ts` | Cron | Document pipeline health |
| `polaris-analytics-queue-reliability` | `workers/analytics/queue-reliability-monitor.ts` | Cron | Queue failure and retry monitoring |
| `polaris-analytics-smoke` | `workers/analytics/smoke-monitor.ts` | Cron | End-to-end smoke signal checks |
| `polaris-analytics-streaming` | `workers/analytics/streaming-monitor.ts` | Cron | Streaming volume/duration alerting |

## Queue Map

The queue contracts are centralized in `workers/shared/queues.ts`.

| Queue | Producer examples | Consumer |
| --- | --- | --- |
| `polaris-documents` | app/api routes, document storage services | `workers/doc/index.ts` |
| `polaris-ai-tasks` | app services, doc worker | `workers/ai/index.ts` |
| `polaris-guideline` | guideline services and worker | `workers/guideline/index.ts` |
| `polaris-second-opinion` | second opinion services and worker | `workers/second-opinion/index.ts` |
| `polaris-deep-search-tasks` | deep search trigger service | `workers/deep-search/index.ts` |
| `polaris-trial-matching` | trial matching services | `workers/trial-matcher/index.ts` |
| `polaris-molecular-tumor-board` | MTB services | `workers/molecular-tumor-board/index.ts` |
| `polaris-pro-reports-queue` | pro report services | `workers/pro-reports/index.ts` |
| `polaris-report-pdf` | report-producing workers | `workers/pdf/index.ts` |
| `polaris-notifications` | messaging/notification services | `workers/notifications/index.ts` |
| `polaris-payments` | billing and payout services | `workers/payments/index.ts` |
| `polaris-campaign-exports` | admin export flows | `workers/exports/index.ts` |

## Service Binding Topology

The main app worker binds to service workers for focused functionality. The
bindings are declared in `wrangler.jsonc`.

| Binding | Target service |
| --- | --- |
| `API_SERVICE` | `polaris-api` |
| `DOC_SERVICE` | `polaris-doc` |
| `AI_SERVICE` | `polaris-ai` |
| `GUIDELINE_SERVICE` | `polaris-guideline` |
| `SECOND_OPINION_SERVICE` | `polaris-second-opinion` |
| `DEEP_SEARCH_SERVICE` | `polaris-deep-search` |

## Shared Infrastructure

Most runtimes depend on the same core Cloudflare resources:

- `DB`: D1 database
- `R2`: binary/document/report storage
- `APP_KV`: lightweight storage for auth and cache-like needs
- `METRICS`: Analytics Engine dataset
- `EMAIL`: email delivery binding where configured

## Scheduled Maintenance

Multiple workers own sweeper or cron responsibilities:

- AI worker every 5 minutes
- guideline worker every 5 minutes
- second opinion worker every 10 minutes
- notifications every 15 minutes
- payouts every 30 minutes
- cleanup daily
- analytics workers every 15 to 60 minutes depending on monitor type

## Runtime Conventions

Observed platform patterns:

- each major AI/report domain gets a dedicated worker
- queue messages are strongly shaped and validated
- long-running tasks write status rows to D1 rather than holding request state
- report-producing workers often enqueue PDF follow-up work
- scheduled sweepers compensate for queue delay, retries, or stale job state

## Coupling Hotspots

Areas where changes require cross-file coordination:

- `wrangler*.jsonc` plus `workers/shared/bindings.ts`
- queue schemas plus producer/consumer implementations
- AI feature routes plus polling routes plus worker job tables
- report types plus PDF templates plus email/report delivery code
- environment manifest plus secret push/deploy scripts
