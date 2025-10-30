# Phase 6 – Observability, Analytics & Payments Architecture

## Objectives
- Restore end-to-end telemetry so every worker emits structured events into a shared Analytics Engine dataset.
- Provide proactive spend and pipeline alerting through scheduled monitors.
- Reinstate the automated payments queue so reward batches can be reconciled without manual intervention.
- Keep configuration declarative, leveraging existing env tooling (`config/env.manifest.json`, `scripts/env/*`).

## Metrics & Logging
- **Dataset binding:** add `METRICS` (Cloudflare Analytics Engine dataset) to every worker config. Events fall back to console logging when the binding is absent (e.g. local dev).
- **Shared helper:** introduce `@workers/shared/metrics.ts` exposing:
  - `recordMetric(scope, name, dimensions, values)` for explicit instrumentation.
  - `withMetrics(logger)` helper that wraps execution contexts (HTTP, queue, cron) to automatically record duration, status, and error counts.
  - Internally uses a unified envelope:
    ```ts
    type PolarisMetric = {
      readonly scope: "api" | "doc" | "ai" | "notifications" | "payments" | "app";
      readonly name: string;              // e.g. http.request, queue.process
      readonly ts: number;                // epoch millis
      readonly dims?: Record<string, string | number | boolean>;
      readonly values?: Record<string, number>;
    };
    ```
- **Instrumentation touchpoints:**
  - API/Doc/AI/Notifications workers wrap `fetch/queue/scheduled` exports to capture request counts, latency percentiles, and error surface.
  - Database helper (`workers/shared/database.ts`) exports `withDbMetrics` to record query counts + duration.
  - Queue helpers publish `queue.enqueue` metrics (drain size, retry counts).
- **Trace correlation:** reuse existing request/trace IDs from `@workers/shared/context`. Metrics helper includes `traceId` when present to allow join with logs.

## Alerts & Monitors
- **Alert dispatcher:** revive `@workers/shared/alerts.ts` using env `ALERTS_WEBHOOK_URL` (Slack/Teams). Provide `notify({ severity, message, context })`.
- **Cost monitor worker:** port legacy cost analytics into new worker `workers/analytics/cost-monitor.ts`:
  - Scheduled every hour (`crons: ["0 * * * *"]`).
  - Uses `ANALYTICS_ACCOUNT_ID` + `ANALYTICS_API_TOKEN` to query the dataset.
  - Configurable rates via env (`COST_RATE_*`, `COST_ALERT_THRESHOLD_USD`, `COST_WINDOW_HOURS`).
  - Publishes warning alerts and writes summary metric `analytics.cost_window`.
- **Streaming monitor worker:** monitors ingestion stalls and queue backlogs:
  - Requires `STREAMING_ALERT_MAX_BYTES`, `STREAMING_ALERT_MAX_DURATION_MS`.
  - Alerts Triage channel and logs to metrics dataset.
- Both monitors share a tiny `createAnalyticsClient` helper to reduce boilerplate.
- **SLO dashboards:** import `docs/operations/dashboards/polaris-slo.jsonc` through the Cloudflare Analytics UI to visualise SLO burn rates. Refer to `docs/operations/slo-dashboard.md` for import instructions and panel descriptions.
- **Operational playbooks:** load testing, security review, rollback, and the go/no-go checklist live under `docs/operations/`. Runbooks should be reviewed during each release rehearsal.

## Payments Worker
- **Queue:** provision `polaris-payments` with bindings
  - `PAYMENT_QUEUE` (producer in API/export workers) and consumer binding in new `wrangler.payments.jsonc`.
- **Env:** extend manifest with:
  - `PAYMENT_PROVIDER_KEY`, `PAYMENT_PROVIDER_BASE_URL`, `AMAZON_GIFT_CARD_SKU`.
  - Optional `PAYMENT_WEBHOOK_SECRET` (future reconciliation).
- **Worker responsibilities:**
  - Validate configuration at start (`validatePaymentEnv` using zod).
  - For each `PaymentReconciliationMessage`, fetch batch + items, call `PaymentService` adapter, write back outcome to `payment_batches/payment_batch_items`, and emit `payments.batch_processed` metric.
  - On provider failure, retry with exponential backoff (max 5 attempts) and alert on final failure.
  - Expose `/health` returning queue backlog + latest batch status.
- **API/export integration:** when a payment batch is created the API worker enqueues `PaymentReconciliationMessage`. Similar path for data export worker when rewarding campaigns.

## Configuration Updates
- `config/env.manifest.json`: add all new env keys (metric dataset binding appears in `wrangler*.jsonc` but no value needed). Secrets flagged under `secrets`.
- `scripts/env/generate.mjs` & `env/check.mjs`: automatically include new vars.
- `worker-configuration.d.ts`: surface `METRICS`, `ALERTS_WEBHOOK_URL`, analytics credentials, and payment configuration for local type safety.
- `AGENTS.md`: document the new observability expectations and commands (`pnpm metrics:tail` TBD, monitors, payment worker deploy).

## Testing Strategy
- **Unit:** mock Analytics dataset via in-memory adapter (extend `tests/utils/test-env.ts`).
- **Integration:** add vitest specs covering metric recording (assert dataset stub calls), cost monitor calculations, and payment worker happy path + retry path with fake provider.
- **Smoke:** CLI commands for ops (`pnpm workers:deploy payments`, `wrangler tail --worker polaris-api --metrics`) to validate instrumentation after deploy.
