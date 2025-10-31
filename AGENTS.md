# Repository Guidelines

## Project Structure
- `app/` contains all React Router routes, loaders, and UI components. Co-locate route-specific assets with their route.
- `app/lib/` holds shared server helpers (auth, database, runtime configuration).
- `workers/` defines Cloudflare Worker entrypoints and shared runtime utilities. Cross-worker primitives live under `workers/shared/`.
- `workers/notifications/` owns reminder scheduling and delivery queue handling; it relies on shared context + queue helpers under `@workers/shared/*`.
- `workers/shared/bindings.ts` is the single source of truth for Cloudflare bindings (D1, KV, R2, etc.). Add new resources here before referencing them in any worker or server module.
- `drizzle/` stores SQL migrations generated via `drizzle-kit`; runtime schema is exposed from `app/lib/database/schema.ts`.
- `.github/workflows/` houses CI pipelines (lint, typecheck, tests). Update them whenever tooling commands change.

## Tooling & Commands
- Install dependencies with `pnpm install --frozen-lockfile`.
- Generate Worker and route types before typechecking: `cp wrangler.jsonc.example wrangler.jsonc && pnpm typegen`.
- Lint and typecheck via `pnpm lint` (Biome + TypeScript). Use `pnpm lint:fix` for safe auto-fixes and formatting.
- Run tests with `pnpm test` or `pnpm test:watch`; coverage is available through `pnpm test:coverage`.
- Stress test the API/document ingestion pipeline with `pnpm loadtest` (see `docs/operations/load-test.md` for parameters and prerequisites).
- Reminder pipeline integration tests live in `tests/reminders.integration.test.ts`; execute with `pnpm vitest run tests/reminders.integration.test.ts` when modifying schedules, queues, or notifications worker code.
- Build production assets with `pnpm build`.
- Install Git hooks by running `pnpm prepare` (installs Lefthook). Pre-commit hooks run Biome (`pnpm check`) and `pnpm typecheck`; commit messages are validated by Commitlint.

## Coding Conventions
- Prefer functional React components and hooks; keep files `kebab-case` aligned with the feature name.
- Use Biome defaults (2-space indent, double quotes). Run `pnpm format` before submitting larger UI changes.
- Access Cloudflare bindings through `@workers/shared/bindings` helpers (`getBindingRegistry`, `getDatabaseBinding`, etc.) instead of touching `env` directly. When new bindings are required:
  1. Add them to `workers/shared/bindings.ts`.
  2. Regenerate runtime types with `pnpm typegen`.
  3. Update relevant `wrangler.*.jsonc` files (do not commit secrets).
- Keep shared TypeScript aliases in sync (`tsconfig.json` uses `~/*` for app code and `@workers/*` for worker utilities).

## Testing Expectations
- Name specs `*.test.ts` / `*.test.tsx` and mirror production paths for discoverability.
- Use Vitest + jsdom for component and loader tests. Add integration helpers under `tests/` as they’re created.
- Ensure `pnpm lint` and `pnpm test` succeed locally before pushing; the CI pipeline runs both on every PR.

## Git & Review Workflow
- Follow Conventional Commit syntax (enforced by Commitlint). Example: `feat: add patient trial summary route`.
- Keep commits focused; aim for one logical change per commit. Phase tasks should land as separate commits.
- Pull requests should describe behaviour changes, list affected workers/routes, and mention any new bindings or environment variables.
- Highlight data migrations or wrangler configuration changes in PR notes, including rollout and rollback considerations.

## Environment & Deployment Notes
- `wrangler.jsonc` is ignored by default. Copy from `wrangler.jsonc.example`, customise resource IDs, and regenerate types (`pnpm typegen`) whenever bindings change.
- Additional workers live in `wrangler.api.jsonc`, `wrangler.doc.jsonc`, and `wrangler.ai.jsonc`; keep queue names (`polaris-documents`, `polaris-ai-tasks`) aligned across configs.
- Additional workers live in `wrangler.api.jsonc`, `wrangler.doc.jsonc`, `wrangler.ai.jsonc`, `wrangler.notifications.jsonc`, `wrangler.payments.jsonc`, `wrangler.analytics-cost.jsonc`, and `wrangler.analytics-stream.jsonc`; keep queue and dataset bindings (`polaris-documents`, `polaris-ai-tasks`, `polaris-notifications`, `polaris-payments`, `polaris-metrics`) aligned across configs.
- Define config/secrets once in `config/env.manifest.json`. Keep `.dev.vars` in sync with `pnpm env:generate` (updates the example) and validate with `pnpm env:check`.
- Bind an Analytics Engine dataset named `polaris-metrics` (or equivalent) to `METRICS` in every `wrangler*.jsonc`; local tests stub this binding via `tests/utils/test-env.ts`.
- Provision the payments queue (`polaris-payments`) and set `PAYMENT_PROVIDER_BASE_URL`/`PAYMENT_PROVIDER_KEY` secrets before enabling automated payouts. The worker’s contract is exercised in `tests/payments.worker.test.ts`.
- Import the SLO dashboard template (`docs/operations/dashboards/polaris-slo.jsonc`) into the Cloudflare Analytics account and follow the launch runbooks under `docs/operations/`.
- See `docs/operations/local-development.md` for the end-to-end local setup workflow and `docs/operations/cloudflare-deployment.md` for staging/production release steps.
- Push rotated secrets to Cloudflare with `pnpm env:push -- --env <environment>`; use `--dry-run` to review the commands before sending values.
- Use `pnpm deploy` for the primary worker once the multi-worker architecture is reinstated; additional deploy scripts will be introduced alongside new workers.
- Secrets (APP_KV, DB IDs, OAuth credentials) must never be committed. `.dev.vars` is gitignored; do not copy it into shared repos or PRs.
- Provision the notifications queue (`polaris-notifications`) before deploying reminders: update `wrangler.notifications.jsonc`, copy bindings into `wrangler.jsonc.example`, and rerun `pnpm typegen` to surface the new `NOTIFICATION_QUEUE` binding locally. Smoke-test the cron + queue handlers with `pnpm vitest run tests/reminders.integration.test.ts`.
