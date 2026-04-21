# Polaris Documentation System

This `docs/` tree is organized by audience and decision horizon so people can
find the right level of detail quickly.

- `architecture/`: what exists in the platform today
- `design/`: why the product, workflows, and interfaces are shaped this way
- `manuals/roles/`: task-oriented guidance for each product role
- `runbooks/`: operational procedures for engineers and operators
- `review/`: point-in-time review notes and current risks

## Codebase Snapshot

This documentation set was built from a repo review on 2026-04-21 using the
current source tree, route inventory, worker configs, schema, scripts, and
tests.

- `146` route modules under `app/routes`
- `213` React components under `app/components`
- `176` app/library modules under `app/lib`
- `95` worker files under `workers`
- `160` test files under `tests`
- `27` migration and metadata files under `drizzle`

## Reading Guide

Start here based on your role:

- New engineer: read
  [`architecture/system-overview.md`](./architecture/system-overview.md),
  [`architecture/runtime-topology.md`](./architecture/runtime-topology.md), and
  [`runbooks/local-development.md`](./runbooks/local-development.md)
- Product or design lead: read
  [`design/product-experience-design.md`](./design/product-experience-design.md)
  and
  [`design/ai-and-report-experience-design.md`](./design/ai-and-report-experience-design.md)
- Support or care operations: read the relevant role manual under
  [`manuals/roles/`](./manuals/roles/)
- Platform operator: read
  [`runbooks/deployment-and-env.md`](./runbooks/deployment-and-env.md),
  [`runbooks/queue-and-ai-operations.md`](./runbooks/queue-and-ai-operations.md),
  and
  [`runbooks/incidents-and-observability.md`](./runbooks/incidents-and-observability.md)
- Reviewer or maintainer: read
  [`review/codebase-review-2026-04.md`](./review/codebase-review-2026-04.md)

## Documentation Contract

These docs are intended to stay aligned with the codebase.

- Architecture docs should name concrete files, workers, queues, and tables.
- Design docs should explain intent, tradeoffs, and role-specific UX patterns.
- Role manuals should be written as step-by-step operating guides.
- Runbooks should include trigger conditions, prerequisites, execution steps,
  and verification steps.
- Review docs are snapshots, not permanent truth. Replace or revise them as the
  code evolves.

## Source Of Truth Files

These files anchor most of the documentation:

- `workers/app.ts`
- `workers/shared/bindings.ts`
- `app/lib/database/schema.ts`
- `app/lib/constants/roles.ts`
- `app/lib/auth/auth.server.ts`
- `app/routes/**`
- `workers/**`
- `wrangler*.jsonc`
- `scripts/README.md`

## Maintenance Rules

Update the corresponding doc whenever you change one of the following:

- New route family or navigation pattern: update the relevant design and role
  manual
- New worker, queue, or service binding: update runtime topology and runbooks
- New domain table or major schema change: update the data/domain model doc
- New operational command or deploy path: update the relevant runbook
- New role capability or permission model: update the role manuals and review
  any access-control notes
