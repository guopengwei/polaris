# Analytics Engine Metrics Catalog

Polaris writes operational metrics to Cloudflare Analytics Engine dataset
`polaris_metrics`.

This catalog documents the schema contract used by
`workers/shared/metrics.ts` and the high-value events used for dashboards and
alerts.

## Data point contract (schema v2)

All events use one index and stable blob/double slots:

- `index1`: `<scope>:<metric>` (example: `api:http.request`)
- `blob1`: trace id (if present)
- `blob2`: request id (if present)
- `blob3`: sanitized error text (if present)
- `blob4`: JSON-encoded dimensions map
- `blob5`: JSON-encoded values map
- `blob6`: normalized status or result label
- `blob7`: primary entity (route template, queue name, feature)
- `blob8`: secondary entity (HTTP method, job type, model)
- `double1..N`: family-specific numeric fields (see catalog below)

### Cardinality and privacy controls

- HTTP paths are normalized before write (`/patients/123` ->
  `/patients/:id`).
- Dynamic identifiers in route segments (UUID, long numeric, ULID,
  mixed alphanumeric ids) are replaced with `:id`.
- Error text is sanitized before write:
  - email -> `[redacted-email]`
  - UUID -> `[redacted-id]`
  - long mixed token -> `[redacted-token]`
  - long number -> `[redacted-number]`

## Event catalog

| Metric | Emitted by | `blob6` | `blob7` | `blob8` | `double1..N` | Owner | Alert / dashboard use |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `http.request` | all request workers | HTTP status code | normalized route path | method | `double1=durationMs`, `double2=statusCode` | Platform | latency/error by route and method |
| `queue.job` | queue consumers (AI, doc, notifications, trial, pro-reports, etc.) | queue status (`queued`, `processing`, `succeeded`, `failed`) | queue name | job type | `double1=durationMs`, `double2=attempts` | Platform + owning team | queue reliability/SLO views (`failed` includes retryable + terminal failures) |
| `db.query` | app + workers database access wrappers | query status | operation (`run`,`all`,`first`,`raw`,`batch`,`exec`) | _unused_ | `double1=count`, `double2=durationMs` | Platform | D1 volume/cost trend and latency slices |
| `r2.operation` | app + workers R2 access wrappers | operation status | operation (`get`,`put`,`delete`,`head`,`list`,...) | _unused_ | `double1=count`, `double2=durationMs` | Platform | R2 volume/cost trend and latency slices |
| `gemini.call` | app chat API | optional status | feature | model | `double1=requestTokens`, `double2=responseTokens` | AI Platform | LLM usage + cost model inputs |
| `streaming.operation` | app chat API | operation status | feature | provider | `double1=durationMs`, `double2=sizeBytes` | AI Platform | streaming payload and latency thresholds |
| `doc.gemini_extraction` | doc worker | extraction status (`success`, `manual_review`, `failed`) | strategy | extraction method | `double1=latencyMs`, `double2=sizeBytes` | Document Pipeline | ingestion quality trend |
| `analytics.cost_window` | analytics cost monitor | optional status | window hours | _unused_ | `double1=totalUsd`, `double2=geminiUsd`, `double3=workerUsd`, `double4=d1Usd`, `double5=r2Usd` | Platform | spend threshold alerting |
| `analytics.streaming_window` | analytics streaming monitor | optional status | window hours | _unused_ | `double1=maxDurationMs`, `double2=maxBytes`, `double3=byteLimit`, `double4=durationLimit` | Platform | ingestion breach alerting |
| `analytics.doc_ingestion_window` | analytics doc monitor | optional status | window hours | threshold | `double1=totalCount`, `double2=failureCount`, `double3=manualReviewCount`, `double4=failureRate` | Document Pipeline | failure-rate threshold alerting |
| `analytics.queue_reliability_window` | analytics queue monitor | optional status | window hours | threshold | `double1=totalCount`, `double2=failureCount`, `double3=successCount`, `double4=failureRate`, `double5=avgAttempts`, `double6=maxAttemptsSeen` | Platform | queue reliability and retry-pressure alerting |
| `analytics.synthetic_smoke` | analytics smoke probe (non-production) | probe status | worker | environment | `double1=count` | Platform | verifies write + query path health in non-prod |
| `language.ai.resolution` | app language observability | effective source | feature | effective language | `double1=hasStoredPreference(0/1)` | Platform | fallback/translation behavior trend |
| `language.guardrail.triggered` | guideline, deep-search, second-opinion, MTB | `triggered` | worker | expected language | `double1=count` | AI Platform | guardrail trigger volume |
| `language.guardrail.corrected` | guideline, deep-search, second-opinion, MTB | `corrected` | worker | expected language | `double1=durationMs` | AI Platform | translation correction latency |
| `language.guardrail.failed` | guideline, deep-search, second-opinion, MTB | `failed` | worker | expected language | `double1=count` | AI Platform | guardrail failure volume |
| `report.quality` | molecular tumor board | stage (`initial`/`regenerated`/`selected`) | worker | validity (`yes`/`no`) | `double1=wordCount`, `double2=inlineCitationCount`, `double3=referenceCount`, `double4=sectionCoverage`, `double5=requiredSections`, `double6=missingSections`, `double7=underDepthSections`, `double8=retryUsed(0/1)` | MTB Team | quality acceptance trend |
| `report.quality.retry_failed` | molecular tumor board | `retry_failed` | worker | _unused_ | `double1=count` | MTB Team | regeneration failure alerting |
| `notifications.reminder_scheduling` | notifications worker | scheduling status | `reminder_scheduling` | _unused_ | `double1=processedSchedules`, `double2=queuedDeliveries`, `double3=disabledSchedules` | Notifications | scheduler throughput and backpressure |
| `notifications.todo_reminders` | notifications worker | run status | `todo_reminders` | _unused_ | `double1=durationMs` | Notifications | todo reminder execution SLI |
| `notifications.email_notifications` | notifications worker | run status | `email_notifications` | _unused_ | `double1=durationMs` | Notifications | email processor execution SLI |
| `notifications.scheduled_run` | notifications worker | run status (`completed` default) | `scheduled_run` | _unused_ | `double1=durationMs` | Notifications | scheduled run duration trend |
| `payments.batch_created` | api, payouts workers | `created` | processor | source (`manual`/`automation`) | `double1=itemCount` | Payments | payout batch throughput |
| `payments.batch_processed` | payments worker | processor status (`submitted`/`reconciled`) | processor | _unused_ | `double1=itemCount` | Payments | payout processor throughput |
| `campaign_export.completed` | exports worker | `completed` | campaign id | _unused_ | `double1=recordCount` | Campaign Ops | export completion volume |
| `campaign_export.canceled` | exports worker | `canceled` | campaign id | _unused_ | `double1=count` | Campaign Ops | consent-revoked cancel trend |
| `cohort.matches.refresh` | cohorts worker | `refresh` | worker | _unused_ | `double1=campaigns`, `double2=matches`, `double3=inserted`, `double4=removed` | Cohorts | cohort matcher quality and drift |

## Querying tips

- Use `endsWith(index1, ':metric.name')` to aggregate across scopes.
- Use `_sample_interval` for counts/sums (`SUM(_sample_interval)`).
- Prefer `blob6`/`blob7`/`blob8` for common filters before JSON parsing
  `blob4`/`blob5`.
- Use `endsWith(index1, ':db.query')` and `endsWith(index1, ':r2.operation')`
  for infra cost source trending by operation/status.
- Non-production smoke checks can enable empty-result alerting with
  `ANALYTICS_SMOKE_ALERT_ON_EMPTY=true`.
