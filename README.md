# Polaris

Polaris is a Cloudflare-native healthcare collaboration and clinical decision
support application. The repository contains a server-rendered React Router
web app and specialized Workers for document ingestion, AI-assisted clinical
workflows, reports, notifications, payments, research operations, and runtime
monitoring.

Polaris supports clinical review; it does not diagnose, confirm trial
eligibility, or replace qualified clinical judgment.

## Documentation

Start with the [documentation index](docs/README.md). The main paths are:

- [Product overview](docs/product/overview.md)
- [Architecture overview](docs/architecture/overview.md)
- [Clinical evidence and Patient Snapshots](docs/architecture/clinical-evidence.md)
- [Clinical analysis contracts](docs/architecture/clinical-analysis-contracts.md)
- [Worker topology](docs/architecture/workers.md)
- [Local development](docs/development/local-development.md)
- [Deployment](docs/operations/deployment.md)
- [Runtime operations](docs/operations/runtime.md)
- [Configuration reference](docs/reference/configuration.md)
- [Domain glossary](CONTEXT.md)

Dated files under `docs/superpowers/` are delivery history, not descriptions of
the current system.

## NeoPolaris Care Space v2

The v2 app uses its own Workers and D1 migration history. For a local
walkthrough, follow the [synthetic rehearsal](docs/operations/care-space-local.md)
and choose Mei. Use sample data only. The [patient guide](docs/product/insights.md)
explains how Records, Labs, Timeline, Clinical Trials and Record Assistant
use accepted excerpts. Live search and Gemini are disabled in local fixtures.

Run `pnpm v2:check` for the v2 suites. See the
[verification notes](docs/validation/v2-insights-local-2026-12-19.md)
for browser checks, migration 0062 and the limits of local testing.

## Quick start

These commands start Polaris v1. For v2, use the rehearsal above.

```bash
pnpm install
pnpm env:generate
cp .dev.vars.example .dev.vars
# Replace placeholders in .dev.vars.
pnpm env:check
pnpm typegen
pnpm db:apply
pnpm db:seed
pnpm dev
```

Use `pnpm start` for the Wrangler local runtime with scheduled handlers. See
[Local development](docs/development/local-development.md) for the complete
setup and command guide.

## Architecture at a glance

`workers/app.ts` is the main Cloudflare Worker. It serves React Router SSR,
route actions/loaders, resource APIs, scheduled work, and analysis
orchestration. The app persists relational state in D1, stores source and large
generated artifacts in R2, publishes long-running work to Cloudflare Queues,
and calls five internal Workers through service bindings.

Specialized Workers own document processing, general AI tasks, guideline
analysis, second opinion, Deep Search, trial assessment, Molecular Tumor Board,
professional reports, PDFs, notifications, research exports, payments,
scheduled maintenance, and analytics. The 19 deployment targets and their
interfaces are listed in [Worker topology](docs/architecture/workers.md).

Asynchronous work is durable-first and retryable. A request records its job and
payment/input state before queue delivery; consumers use idempotency and guarded
claims; scheduled sweepers recover stranded work. D1 workflows do not assume
application-level multi-statement transactions.

## Repository layout

```text
app/                 React Router routes, UI, and server modules
workers/             Cloudflare Worker entrypoints and shared runtime modules
tests/               Vitest suites and mocks
drizzle/             D1 SQL migrations
scripts/             deployment, environment, audit, and repair tooling
config/              environment manifest and bundled guideline content
public/               static assets
docs/                 current documentation, evidence, and delivery history
wrangler*.jsonc       Worker deployment and binding configuration
```

## Verification

```bash
pnpm lint
pnpm test
pnpm build
```

Use focused tests while developing and run the broader gate before handoff. See
[Testing and quality](docs/development/testing-and-quality.md).

## Deployment

```bash
pnpm deploy:all:dry-run
pnpm deploy:all:staging
pnpm deploy:all:production
```

These commands affect different remote scopes and are not interchangeable.
Migrations, secrets, release approvals, and post-deploy checks must be handled
in the documented order. Follow the [deployment runbook](docs/operations/deployment.md).
The [clinical pipeline release record](docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records the October 14, 2026 staging and production rollout, including migrations
0090–0092, immutable versions, fonts and verification limits.
