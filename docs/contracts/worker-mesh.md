# Worker Mesh – Phase 3 Architecture

## Scope
- Reinstate the four-core worker topology (app, API, document, AI) inside the modern Cloudflare template.
- Replace ad-hoc per-worker utilities with typed primitives under `@workers/shared/*`.
- Centralise runtime bindings, logging, error handling, and queue orchestration to remove config drift.

## Worker Responsibilities
- **App Worker** – React Router entry point. Delegates authenticated mutations to the API worker via service bindings while serving SSR/UI.
- **API Worker** – Public HTTP surface for patient, document, and assistant features. Owns queue scheduling, creates `document_processing_jobs`, and ensures contract-tested routes under `/v1/*`.
- **Document Worker** – Streams document payloads from R2, validates checksums, chunks content, persists enriched insights, and emits follow-up AI tasks with chunk manifests.
- **AI Worker** – Consumes AI aggregation jobs, executes the Gemini adapter with circuit breaker + encrypted caching, persists summaries, and marks tasks complete.
- **Notifications Worker** – Cron-triggered worker that evaluates reminder schedules, writes `reminder_deliveries`, and emits per-channel reminder queue messages for downstream delivery adapters.

## Shared Runtime Modules
- `@workers/shared/bindings` – single registry for kv/db/r2 queues/service bindings.
- `@workers/shared/context` – request context builder (request/trace IDs, scoped loggers).
- `@workers/shared/logger` – structured console wrapper with child loggers per scope.
- `@workers/shared/http` – JSON/problemdetail helpers + CORS utilities.
- `@workers/shared/middleware` – composable error + metrics middleware chain.
- `@workers/shared/queues` – zod-validated message factories for document, AI, and reminder queues.
- `@workers/shared/metrics` – lightweight Analytics Engine client used by middleware/queues to emit structured events into the `METRICS` dataset.
- `@workers/shared/router` – tiny typed router with dynamic params + wildcard support.

## Queue Topology Decisions
- Consolidate legacy queues into:
  1. `polaris-documents` – document ingestion & enrichment tasks (batch size 10, retry 30s back-off).
  2. `polaris-ai-tasks` – AI summarisation and assistant aggregation, triggered by document worker and API chat actions.
  3. `polaris-notifications` – reminder fan-out queue populated by the notifications worker cron (batch size 25 lookahead, retry 60s).
- Data export/payment queues deferred pending Phase 4 review.
- Metrics hooks surface enqueue latency + retry counts via shared logger until analytics pipeline restored.

## Contract Highlights
- `/v1/documents` (POST) – accepts metadata pointer, stores records, enqueues doc processing.
- `/v1/documents/:id` (GET) – returns document status, latest job, and insight snapshot.
- `/v1/assistant/aggregate` (POST) – schedules contextual AI aggregation with idempotency support.
- `/health` – present on all workers with queue + DB readiness data (notifications worker additionally returns queue binding readiness and the next reminder run timestamp).

## Implementation Notes
- Service bindings exposed via `wrangler.jsonc` (`API_SERVICE`, `DOC_SERVICE`, `AI_SERVICE`).
- Queue wiring defined in `wrangler.api.jsonc`, `wrangler.doc.jsonc`, `wrangler.ai.jsonc`, and `wrangler.notifications.jsonc`.
- Every worker binds `METRICS` to a shared Analytics Engine dataset (`polaris-metrics` placeholder). Local tests stub the dataset via `tests/utils/test-env.ts`.
- Contract coverage enforced by `tests/worker.pipeline.test.ts` exercising the end-to-end queue roundtrip.
