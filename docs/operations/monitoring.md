# Monitoring & Observability

Polaris uses Cloudflare Analytics Engine (`polaris_metrics`) and worker logs
for operational observability.

## Where metrics come from

- Request metrics (`http.request`) are emitted by worker middleware.
- Queue lifecycle metrics (`queue.job`) are emitted by queue consumers.
- Feature metrics (for example `doc.gemini_extraction`, `gemini.call`) are
  emitted by domain workers/routes.
- Monitor workers emit rollups:
  - `analytics.cost_window`
  - `analytics.streaming_window`
  - `analytics.doc_ingestion_window`
  - `analytics.queue_reliability_window`

See `docs/operations/metrics-catalog.md` for the full event contract,
column mapping, and ownership.

## Alerting signals

Current Analytics Engine monitor alerts focus on:

- estimated infra spend crossing cost threshold
- streaming payload/duration threshold breaches
- document ingestion failure-rate breaches
- queue reliability failure/retry-pressure breaches
- analytics SQL parser/query failures from monitor workers

Queue reliability and request error-rate dashboards should use
`queue.job` and `http.request` events grouped by `blob6` status and
`blob7` primary entity. For queue metrics, `failed` includes both retryable
and terminal execution failures; use `double2` (attempts) to segment retries.

## Error reporting

Application code reports critical exceptions with
`reportError(message, error, context?)`.

- Source: `app/lib/utils/error-reporting.server.ts`
- Context is scrubbed with `redactForLogging` before logging.
- Metrics also sanitize error text before writing to Analytics Engine.

## Staging verification checklist

Run this checklist after analytics monitor deployments in staging.

1. **Deploy analytics workers + secrets**
   - `pnpm deploy:all:staging`
   - `pnpm env:push:staging`
2. **Trigger monitor workers manually**
   - `pnpm wrangler dev --config wrangler.analytics-cost.jsonc --env staging`
   - `pnpm wrangler dev --config wrangler.analytics-queue.jsonc --env staging`
   - call `/` on each local dev endpoint and verify `ok: true`
3. **Verify cost-source emitters are live**
   - confirm recent `db.query` and `r2.operation` events exist (last 15m)
   - confirm `analytics.cost_window` has non-zero component values when load exists
4. **Verify alert paths**
   - temporarily set a low threshold (for staging) and confirm alert payload
   - ensure parser/syntax failures produce `analytics.query_syntax_error`
5. **Revert threshold overrides**
   - restore normal staging thresholds after verification

## Non-production smoke probe

Synthetic smoke monitor writes `analytics.synthetic_smoke` and immediately runs
a verification SQL query in non-production environments.

- default behavior: enabled outside production, no empty-result alert
- optional alert: set `ANALYTICS_SMOKE_ALERT_ON_EMPTY=true`
- production default: `ANALYTICS_SMOKE_ENABLED=false`
- analytics monitor wrangler configs include `staging` and `development`
  overrides for cost, streaming, doc-ingestion, queue, and smoke workers

Manual smoke monitor validation:

```bash
pnpm wrangler dev --config wrangler.analytics-smoke.jsonc --env development
curl http://127.0.0.1:8787/
```
