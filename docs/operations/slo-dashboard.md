# Polaris SLO Dashboard

These instructions provision the production observability dashboard that tracks the service-level objectives defined in Phase 6. The dashboard targets Cloudflare Analytics Engine and visualises the same metrics emitted by `@workers/shared/metrics`.

---

## Import Steps
- Copy `docs/operations/dashboards/polaris-slo.jsonc` and paste it into the Cloudflare Dashboards import dialog (`Analytics → Dashboards → Import from JSON`).
- Update the dataset binding to match the provisioned Analytics Engine dataset (`METRICS` in `wrangler*.jsonc`). The default template uses `${POLARIS_METRICS_DATASET}` as a placeholder—replace it with the actual dataset name (e.g. `polaris_metrics_prod`).
- Save the dashboard and set the default time range to `Last 24 hours` for SLO evaluation parity with automated monitors.

> **Tip:** Keep a second copy for staging (`polaris_slo_staging`) by re-importing the template with staging dataset values.

---

## Panels Included
- **API Availability (Minutes good / bad)** – 99.5% SLO computed from `http.request_total` and `http.error_total` for the API worker.
- **Document & AI Queue Latency** – P95 queue time for document ingestion and AI aggregation messages, derived from `queue.enqueue_duration_ms`.
- **Gemini Spend Tracker** – Rolling cost window compared against the alert threshold (`analytics.cost_window` metric). Mirrors the cost-monitor scheduled worker.
- **Payments Batch Throughput** – Number of batches processed and failure counts (`payments.batch_created`, `payments.batch_processed`).
- **Notifications Cadence** – Reminder deliveries vs. backlogged items (`notifications.delivery_total` vs `notifications.delivery_failed`).
- **Worker Error Heatmap** – Aggregated error counts per worker scope to enable rapid regression triage.

Each panel links to the relevant runbook section in `docs/phase6-observability.md` so operators can jump directly to remediation steps.

---

## Maintenance Checklist
- Regenerate the dashboard JSON whenever new metrics are introduced. Commit updates alongside the code change that adds the new metric.
- Review SLO targets quarterly; adjust thresholds in both the dashboard JSON and `workers/analytics/*.ts` monitors.
- When cloning dashboards across environments, keep naming consistent (`polaris_slo_<env>`) to simplify automation.
