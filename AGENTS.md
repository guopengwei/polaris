# Repository Guidelines

## Project Structure & Module Organization
- `app/` hosts the React Router 7 application: UI in `app/components`, route modules in `app/routes`, and server-only helpers suffixed `.server.ts` under `app/lib/**`. Keep shared constants in `app/lib/constants` so workers and routes can reference the same sources.
- `workers/` contains the Cloudflare worker mesh (`workers/api`, `workers/doc`, `workers/guideline`, etc.) plus `workers/shared` utilities (alerts, rate limits, bindings). Each worker has its own `wrangler.*.jsonc` config under the repo root.
- `drizzle/` stores database migrations produced by `pnpm db:generate`; never edit generated SQL manually. `config/` carries the environment manifest schema that drives `.dev.vars`.
- `tests/` is the Vitest suite (unit, integration, queue harnesses) and `tests/mocks` for Cloudflare stubs. Long-form runbooks, QA, and ops docs live in `docs/`.
- `scripts/` contains deployment, env, and load-test helpers; `public/` serves static assets referenced by Remix.

## Build, Test, and Development Commands
- `pnpm install --frozen-lockfile` pins lockfile; run after pulling.
- `pnpm dev` boots the React Router dev server plus Wrangler with `--test-scheduled`. `pnpm build` runs `react-router build` for production bundles, and `pnpm preview` serves the build locally.
- `pnpm typegen` regenerates worker bindings after editing `wrangler*.jsonc`; couple it with `pnpm env:generate && pnpm env:check` whenever env vars change.
- `pnpm db:apply`, `pnpm db:seed`, and `pnpm db:create-admin` manage the Cloudflare D1 schema and bootstrap data. Use `pnpm deploy` or `pnpm deploy:all[:env]` for worker rollouts.

## Coding Style & Naming Conventions
- Biome (`pnpm check`, `pnpm format`) enforces 2-space indentation, double quotes, semicolons, LF endings, and sorted class names; run `pnpm lint:fix` to apply both formatter and linter fixes.
- Prefer typed hooks/components with PascalCase filenames (`app/components/patient/*.tsx`) and camelCase exports. Server-only logic ends with `.server.ts`, worker entry points remain `index.ts`.
- Keep route folders shallow (e.g., `app/routes/dashboard/*.tsx`) and colocate loaders/actions with the component. Tailwind utility strings should be minimal and rely on `cva` helpers in `app/components/ui`.

## Testing Guidelines
- Vitest (see `vitest.config.ts`) runs against jsdom with Cloudflare shims from `tests/mocks`. Core commands: `pnpm test`, `pnpm test:watch`, and `pnpm test:coverage` (opt-in). Queue processors have focused specs via `pnpm queue:process*`.
- Place specs beside the feature in `tests/` using `*.test.ts` or `*.integration.test.ts`. New workers should include at least one integration spec that exercises `tests/utils/test-env.ts`.
- Update fixtures/mocks whenever contracts change, and document novel debugging steps in `docs/troubleshooting/**`.

## Commit & Pull Request Guidelines
- Follow Conventional Commits (`feat:`, `fix:`, `refactor:`, etc.); commitlint and lefthook enforce this alongside `pnpm check` and `pnpm typecheck` before the commit lands.
- Each PR must describe the problem, solution, and validation steps, link to the relevant Linear/GitHub issue, and attach UI screenshots or log samples when applicable. Call out schema or env changes and update `config/env.manifest*.json` plus `.dev.vars.example`.
- Before requesting review, run `pnpm lint && pnpm test` and ensure migrations, worker configs, and docs are included in the diff.

## Security & Configuration Tips
- Keep secrets only in `.dev.vars` / environment bindings; never commit credentials surfaced by `pnpm env:generate`. For Cloudflare D1, check in migrations but not local `.sqlite` artifacts.
- Worker configs under `wrangler*.jsonc` control bindings, queues, and KV access—verify them in PRs to avoid leaking staging resources into production builds.
