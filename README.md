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
- operator-approved runtime activation for clinical-document AI processing,
  Patient Assistant AI, research exports, Molecular Tumor Board generation,
  patient education, and source-bound HIS/EMR draft exports
- background processing through Cloudflare Queues and dedicated worker services
- idempotent document uploads, guarded document status transitions, and
  scheduled recovery for jobs that are persisted but not yet enqueued
- R2-backed document text artifacts with lazy full-text reads in the UI
- analysis lineage and cross-worker clinical-context reuse for completed
  guideline, second opinion, trial-matching, deep-search, and molecular tumor
  board runs
- Cloudflare D1, R2, KV, Email, and Analytics Engine integrations

## Documentation

Detailed product and technical documentation can be found in the `docs/` directory:

- **[Product Requirements Document (PRD)](./docs/PRD.md):** Target audience, core features, and clinical intelligence mechanisms.
- **[Technical Design Document (TDD)](./docs/TDD.md):** Architecture, Cloudflare Workers infrastructure, database schema, and queue processing.
- **[Trial Candidate Assessment replacement](./docs/trial-candidate-assessment.md):** Active owner-authorized oncology trial discovery with versioned evidence, Review Tiers, portfolio, monitoring, and rollback contracts.
- **[Clinical Trial Results Experience](./docs/clinical-trial-results-experience.md):** Shared ranked results, legacy fallback, export semantics, staging activation, acceptance, and rollback.

### Runbooks

For detailed operational procedures, refer to the runbooks:
- **[Deployment Runbook](./docs/runbooks/DEPLOYMENT.md):** Staging and production deployments.
- **[Database Management Runbook](./docs/runbooks/DATABASE.md):** D1 migrations, database seeding, and admin creation.
- **[Operations Runbook](./docs/runbooks/OPERATIONS.md):** Queue management, document recovery, artifact backfill, environment variables, and performance testing.

## Repository layout

- `app/`: React Router application code, route modules, loaders/actions, shared
  components, hooks, and styles
- `workers/`: Cloudflare Worker entrypoints and shared runtime utilities
- `tests/`: Vitest coverage for routes, services, workers, UI, and scripts
- `scripts/`: deployment, env, queue, i18n, perf, admin helpers, and document date provenance audit/backfill tools
- `docs/`: product, technical, and operational documentation (PRD, TDD, Runbooks)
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
- `workers/analytics/`: merged analytics monitor dispatcher plus monitor
  modules for cost, queue reliability, smoke, streaming, and document ingestion

## Document processing model

AI inference defaults to `gemini-3.7-flash` across interactive, document,
analysis, report, and live-dictation workloads. Model identifiers remain
internal operational metadata and are not rendered in frontend report views.

Document uploads write durable D1 state before queue delivery and use a
patient-scoped idempotency key to make client retries safe. D1 transactions are
not assumed in this repo; multi-step document workflows are designed around
recoverable single-statement writes, guarded status updates, and the document
worker's scheduled stranded-enqueue sweep.

Original files and large extracted text/markdown artifacts live in R2. D1 keeps
metadata, summaries, highlights, artifact references, and legacy fallback text
for rows that have not been backfilled. Document detail pages fetch metadata and
latest job state by default, then load full markdown only when the full-text tab
is opened.

Downstream analyses are keyed by `contextHash`. The `analysis_lineage` table
records which `document_insights` rows fed completed analysis runs, and shared
worker helpers can reuse fresh guideline summaries or trial matches instead of
re-deriving the same clinical context in every prompt. Deep search also uses a
fresh same-language guideline summary to skip the redundant broad scan and run
focused deep dive plus validation rounds. Molecular tumor board reports record
lineage against the prompt-selected pathology and genomics insight rows using
the report input hash as a provenance grouping key, not as a reusable patient
snapshot. Successful latest-document extraction automatically refreshes the
patient snapshot; extraction approval is optional provenance and does not gate
analysis access. Explore reminds users to compare AI-extracted information with
the original record before using an analysis. Manual markdown review edits
return grouped impacted analysis runs
based on the exact edited insight id so downstream screens can selectively
refresh or warn without treating every analysis as stale.

## Getting started

Commands in this repo assume `pnpm`.
`pnpm-lock.yaml` is the canonical lockfile; do not regenerate or commit
`package-lock.json`.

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

### Enhanced analysis reports

Guideline analysis, second opinion, trial matching, deep search, and molecular
tumor board reports support a versioned V2 manifest and a shared accessible
report workspace. All five engines and their runtime-v2 paths are checked in as
active; each release value must remain exactly `"true"`:

- `ANALYSIS_REPORT_V2_GUIDELINE`
- `ANALYSIS_REPORT_V2_SECOND_OPINION`
- `ANALYSIS_REPORT_V2_TRIAL_MATCHER`
- `ANALYSIS_REPORT_V2_DEEP_SEARCH`
- `ANALYSIS_REPORT_V2_MTB`

They were activated in that dependency order. Existing release approvals, model
configuration, authorization, payment, and PHI-processing gates remain
independent and fail closed. Legacy output is not adapted into the enhanced
viewer; eligible authorized users can request one auditable zero-credit rerun.
See [Operations](./docs/runbooks/OPERATIONS.md#enhanced-analysis-report-rollout)
for rollout and rollback checks.

### Trial Candidate Assessment replacement

The evidence-first oncology Trial Candidate Assessment is active for
authenticated, patient-scoped audiences under explicit owner authorization. It
uses categorical Review Tiers, complete candidate accounting, immutable Patient
Snapshot and Registry Version evidence, and one canonical presentation across
authorized audiences. The legacy score-first path remains available for
rollback, and the replacement remains screening support rather than a claim of
clinical validation or enrollment eligibility.
See the [replacement architecture and operator procedure](./docs/trial-candidate-assessment.md).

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

*For operational commands (deployments, environment variables, database, queues), please refer to the [Runbooks](./docs/runbooks/).*

## Testing and code quality

- Vitest is configured in `jsdom` mode and covers app routes, worker logic, and
  operational scripts. The repo currently contains more than 230 test files
  under `tests/`.
- Biome is the formatter and linter. The project uses 2-space indentation,
  double quotes, semicolons, and organized imports.
- TypeScript runs in `strict` mode with path aliases:
  `~/*` -> `app/*` and `@workers/*` -> `workers/*`.
- Pre-commit hooks run `pnpm check` and `pnpm typecheck`; commit messages are
  validated with Conventional Commits via `commitlint`.

## Contributing

Start with [`AGENTS.md`](./AGENTS.md) for repo-specific contributor guidance.
Keep changes scoped, add or update tests for behavior changes, and prefer
existing file naming and route conventions over introducing new patterns.
ehavior changes, and prefer
existing file naming and route conventions over introducing new patterns.
