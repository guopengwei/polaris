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
  Jobs --> Metrics
  Metrics --> Analytics[polaris-analytics\nscheduled monitors]
  Analytics --> Alerts[PHI-safe alerts]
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

Patient-scoped routes and resources use one capability seam rather than
re-reading caregiver roles independently. Its serializable result combines
actor mode, effective access, Manage confirmation, professional eligibility,
capabilities, relationship provenance, and billing ownership. See
[Patient-workspace access](patient-workspace-access.md).

Reports and the caregiver Queue are read models over existing durable rows.
They are assembled by route loaders through server services and do not own a
new endpoint or persistence layer. The Reports index normalizes five immutable
artifact families; Queue filters and globally sorts before pagination and
returns page-independent metrics. See
[Report and Queue read models](report-and-queue-read-models.md).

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

Canonical LLM jobs make queue delivery explicit. A queued generation records a
dispatch generation, pending time, enqueue acknowledgement, attempt count, and
safe dispatch error. Each owning Worker retries unacknowledged dispatches every
minute; consumers confirm receipt while claiming and reject messages from an
older dispatch generation. The longer stuck-job sweeper remains responsible for
messages that were enqueued but never claimed and for expired processing leases.

The shared runtime-v2 job model under `workers/shared/llm-jobs/` and
`app/lib/services/llm-jobs.server.ts` coordinates several analysis families.
The condition-analysis orchestration queue tracks dependencies between a
run-all parent and its child analyses.

New release-aware work crosses the Case Refresh interface and uses `llm_jobs`
as its sole execution state. `polaris-case-refresh` owns planning, weighted
admission, dependency progression, artifact provenance, Clinical Review Tasks,
and the `patient_analysis_state` projection. The runtime switches through one
durable release activation pointer after history backfill; persisted v1/v2 work
continues through retained compatibility adapters. The original cutover's
seven-day soak is a historical release requirement, not evidence that the soak
is still running or that compatibility code has been removed.
Weighted admission is global per Worker across active and compatibility release
cohorts; release identity never creates an additional capacity allowance.

Terminal canonical jobs are immutable. When a user explicitly retries a
failed Molecular Tumor Board run whose canonical job is terminal, the
application creates a replacement task/report/job identity rather than
reopening historical state. The original payment outcome and failure remain
auditable.

## Clinical context and report lineage

Document extraction publishes source revisions under guarded ownership.
Corrections remain excluded until validated or explicitly confirmed; removing
a document archives its current evidence while retaining historical sources.
Clinical mutations atomically mark the patient head dirty. The shared reader
and bounded Case Refresh reconciliation rebuild context and publish only
against the revision they read. Canonical snapshot identity is shared across
localized views, and withdrawing the last fact publishes an empty context.
See [Clinical evidence and Patient Snapshots](clinical-evidence.md).

Analysis workers consume a pinned snapshot or explicit immutable source package,
write an execution-owned report, and record the insight inputs used by the run.
`contextHash` identifies reusable snapshot context; it is not a substitute for
the exact source manifest or `analysis_lineage` rows required for provenance
and impact analysis. Guideline and Second Opinion cache lookups can find prior
results, and each new execution owns its result. Second Opinion evaluates the
diagnosis and treatment plan in its pinned records against current studies
retrieved with Gemini Google Search.

Guideline, second-opinion, trial, Deep Search, and Molecular Tumor Board paths
can reuse eligible fresh context, but each report family owns its result and
quality rules. Manual insight edits use exact insight lineage to identify
potentially impacted analyses.
Evidence budgets, claim/source validation, unknown values and incomplete-output
handling are specified in [Clinical analysis contracts](clinical-analysis-contracts.md).

The Reports index is discovery and status presentation, not another report
engine. Pending and failed rows remain family status; only completed rows enter
chronological history. Existing deep routes, report immutability, Translated
Derivatives, payment outcomes, and provenance remain owned by their family
services.

## Reliability model

D1 workflows in this repository do not use application-level transaction
wrappers or D1 `batch()`. Multi-statement and cross-product work is designed as
a recoverable state machine. The exception is not an application transaction:
credit ledger inserts can invoke a migration-managed SQLite trigger so wallet
validation and mutation happen in one D1 statement.

External calls use bounded retries, circuit breaking, public-safe errors, and
PHI-safe structured logging where implemented. Report and queue consumers must
write failure state before dropping terminal work.

Bounded concurrency is part of the request reliability contract. In
particular, Molecular Tumor Board source discovery processes three documents
at a time because each document can open two R2 artifact reads. This keeps the
route below the six simultaneous outgoing-connection boundary even for
patients with many ready documents.

Provider responses that become persisted clinical artifacts have two separate
boundaries. Tool-enabled Gemini requests supply an explicit JSON response schema
to constrain generation, and the owning Worker validates the returned value
again before persistence. Raw provider output, prompts, and report bodies are
not written to job errors, metrics, alerts, or dead letters. Structural failures
use PHI-safe codes that identify the failed boundary without copying content.

Guideline recommendation generation distinguishes three outcomes:

- a valid recommendation set completes and can unblock dependent analyses;
- an explicit valid empty set completes as the cacheable, snapshot- and
  language-bound `guideline_recommendation_not_applicable` outcome, is
  refunded, and is acknowledged without creating a dead letter; and
- provider, incomplete, unparseable, or structurally invalid output remains a
  retryable failure until the job budget is exhausted.

Second-opinion generation uses the same schema-then-validation boundary.
Truncated and invalid responses remain retryable and persist a safe
`second_opinion_output_invalid:<category>` marker with the public-safe error.
No report is published from a partial value.

Run-all v2 classifies child outcomes centrally as completed, not applicable,
failed, or dependency unavailable. A valid empty recommendation records `prerequisite_not_applicable` for the dependent Guideline Analysis. Second Opinion, trial matching and the eligible Molecular Tumor Board continue from the pinned Patient Snapshot. The parent
completes when all runnable analyses complete and all remaining skips are
expected. Legacy v1 retains the historical `no_recommendations` failure for
compatibility work. A rejected duplicate start on that legacy path returns
`active_run_exists` without creating a second durable run.

## Security model

- Better Auth establishes identity and sessions.
- Route and service modules enforce role and patient-scoped capabilities;
  missing relationships resolve as 404 and missing capabilities as 403.
- Static bearer tokens protect selected Worker-to-Worker HTTP interfaces.
- Secrets are Wrangler secrets, never checked-in vars.
- PHI-bearing content is excluded from logs, metrics, and alert payloads.
- R2 object access flows through authorized application/Worker code rather
  than public buckets.
- Release approval, payment, provider, and PHI-processing gates are separate;
  satisfying one does not bypass another.

See [Data and storage](data-and-storage.md), [Worker topology](workers.md), and
[Configuration](../reference/configuration.md) for the concrete deployment
shape. The stable page hierarchy is documented in
[Routes and navigation](../reference/routes-and-navigation.md).
