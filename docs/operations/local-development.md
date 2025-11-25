# Local Development Guide

This guide captures the recommended workflow for running Polaris locally. It is the single reference for environment setup, command shortcuts, debugging, and testing against the Cloudflare Workers stack.

---

## 1. Prerequisites
- **Node.js** ≥ 18.19 (use the version declared in `.nvmrc` if present).
- **pnpm** ≥ 9.0 (`corepack enable` recommended).
- **Wrangler CLI** ≥ 4.42 (`pnpm dlx wrangler --version` to confirm).
- **Cloudflare D1 CLI prerequisites** (SQLite installed for local migrations).
- Optional: `direnv` for automatic `.dev.vars` loading, and `mkcert` if testing HTTPS locally.

> Tip: Run `pnpm env:generate` whenever new secrets are introduced—this keeps `.dev.vars.example` current.

---

## 2. Environment Setup
```bash
pnpm install --frozen-lockfile
pnpm env:generate                       # refresh manifests/examples
cp .dev.vars.example .dev.vars           # edit values as needed
pnpm env:check                           # verifies .dev.vars matches manifest
cp wrangler.jsonc.example wrangler.jsonc # worker bindings for local dev
pnpm typegen                            # regen worker & route typings
```
`.dev.vars` stores secrets only. Runtime defaults such as `BETTER_AUTH_URL`, session lifetimes, or analytics thresholds live in the `vars` sections of each `wrangler*.jsonc`.

### 2.1 Configure Google OAuth (Local)
1. Create an OAuth 2.0 Client ID in the Google Cloud Console (`APIs & Services` → `Credentials`).
2. Set the **Authorized JavaScript origins** to `http://localhost:5173` (must match `BETTER_AUTH_URL` defined in `wrangler.jsonc`).
3. Add the **Authorized redirect URI** `http://localhost:5173/api/auth/callback/google`.
4. Copy the generated credentials into `.dev.vars`:
   ```
   GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-secret
   ```
5. Restart `pnpm dev` so Better Auth picks up the new secrets.

---

## 3. Database & Seed Data
```bash
pnpm db:apply   # applies drizzle migrations to local D1
pnpm db:seed    # optional: seeds baseline users/content
pnpm db:create-admin  # provisions the default admin login locally
- Default admin credentials live in `app/lib/auth/admin-defaults.json`. The current defaults are `admin@example.com` / `admin@8899`. Override via `pnpm db:create-admin --email=... --password=...` or `ADMIN_*` env vars before running the script.
```
Re-run `pnpm db:apply` after generating new migrations (`pnpm db:generate`). Use `pnpm db:drop` if you need to wipe generated SQL (interactive).

---

## 4. Running the Stack Locally
- **App + Workers dev server**
  ```bash
  pnpm dev
  ```
  This starts React Router HMR and Wrangler’s local worker runtime (with scheduled events enabled via `--test-scheduled`).

- **Workers-only (headless)**
  ```bash
  wrangler dev --test-scheduled
  ```
  Useful for queue or cron debugging without the UI.

- **Multiple workers**
  Use the per-worker configs:
  `wrangler dev --config wrangler.api.jsonc`, `wrangler.dev --config wrangler.doc.jsonc`, etc.

---

## 5. Debugging & Tooling
- Tail logs with request/trace IDs:
  ```bash
  wrangler tail --worker polaris-api --format=json
  ```
- Inspect the in-memory D1 used by tests via `tests/utils/test-env.ts`.
- Queue inspection: consumers implement `drain()` helpers in tests; in dev, rely on Wrangler’s queue inspector.
- Use `pnpm lint:fix` to auto-format (Biome) and `pnpm typecheck` to catch TS errors before commits.

---

## 6. Testing & QA
- **Unit/integration:** `pnpm test`
- **Watch mode:** `pnpm test:watch`
- **Coverage:** `pnpm test:coverage`
- **Load/perf check:** `pnpm loadtest` (see `docs/operations/load-test.md` for parameters)
- **Gemini live smoke:** `GEMINI_LIVE_TEST=1 GEMINI_API_KEY=... pnpm vitest run tests/gemini.live.test.ts`

Before pushing:
```bash
pnpm lint
pnpm test
```

---

## 7. Frequently Used Commands
| Goal | Command |
| --- | --- |
| Update secret manifest after adding keys | `pnpm env:generate && pnpm env:check` |
| Generate Drizzle migration | `pnpm db:generate` |
| Apply migrations (remote) | `pnpm db:apply-prod` |
| Seed database locally | `pnpm db:seed` |
| Create default admin account | `pnpm db:create-admin` |
| Refresh worker typings | `pnpm typegen` |

---

## 8. Troubleshooting
- **`pnpm typegen` fails:** ensure `wrangler.jsonc` exists and points to valid bindings.
- **D1 constraint violations when seeding:** run `pnpm db:apply` followed by `pnpm db:seed` against a fresh local DB (`wrangler d1 execute DB --local --file=:memory:` cannot be reused).
- **Queue bindings missing:** copy the latest `wrangler*.jsonc` from repo and re-run `pnpm typegen`.
- **Gemini network issues:** live tests require network paths that allow `generativelanguage.googleapis.com`; otherwise stick to mocked tests.

For additional ops guidance (SLO dashboards, load tests, deployments) see the companion documents under `docs/operations/`.
