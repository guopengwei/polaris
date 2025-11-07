# Repository Guidelines

## Project Structure & Module Organization
- `app/` hosts React Router loaders, UI, and lib helpers; `app/routes` mirrors URLs, `app/components` stores primitives, and `app/lib` holds domain utilities.
- Static assets live in `public/`; shared styles originate from `app/styles` and are only imported through `app/root.tsx`.
- Tests sit in `tests/` for feature suites or beside code as `*.test.ts[x]`.
- Data and infra assets live in `drizzle/`, `scripts/`, `workers/`, and the `wrangler*.jsonc` files, while `docs/` and `PRD.md` capture product context.

## Build, Test, and Development Commands
- `pnpm dev` starts the local dev server with HMR; `pnpm preview` serves the production bundle.
- `pnpm build` compiles the client + server output and is required before `pnpm deploy` or `pnpm deploy:version`.
- Quality gates: `pnpm typecheck`, `pnpm check`, `pnpm format`, and the aggregated `pnpm lint`.
- Testing commands: `pnpm test`, `pnpm test:watch`, and `pnpm test:coverage`.
- Data helpers: `pnpm db:generate`, `pnpm db:apply`, and `pnpm env:generate`.

## Coding Style & Naming Conventions
- TypeScript-first with 2-space indent, `strict` mode, and ES modules; avoid `any` unless paired with a TODO.
- Components use PascalCase, hooks camelCase, and directories kebab-case; constants belong in `app/lib/<domain>`.
- Tailwind drives layout; extract repeated class sets into `clsx`/`cva` helpers.
- Biome owns lint + format; Lefthook runs Biome and `tsc` on staged files before commits land.

## Testing Guidelines
- Use Vitest with React Testing Library; mock network calls at the module boundary instead of inside components.
- Name suites after the route or module and keep assertions behavior-focused.
- Fixtures belong in `tests/fixtures` or colocated `__mocks__`; reset D1 locally with `pnpm db:drop && pnpm db:generate`.
- Record the `pnpm test` (and coverage) output in each PR when logic shifts.

## Commit & Pull Request Guidelines
- Follow Conventional Commits (`feat(tracking): record exports`), enforced by commitlint.
- Squash WIP commits; keep summaries imperative under ~72 characters.
- PRs need a concise summary, linked issue, screenshots for UI work, and the list of commands executed.
- Call out schema, env, or worker changes so reviewers can run the correct `pnpm db:*` or `env:*` scripts.

## Security & Environment
- Never commit secrets; reference binding names and store values in Wrangler or the encrypted vault.
- Run `pnpm env:check` before deploying to verify bindings and analytics configs.
- Rotate tokens with `scripts/env/push-secrets.mjs` and document the change for traceability.
