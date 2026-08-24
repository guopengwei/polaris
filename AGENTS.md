# Repository Guidelines

## Project Structure & Module Organization
Polaris is a React Router + Cloudflare Workers monorepo. Use `app/` for the web app: routes live in `app/routes`, shared UI in `app/components`, reusable logic in `app/hooks` and `app/lib`, and styles in `app/styles`. Cloudflare worker entrypoints and service code live under `workers/`, with deployment targets configured by the root `wrangler*.jsonc` files. Keep automated tests in `tests/` and test doubles in `tests/mocks`. Operational scripts live in `scripts/`, D1 migrations in `drizzle/`, static assets in `public/`, and env/config manifests in `config/`.

## Build, Test, and Development Commands
Prefer `pnpm` for local work.

- `pnpm dev`: start the React Router dev server.
- `pnpm build`: build the app for Workers assets/runtime.
- `pnpm start`: run Wrangler locally, including scheduled handlers.
- `pnpm lint`: run Biome checks plus TypeScript typechecking.
- `pnpm test`: run the Vitest suite.
- `pnpm test:coverage`: run tests with coverage output.
- `pnpm typegen`: refresh Wrangler and React Router generated types.
- `pnpm env:check`: validate `.dev.vars` against the manifest before running or deploying.

## Coding Style & Naming Conventions
TypeScript is `strict`; keep new code typed and ESM-compatible. Biome is the source of truth for formatting: 2-space indentation, LF line endings, 80-column target, double quotes, semicolons, and auto-organized imports. Follow existing naming patterns: kebab-case file names (`todo-item.tsx`), `use-` prefixed hooks, and React Router route modules such as `app/routes/api.documents.$documentId.ts`. Use path aliases from `tsconfig.json`: `~/*` for `app/*` and `@workers/*` for `workers/*`.

## Testing Guidelines
Vitest runs in `jsdom` with globals enabled. Add tests as `*.test.ts` or `*.test.tsx`, usually in `tests/`, and mirror the feature area when possible (for example, `tests/api.payments.test.ts`). Update or add focused tests for any change to routes, services, workers, or queue scripts. Run a targeted file with `pnpm test -- tests/<name>.test.ts`.

## Commit & Pull Request Guidelines
Commits are checked with Conventional Commits; recent history uses `feat:`, `fix:`, `test:`, `chore:`, and `docs:`. `lefthook` runs `pnpm check` on staged files and `pnpm typecheck` before commit, and `commitlint` validates the message. PRs should explain scope, list verification performed, link the issue or task, call out env/migration/`wrangler` changes, and include screenshots for UI work in `app/`.

## Security & Configuration Tips
Do not commit secrets. Generate and validate env files with `pnpm env:generate` and `pnpm env:check`, then use the `env:push*` scripts to sync secrets to Cloudflare. Review `scripts/README.md` before production deploys or queue recovery work.

## System documentation

Start at `docs/README.md` when a task depends on product behavior,
architecture, configuration, development setup, deployment, or operations.
Treat `docs/superpowers/` as historical delivery records; verify its claims
against current docs, executable configuration, and code.

## Agent skills

### Issue tracker

Issues use local Markdown under `.scratch/`. See
`docs/agents/issue-tracker.md`.

### Triage labels

Use `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`,
and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Polaris uses a single-context domain model. See `docs/agents/domain.md`.
