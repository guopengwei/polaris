# Local Development Runbook

Use this runbook when setting up Polaris locally, reproducing a bug, or making
product changes that touch the web app or workers.

## Prerequisites

- Node.js LTS
- `pnpm`
- Cloudflare Wrangler
- access to the required secrets in `.dev.vars`

## First-Time Setup

1. Install dependencies.

   ```bash
   pnpm install
   ```

2. Generate and inspect the env template.

   ```bash
   pnpm env:generate
   ```

3. Create `.dev.vars` and populate required secrets.

   ```bash
   cp .dev.vars.example .dev.vars
   ```

4. Validate the local env file.

   ```bash
   pnpm env:check
   ```

5. Refresh generated types after env/binding changes.

   ```bash
   pnpm typegen
   ```

6. Apply local D1 migrations.

   ```bash
   pnpm db:apply
   ```

7. Start the app.

   ```bash
   pnpm dev
   ```

## Local Runtime Options

- `pnpm dev`: React Router development server
- `pnpm start`: Wrangler local runtime with scheduled handlers
- `pnpm preview`: preview a production build locally

## Useful Workflow Commands

- `pnpm check`: Biome checks
- `pnpm typecheck`: TypeScript only
- `pnpm lint`: Biome plus TypeScript
- `pnpm test`: full Vitest run
- `pnpm test -- tests/<file>.test.ts`: targeted test
- `pnpm queue:process`: local queue harness
- `pnpm queue:process-stuck`: stuck-document recovery harness
- `pnpm db:seed`: seed local data
- `pnpm db:create-admin`: create a local admin user

## When To Run `pnpm typegen`

Run `pnpm typegen` after:

- editing `wrangler*.jsonc`
- changing service or queue bindings
- updating route module types that depend on generated artifacts

## Common Failure Modes

### `env:check` fails

- compare `.dev.vars` to `config/env.manifest.json`
- verify no required secret is empty

### Auth or request middleware fails on startup

- verify `BETTER_AUTH_SECRET`, Google OAuth secrets, and `BETTER_AUTH_URL`
- confirm generated worker types are up to date

### D1 schema mismatch

- rerun `pnpm db:apply`
- inspect `drizzle/` for pending migrations

### Worker bindings appear missing

- rerun `pnpm typegen`
- verify the relevant `wrangler*.jsonc` file includes the binding

### AI features fail locally

- confirm `GEMINI_API_KEY`
- if using OpenAI-compatible fallback, confirm `OPENAI_API_KEY`
- confirm `LLM_CACHE_ENCRYPTION_KEYS`

## Verification Checklist

Before handing off local work:

1. Run the most relevant targeted tests.
2. Run `pnpm check` and `pnpm typecheck` for code changes.
3. Verify the affected route or worker flow manually.
4. If bindings changed, rerun `pnpm typegen`.
