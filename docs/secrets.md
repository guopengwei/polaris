# Secrets & Environment Management

This project uses a manifest-driven workflow to keep local environment files, Wrangler configuration, and remote secrets in sync.

## 1. Manifest
- Define every secret in `config/env.manifest.json`. Non-secret configuration is owned by the `vars` blocks inside each `wrangler*.jsonc`.
- `vars` entries in the manifest are intentionally empty so `.dev.vars` stays secret-only.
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
  - Staging: `pnpm env:push:staging`
  - Production: `pnpm env:push:production`
  - Custom environment: `pnpm env:push -- --env <environment>`
- Use `--dry-run` to inspect the commands without sending values: `pnpm env:push -- --dry-run`.
- The script pipes values directly to `wrangler secret put` so nothing is echoed to the terminal history.
- Secrets are fanned out to every checked-in `wrangler*.jsonc` file (app, API, AI, doc, analytics, etc.), ensuring all Workers share the same secret set without manual duplication.

## 3.1 Managing Environment Variables (Non-Secrets)
Non-secret environment variables **must** be defined directly in `wrangler*.jsonc` files under their `vars` sections. `.dev.vars` only stores secrets, so there is no CLI to sync these values.

To update environment variables:
1. Edit the appropriate `wrangler*.jsonc` file(s)
2. Add or modify the `vars` section:
   ```jsonc
   "vars": {
     "ENVIRONMENT": "production",
     "BETTER_AUTH_URL": "https://polaris.dpath.ai",
     "ALLOWED_ORIGINS": "https://polaris.dpath.ai"
   }
   ```
3. Redeploy the worker: `pnpm deploy:all` or `wrangler deploy --config wrangler.x.jsonc`

**Note:** The main app (`wrangler.jsonc`) and API worker (`wrangler.api.jsonc`) already have comprehensive `vars` configured. Other workers may only need a subset of variables.

## 4. Operational Tips
- Non-secret config (e.g. `BETTER_AUTH_URL`) remains in `wrangler.jsonc.example`; copy the file locally and customise IDs as needed.
- Secrets never belong in `wrangler.jsonc`. If you rotate a key, update `.dev.vars`, rerun `pnpm env:push`, and inform the team.
- CI workflows can call `pnpm env:check` to assert that all keys are present before running integration tests that depend on secrets.

## 5. Gemini & LLM Cache Secrets
- `GEMINI_API_KEY` and `LLM_CACHE_ENCRYPTION_KEYS` are required for the Phase 4 AI pipeline. Both live in the manifest under `secrets`.
- `OPENAI_API_KEY` allows the workers to fall back to the OpenAI-compatible Gemini endpoint when Google AI Studio is degraded. Pair it with `OPENAI_BASE_URL` (defaults to `https://openrouter.ai/api/v1`) if your proxy runs elsewhere.
- Generate a fresh 32-byte key for each cache envelope version (base64 encoded). Update `LLM_CACHE_ENCRYPTION_KEYS` with `vX:key` entries and bump `LLM_CACHE_ACTIVE_KEY_VERSION` when rotating.
- Run `pnpm vitest run tests/llm-cache.test.ts` after changing keys to confirm the cache can decrypt legacy payloads.
- The Gemini adapter falls back to cached responses; keep `LLM_CACHE_DEFAULT_TTL_SECONDS` aligned with product requirements (default 24h).
