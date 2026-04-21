# Polaris

Polaris is a Cloudflare-native healthcare platform for patient record
management, caregiver collaboration, and AI-assisted clinical workflows. The
repository combines a React Router web app with a set of specialized Workers
for document ingestion, report generation, messaging, payments, notifications,
and analytics.

> Terminology note: product copy may say "caregiver" or "caregivers", but many
> internal modules, database fields, and route names still use `caregiver*`
> identifiers. Follow the existing code patterns unless you are intentionally
> performing a broader migration.

## Platform overview

Polaris supports:

- document upload, extraction, and structured medical data capture
- patient and caregiver workspaces with secure messaging
- AI-driven tools such as guideline analysis, second opinion, deep search,
  trial matching, molecular tumor board, and pro reports
- background processing through Cloudflare Queues and dedicated worker services
- Cloudflare D1, R2, KV, Email, and Analytics Engine integrations

## Repository layout

- `app/`: React Router application code, route modules, loaders/actions, shared
  components, hooks, and styles
- `workers/`: Cloudflare Worker entrypoints and shared runtime utilities
- `tests/`: Vitest coverage for routes, services, workers, UI, and scripts
- `scripts/`: deployment, env, queue, i18n, perf, and admin helpers
- `config/`: environment manifest plus bundled NCCN guideline content
- `drizzle/`: D1 migration files
- `public/`: static assets and fonts
- `wrangler*.jsonc`: per-worker deployment and binding configuration

## Architecture at a glance

The main app worker is [`workers/app.ts`](./workers/app.ts). Supporting workers
handle focused workloads such as:

- `workers/doc/`: document parsing and extraction
- `workers/ai/`: shared AI task orchestration and caching
- `workers/guideline/`, `workers/second-opinion/`,
  `workers/deep-search/`, `workers/trial-matcher/`,
  `workers/molecular-tumor-board/`, `workers/pro-reports/`: specialty AI jobs
- `workers/pdf/`: PDF generation
- `workers/notifications/`, `workers/payments/`, `workers/payouts/`,
  `workers/exports/`, `workers/cohorts/`: operational/background workflows
- `workers/analytics/`: monitor workers that write telemetry to Analytics Engine

## Getting started

Commands in this repo assume `pnpm`.

### Prerequisites

- Node.js (current LTS recommended)
- `pnpm`
- Cloudflare Wrangler

### Local setup

```bash
pnpm install
pnpm env:generate
cp .dev.vars.example .dev.vars
pnpm env:check
pnpm typegen
pnpm db:apply
pnpm dev
```

Useful follow-ups:

- `pnpm start`: run `wrangler dev --test-scheduled`
- `pnpm db:seed`: apply local seed SQL
- `pnpm db:create-admin`: create a local admin account
- `pnpm env:push`: push secrets from `.dev.vars` to local/development workers
- `pnpm prepare`: install git hooks with Lefthook

## Common commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the React Router dev server |
| `pnpm start` | Run the Wrangler local runtime with scheduled handlers |
| `pnpm build` | Build the app for Cloudflare deployment |
| `pnpm preview` | Preview the production build locally |
| `pnpm typecheck` | Run strict TypeScript checks |
| `pnpm check` | Run Biome checks |
| `pnpm lint` | Run Biome checks plus TypeScript |
| `pnpm test` | Run the full Vitest suite |
| `pnpm test:coverage` | Run tests with coverage enabled |
| `pnpm queue:process` | Run the local queue processing harness |
| `pnpm queue:process-stuck` | Exercise stuck-document recovery flow |
| `pnpm env:check` | Validate `.dev.vars` against the manifest |
| `pnpm env:push` | Push secrets to development workers |
| `pnpm env:push:staging` | Push secrets to remote staging workers |
| `pnpm env:push:production` | Push secrets to remote production workers |
| `pnpm deploy` | Deploy the primary app worker |
| `pnpm deploy:all:staging` | Deploy all workers to staging |
| `pnpm deploy:all:production` | Deploy all workers to production |

For detailed operational commands, see
[`scripts/README.md`](./scripts/README.md).

## Testing and code quality

- Vitest is configured in `jsdom` mode and covers app routes, worker logic, and
  operational scripts. The repo currently contains 160 test files under
  `tests/`.
- Biome is the formatter and linter. The project uses 2-space indentation,
  double quotes, semicolons, and organized imports.
- TypeScript runs in `strict` mode with path aliases:
  `~/*` -> `app/*` and `@workers/*` -> `workers/*`.
- Pre-commit hooks run `pnpm check` and `pnpm typecheck`; commit messages are
  validated with Conventional Commits via `commitlint`.

## Deployment and environment notes

- Secrets are managed from `.dev.vars` and pushed to Cloudflare with the
  `env:push*` scripts. Do not commit real secrets.
- To push secrets to remote workers, update `.dev.vars`, run `pnpm env:check`,
  then use `pnpm env:push:staging` for staging or
  `pnpm env:push:production` for production.
- Typical remote rollout sequence:

```bash
pnpm env:check
pnpm env:push:staging
pnpm deploy:all:staging
```

- For production, replace the staging commands with
  `pnpm env:push:production` and `pnpm deploy:all:production`.
- Worker bindings and generated runtime types are coupled. After changing
  `wrangler*.jsonc` files or bindings, run `pnpm typegen`.
- The repo includes separate Wrangler configs for app, service, analytics, and
  queue workers. Use the `deploy:all*` scripts when you need the full platform
  deployed in dependency order.

## Contributing

Start with [`AGENTS.md`](./AGENTS.md) for repo-specific contributor guidance.
Keep changes scoped, add or update tests for behavior changes, and prefer
existing file naming and route conventions over introducing new patterns.
