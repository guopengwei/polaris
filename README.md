# Polaris Web Platform

Polaris delivers patient- and caregiver-facing workflows on Cloudflare Workers with a React Router front end. The repo pairs a multi-worker edge stack (notifications, payments, analytics) with a D1-backed API and Drizzle migrations.

## Recent Updates

**Caregiver Model Refactor (Nov 2025)**: Transitioned from clinician-centric to caregiver-first model with:
- Patient-caregiver relationships with invitation workflow
- Secure messaging between patients and caregivers
- Role-aware AI assistant with appropriate personas
- Comprehensive access controls and authorization guards

See [REFACTOR_SUMMARY.md](./REFACTOR_SUMMARY.md) for complete implementation details.

## Repository Layout
- `app/`: Route modules, loaders, UI components, and co-located assets.
  - `app/routes/dashboard/`: Patient and caregiver dashboards, including messaging and patient management.
  - `app/components/caregiver/`: Caregiver-specific UI components (sidebar, layouts).
  - `app/components/patient/`: Patient-specific UI components and workspace.
- `app/lib/`: Shared server helpers (auth, database, bindings) plus `database/schema.ts`.
  - `app/lib/services/`: Business logic (caregiver-access, messaging, assistant-workspace).
  - `app/lib/guards/`: Authorization guards for role-based access control.
  - `app/lib/assistant/`: AI assistant prompts and role-aware templates.
- `workers/`: Worker entrypoints; cross-worker utilities reside in `workers/shared/` with bindings defined in `workers/shared/bindings.ts`.
- `drizzle/`: SQL migrations generated via `drizzle-kit`; seed data under `app/lib/database/`.
- `tests/`: Vitest specs, including caregiver access, messaging, and assistant role awareness tests.
- `docs/`: Operational guides (`docs/operations/local-development.md`, `cloudflare-deployment.md`, etc.).
- `.github/workflows/`: CI pipelines for lint, typecheck, and tests.

## User Roles

Polaris supports three user roles:
- **Patient**: Manages personal health data, invites caregivers, uses AI assistant
- **Caregiver**: Monitors patient health data (with permission), secure messaging, role-aware AI assistant
- **Admin**: Platform administration and user management

## Getting Started
1. Install prerequisites (Node ≥ 18.19, pnpm ≥ 9, Wrangler CLI ≥ 4.42).
2. `pnpm install --frozen-lockfile`
3. Generate env artifacts: `pnpm env:generate && cp .dev.vars.example .dev.vars && pnpm env:check`.
4. Copy worker bindings and regenerate types: `cp wrangler.jsonc.example wrangler.jsonc && pnpm typegen`.
5. Apply database migrations: `pnpm db:push` (includes caregiver and messaging tables).
6. Start local dev with `pnpm dev` (React Router dev server + Workers dev).

## Key Scripts
- `pnpm dev`: React Router dev server with Workers runtime.
- `pnpm build`: Production bundle for Workers deployment.
- `pnpm lint` / `pnpm lint:fix`: Biome + TypeScript checks (fix also formats).
- `pnpm test`, `pnpm test:watch`, `pnpm test:coverage`: Vitest runs with optional coverage.
- `pnpm loadtest`: Stress the ingestion pipeline (see `docs/operations/load-test.md`).
- `pnpm deploy`: Build and deploy the primary worker (bindings must exist).
- `pnpm db:*`: Drizzle migration, apply, and seeding helpers.

## Development Workflow
Follow Biome defaults (2-space indent, double quotes) and kebab-case route files. Always access Cloudflare resources through `@workers/shared/bindings`; add new bindings there and rerun `pnpm typegen`. Install Lefthook with `pnpm prepare` so pre-commit hooks run `pnpm check` and `pnpm typecheck`. Use `~/*` and `@workers/*` aliases for shared imports.

## Testing & Quality
Vitest with jsdom backs component/loader tests; mirror production paths with `*.test.ts(x)`. Run `pnpm vitest run tests/reminders.integration.test.ts` when touching reminders queues. Payments worker expectations live in `tests/payments.worker.test.ts`. Ensure `pnpm lint` and `pnpm test` both succeed before pushing; add coverage output for larger refactors.

## Deployment & Ops
Bindings live in `config/env.manifest.json` and `workers/shared/bindings.ts`; keep `.dev.vars` synced via `pnpm env:generate`. Queue/dataset names (e.g., `polaris-notifications`, `polaris-metrics`) must align across `wrangler.*.jsonc` files. Use `pnpm env:push -- --env <environment>` to rotate secrets, and follow the playbooks in `docs/operations/` (local development, deployment, rollback, SLO dashboards) for environment-specific steps.
