# Secrets & Environment Management

This project uses a manifest-driven workflow to keep local environment files, Wrangler configuration, and remote secrets in sync.

## 1. Manifest
- Define every environment variable in `config/env.manifest.json`.
- `vars` entries are non-secret values that may live in Wrangler config (e.g. `ENVIRONMENT`, callback URLs).
- `secrets` entries are sensitive values delivered via `.dev.vars` and `wrangler secret put`.
- Whenever you add or remove keys, run `pnpm env:generate` to regenerate `.dev.vars.example`.
- Session lifetimes are governed by `SESSION_MAX_AGE_SECONDS`, `SESSION_UPDATE_AGE_SECONDS`, `SESSION_FRESH_AGE_SECONDS`, and `SESSION_COOKIE_CACHE_MAX_AGE_SECONDS`. Tune these to match security policy before production rollouts.

## 2. Local Development
- Bootstrap a local file with `cp .dev.vars.example .dev.vars` and fill in real values.
- Verify that the file is complete before starting workers: `pnpm env:check`.
- `.dev.vars` is ignored by Git; keep it out of commits.

## 3. Updating Remote Secrets
- Ensure `.dev.vars` contains up-to-date values for all secrets.
- Push secrets to your Cloudflare environment:
  - Development / default environment: `pnpm env:push`
  - Specific environment (e.g. `production`): `pnpm env:push -- --env production`
- Use `--dry-run` to inspect the commands without sending values: `pnpm env:push -- --dry-run`.
- The script pipes values directly to `wrangler secret put` so nothing is echoed to the terminal history.

## 4. Operational Tips
- Non-secret config (e.g. `BETTER_AUTH_URL`) remains in `wrangler.jsonc.example`; copy the file locally and customise IDs as needed.
- Secrets never belong in `wrangler.jsonc`. If you rotate a key, update `.dev.vars`, rerun `pnpm env:push`, and inform the team.
- CI workflows can call `pnpm env:check` to assert that all keys are present before running integration tests that depend on secrets.
