# Architecture overview

Polaris is one React Router application and a graph of specialized Cloudflare
Workers deployed from a single pnpm workspace. D1 is the durable relational
system of record; R2 stores source files and large artifacts; Queues carry
asynchronous work; KV supports lightweight shared state; Analytics Engine and
Worker logs provide operational telemetry.

```mermaid
flowchart LR
  Browser[Browser] --> App[polaris-app\nReact Router SSR + API]
  App --> D1[(D1)]
  App --> R2[(R2)]
  App --> KV[(KV)]
  App --> Services[Service-bound Workers]
  App --> Queues[Cloudflare Queues]
  Queues --> Jobs[Job Workers]
  Jobs --> D1
  Jobs --> R2
  Jobs --> Providers[Gemini / registries / payment provider]
  Jobs --> PDF[PDF Worker]
  App --> Metrics[Analytics Engine]
  Monitors[Analytics monitors] --> Metrics
```

## Web application

`workers/app.ts` is the deployed main Worker entrypoint. It dispatches fetches
to the React Router request handler and records request metrics. Its scheduled
handler recovers stranded run-all dispatches and reconciles transitional job
payments; its queue handler processes condition-analysis orchestration events.

`app/routes.ts` defines the route tree. Route modules under `app/routes/`
contain loaders, actions, resource endpoints, and page UI. Server-side domain
logic belongs under `app/lib/services/` and focused `app/lib/` modules;
reusable UI and client behavior live under `app/components/` and `app/hooks/`.

The application is server-rendered by default. Vite builds the React Router
server bundle and Workers assets. The Cloudflare Vite plugin produces
`build/server/wrangler.json`, which is the config used to deploy the built app.

## Synchronous seams

The main app uses Cloudflare service bindings for low-latency calls to the
document, general AI, guideline, second-opinion, and Deep Search Workers. These
interfaces are internal and authenticated/validated by their target Workers.
Other external-style Worker fetch handlers primarily expose health or tightly
scoped operational interfaces.

Route loaders and actions access D1, R2, KV, and queue producers through the
Cloudflare load context. Server modules must not manufacture global binding
clients because tests and runtime environments supply those bindings.

## Asynchronous work

User-facing requests first persist enough state to make the requested work
recoverable, then enqueue a small message containing durable identifiers.
Consumers claim the current job, load authoritative inputs, perform work, and
write terminal or retryable state. Cloudflare Queues are treated as
at-least-once delivery:

- messages may be duplicated, delayed, or retried;
- consumers use idempotency keys, guarded status transitions, and leases;
- a queue acknowledgement is not the system of record; and
- scheduled sweepers recover persisted work that was never successfully
  enqueued or whose lease expired.

The shared runtime-v2 job model under `workers/shared/llm-jobs/` and
`app/lib/services/llm-jobs.server.ts` coordinates several analysis families.
The condition-analysis orchestration queue tracks dependencies between a
run-all parent and its child analyses.

## Clinical context and report lineage

Document extraction creates versioned insight records and can refresh a
Patient Snapshot. Analysis workers load a snapshot or explicit source
selection, write a report, and record the insight inputs used by the run.
`contextHash` identifies reusable snapshot context; it is not a substitute for
the exact `analysis_lineage` rows required for provenance and impact analysis.

Guideline, second-opinion, trial, Deep Search, and Molecular Tumor Board paths
can reuse eligible fresh context, but each report family owns its result and
quality rules. Manual insight edits use exact insight lineage to identify
potentially impacted analyses.

## Reliability model

D1 workflows in this repository do not use application-level transaction
wrappers or D1 `batch()`. Multi-statement and cross-product work is designed as
a recoverable state machine. The exception is not an application transaction:
credit ledger inserts can invoke a migration-managed SQLite trigger so wallet
validation and mutation happen in one D1 statement.

External calls use bounded retries, circuit breaking, public-safe errors, and
PHI-safe structured logging where implemented. Report and queue consumers must
write failure state before dropping terminal work.

## Security model

- Better Auth establishes identity and sessions.
- Route and service modules enforce role and patient-scoped access.
- Static bearer tokens protect selected Worker-to-Worker HTTP interfaces.
- Secrets are Wrangler secrets, never checked-in vars.
- PHI-bearing content is excluded from logs, metrics, and alert payloads.
- R2 object access flows through authorized application/Worker code rather
  than public buckets.
- Release approval, payment, provider, and PHI-processing gates are separate;
  satisfying one does not bypass another.

See [Data and storage](data-and-storage.md), [Worker topology](workers.md), and
[Configuration](../reference/configuration.md) for the concrete deployment
shape.
