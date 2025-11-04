# Repository Guidelines

## Project Structure & Module Organization
`app/` holds React Router routes, loaders, and UI; keep route-specific assets beside their component. Shared server helpers (auth, database, runtime config) live in `app/lib/`, while Worker entrypoints and utilities live in `workers/` with cross-worker primitives under `workers/shared/`. Use `workers/shared/bindings.ts` as the canonical binding registry before referencing Cloudflare resources anywhere else. SQL migrations stay under `drizzle/`, runtime schemas under `app/lib/database/schema.ts`, and CI workflows under `.github/workflows/`. Docs for ops and load testing live in `docs/operations/`.

## Build, Test, and Development Commands
Install dependencies with `pnpm install --frozen-lockfile`. Before typechecking, copy bindings and generate worker types via `cp wrangler.jsonc.example wrangler.jsonc && pnpm typegen`. Run lint + type checks with `pnpm lint` (use `pnpm lint:fix` for autofixes). Execute the full test suite with `pnpm test`; target reminder integration via `pnpm vitest run tests/reminders.integration.test.ts`. Produce production assets using `pnpm build`, and stress the ingestion pipeline with `pnpm loadtest`. Deploy workers with `pnpm deploy` once bindings are configured.

## Coding Style & Naming Conventions
Use functional React components, Biome’s defaults (2-space indent, double quotes), and kebab-case filenames for route modules. Shared TS aliases mirror `~/*` for app code and `@workers/*` for worker utilities. Access bindings only through the helpers exported from `@workers/shared/bindings`; update that file and rerun `pnpm typegen` whenever new resources are introduced.

## Testing Guidelines
Vitest with jsdom powers component and loader tests; integration helpers live under `tests/`. Name specs `*.test.ts` or `*.test.tsx`, mirroring production paths. Reminder, payments, and worker pipelines have dedicated specs in `tests/` (e.g., `tests/payments.worker.test.ts`). Ensure `pnpm lint` and `pnpm test` pass before opening a PR; add coverage via `pnpm test:coverage` when validating larger changes.

## Commit & Pull Request Guidelines
Commits must follow Conventional Commits (`feat:`, `fix:`, etc.) and run cleanly with Lefthook (`pnpm prepare` installs hooks running `pnpm check` and `pnpm typecheck`). PRs should summarize behavior changes, list affected routes/workers, mention new bindings or wrangler updates, and flag rollout or rollback considerations (migrations, queues, secrets). Reference relevant tests (`pnpm vitest …`) and include screenshots for UI shifts when possible.
