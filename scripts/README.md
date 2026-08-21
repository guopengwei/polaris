# Polaris Deployment & Environment Scripts

This directory contains scripts for managing Polaris deployments and environment variables across all workers.

## Environment Management Scripts

### `env:generate`

Generates `.dev.vars.example` from the manifest file.

```bash
pnpm env:generate
```

**Purpose:** Creates a template file with all required environment variables based on `config/env.manifest.json`.

---

### `env:check`

Validates your `.dev.vars` file against the manifest.

```bash
pnpm env:check
```

**Purpose:** Ensures all required environment variables are present in your `.dev.vars` file.

**Output:**
- ✅ Success if all variables are present
- ❌ Error listing missing variables
- ⚠️ Warning for extra variables not in manifest

---

### `env:push`

Pushes secrets to all workers (local/development environment).

```bash
pnpm env:push
# or with dry-run
pnpm env:push --dry-run
```

**Purpose:** Uploads secrets from `.dev.vars` to Cloudflare Workers. Only pushes secrets that each worker actually uses (optimized for efficiency).

**Features:**
- Worker-specific secret mapping (only pushes necessary secrets to each worker)
- Automatic retry with exponential backoff
- Validates all secrets exist before pushing
- Dry-run mode for testing

---

### `env:push:staging`

Pushes secrets to staging environment.

```bash
pnpm env:push:staging
```

**Purpose:** Same as `env:push` but targets the staging environment.

---

### `env:push:production`

Pushes secrets to production environment.

```bash
pnpm env:push:production
```

**Purpose:** Same as `env:push` but targets the production environment.

**⚠️ Warning:** Use with caution. Always verify secrets in `.dev.vars` before pushing to production.

---

## Deployment Scripts

### `deploy:all`

Deploys all workers to production.

```bash
pnpm deploy:all
# or with options
pnpm deploy:all --skip-build  # Skip React Router build
pnpm deploy:all --dry-run     # Preview without deploying
```

**Purpose:** Builds and deploys all workers to production in the correct order:

1. **Service Workers** (deployed first as dependencies):
   - `wrangler.guideline.jsonc`
   - `wrangler.deep-search.jsonc`
   - `wrangler.ai.jsonc`
   - `wrangler.doc.jsonc`

2. **Main Application** (depends on services):
   - `wrangler.jsonc`

3. **Queue Consumers** (independent):
   - `wrangler.payments.jsonc`
   - `wrangler.notifications.jsonc`

4. **Analytics Workers** (independent; merged dispatcher first during cutover):
   - `wrangler.analytics.jsonc`
   - `wrangler.analytics-cost.jsonc`
   - `wrangler.analytics-stream.jsonc`
   - `wrangler.analytics-doc-ingestion.jsonc`
   - `wrangler.analytics-queue.jsonc`
   - `wrangler.analytics-smoke.jsonc`

`wrangler.analytics.jsonc` is the canonical merged dispatcher for cost,
queue reliability, smoke, streaming, and document-ingestion monitors. The
legacy `wrangler.analytics-*` configs remain deployable only for the overlap
window and should be removed after `polaris-analytics` has been observed
through a full cron cycle in each target environment. Analytics workers support
`--env staging` and `--env development` overrides. The smoke monitor defaults
to disabled in production and enabled in non-prod.

**Features:**
- Respects service binding dependencies
- Continues on error (deploys remaining workers)
- Comprehensive summary report
- Build once, deploy many
- Deploys the main app from `build/server/wrangler.json` after the React Router build

---

### `deploy:all:staging`

Deploys all workers to staging environment.

```bash
pnpm deploy:all:staging
```

**Purpose:** Same as `deploy:all` but targets the staging environment.

The staging stack is remote-only. Create the D1, KV, R2, and Queue resources
listed in `docs/runbooks/DEPLOYMENT.md`, record the returned IDs in the staging
bindings, then run:

```bash
pnpm staging:bootstrap-secrets
pnpm db:apply:staging
pnpm db:seed:staging
pnpm staging:seed-qa-users
pnpm deploy:all:staging
pnpm staging:enable-gemini
```

`staging:bootstrap-secrets` creates a gitignored, owner-readable bootstrap file
under `.wrangler/` and pushes only staging-scoped auth/internal secrets. It
removes OpenAI fallback secrets from every staging Worker while preserving the
explicitly enabled Gemini provider. `staging:enable-gemini` reads the existing
`GEMINI_API_KEY` from `.dev.vars` and pushes it only to Workers mapped to that
secret. Outbound email, analytics monitor schedules, and payments remain
disabled. The QA seed command uses only remote D1 and prints the synthetic
account emails; it never prints the shared password.

Gemini-enabled staging processes may send uploaded clinical content to the
configured Gemini provider. Use synthetic or otherwise authorized staging data.

The staging main app enables `CLINICAL_TRIAL_RESULTS_EXPERIENCE` while production
and the environment-manifest default keep it disabled. Verify the deployed
staging value from the immutable version with:

```bash
pnpm exec wrangler versions list --env staging --config wrangler.jsonc
pnpm exec wrangler versions view <version-id> --env staging --config wrangler.jsonc
```

Disabling this exact-string flag restores the prior trial-results presentation
without changing matching, queues, payments, Workers, D1 rows, or other report
families.

---

### `deploy:all:production`

Deploys all workers to production environment.

```bash
pnpm deploy:all:production
```

**Purpose:** Explicit production deployment (same as `deploy:all`).

---

### `deploy:all:dry-run`

Preview deployment without actually deploying.

```bash
pnpm deploy:all:dry-run
```

**Purpose:** Shows what would be deployed without making any changes.

---

## Worker-Specific Secret Mappings

The scripts use optimized secret mappings to only push necessary secrets to each worker:

| Worker | Required Secrets |
|--------|-----------------|
| `wrangler.jsonc` (Main App) | BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GEMINI_API_KEY, OPENAI_API_KEY, LLM_CACHE_ENCRYPTION_KEYS, API_AUTH_TOKEN, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET |
| `wrangler.doc.jsonc` | GEMINI_API_KEY, OPENAI_API_KEY |
| `wrangler.ai.jsonc` | GEMINI_API_KEY, OPENAI_API_KEY, LLM_CACHE_ENCRYPTION_KEYS, API_AUTH_TOKEN |
| `wrangler.deep-search.jsonc` | GEMINI_API_KEY, OPENAI_API_KEY |
| `wrangler.guideline.jsonc` | API_AUTH_TOKEN, GEMINI_API_KEY, OPENAI_API_KEY |
| `wrangler.second-opinion.jsonc` | API_AUTH_TOKEN, GEMINI_API_KEY, OPENAI_API_KEY |
| `wrangler.pro-reports.jsonc` | GEMINI_API_KEY |
| `wrangler.payments.jsonc` | PAYMENT_PROVIDER_API_KEY |
| `wrangler.payouts.jsonc` | None |
| `wrangler.notifications.jsonc` | BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GEMINI_API_KEY, OPENAI_API_KEY, LLM_CACHE_ENCRYPTION_KEYS |
| `wrangler.analytics.jsonc` | ANALYTICS_API_TOKEN |
| `wrangler.analytics-cost.jsonc` | ANALYTICS_API_TOKEN (legacy overlap) |
| `wrangler.analytics-stream.jsonc` | ANALYTICS_API_TOKEN (legacy overlap) |
| `wrangler.analytics-doc-ingestion.jsonc` | ANALYTICS_API_TOKEN (legacy overlap) |
| `wrangler.analytics-queue.jsonc` | ANALYTICS_API_TOKEN (legacy overlap) |
| `wrangler.analytics-smoke.jsonc` | ANALYTICS_API_TOKEN (legacy overlap) |
| `wrangler.exports.jsonc` | None |
| `wrangler.cohorts.jsonc` | None |
| `wrangler.trials.jsonc` | GEMINI_API_KEY, OPENAI_API_KEY, LLM_CACHE_ENCRYPTION_KEYS |
| `wrangler.molecular-tumor-board.jsonc` | GEMINI_API_KEY |

## Common Workflows

### Initial Setup

1. Generate `.dev.vars.example`:
   ```bash
   pnpm env:generate
   ```

2. Copy to `.dev.vars` and fill in secrets:
   ```bash
   cp .dev.vars.example .dev.vars
   # Edit .dev.vars with your actual values
   ```

3. Validate your configuration:
   ```bash
   pnpm env:check
   ```

4. Push secrets to development:
   ```bash
   pnpm env:push
   ```

### Deploying to Production

1. Ensure secrets are up to date:
   ```bash
   pnpm env:check
   pnpm env:push:production
   ```

2. Deploy all workers:
   ```bash
   pnpm deploy:all:production
   ```

### Adding a New Secret

1. Add to `config/env.manifest.json` under `secrets` array
2. Update worker-specific mappings in `scripts/env/push-secrets.mjs`
3. Regenerate `.dev.vars.example`:
   ```bash
   pnpm env:generate
   ```
4. Add the secret value to your `.dev.vars` file
5. Push to workers:
   ```bash
   pnpm env:push
   ```

---

## Database Management Scripts

### `db:create-admin`

Creates or resets the default admin account.

```bash
pnpm db:create-admin
# or with custom values
pnpm db:create-admin --email=admin@polaris.dpath.ai --password=NewPassword123
# target a remote env (requires authenticated Wrangler):
pnpm db:create-admin --env production --email=admin@polaris.dpath.ai --password=NewPassword123 --name="Polaris Admin" --id=admin_ops
```

**Purpose:** Sets up an admin user in the local database for testing and development.

The script performs one idempotent SQL statement per Wrangler invocation and
finishes with a verification query. Interrupted runs are safe to retry.

**Options:**
- `--email` - Admin email address
- `--password` - Admin password (plain text, will be hashed)
- `--name` - Admin display name
- `--id` - Admin user ID
- `--binding` - D1 binding name (defaults to `DB`)
- `--env` - Wrangler environment for remote execution (omit to run `--local`)
- `--profile` / `--config` - Wrangler profile or config file path

**Default values** are loaded from `app/lib/auth/admin-defaults.json`.

---

### Document Insight Artifact Backfill

Enumerates or migrates legacy `document_insights` rows that still have
extracted text or markdown in D1 without R2 artifact keys.

```bash
node scripts/backfill-document-insight-artifacts.mjs --limit=25
node scripts/backfill-document-insight-artifacts.mjs --remote --limit=25
node scripts/backfill-document-insight-artifacts.mjs --remote --write --all --limit=500 --concurrency=8
```

**Purpose:** Safely identify rows that need extracted-text artifact migration,
or copy them to R2 when `--write` is supplied. Read-only mode is the default.
Write mode stores deterministic `legacy-backfill.md` and `legacy-backfill.txt`
objects under each insight path, then updates the D1 artifact pointers. The
maximum 500-row `--limit` and maximum 16-upload `--concurrency` are enforced by
the script.

Run production backfills in small batches. After each batch, verify document detail
loading and molecular tumor board source loading before continuing.

---

## Queue Processing Scripts

### `queue:process`

Manually processes documents from the local queue.

```bash
pnpm queue:process
```

**Purpose:** Useful for debugging document processing pipeline locally. Drains messages from the local queue and processes them through the document worker.

**Output:**
- Queue message details
- Processing status
- Database verification
- AI task generation

---

### `queue:process-stuck`

Recovers stuck documents from the database.

```bash
pnpm queue:process-stuck
```

**Purpose:** Identifies documents stuck in "processing" status and re-queues them for processing.

**Features:**
- Finds documents stuck for more than 5 minutes
- Shows associated job details and errors
- Automatically re-queues stuck documents
- Processes re-queued documents immediately
- Verifies recovery success

---

### `queue:replay:guideline-dead-letters`

Replays pending guideline dead letters by resubmitting jobs through the
guideline worker API and marks successful replays as resolved.

```bash
pnpm queue:replay:guideline-dead-letters -- \
  --worker-url=https://polaris-guideline.<subdomain>.workers.dev \
  --api-key=<API_AUTH_TOKEN>
```

**Options:**
- `--worker-url` - Guideline worker base URL (required unless `--dry-run`)
- `--api-key` - API token sent as `x-api-key` (required unless `--dry-run`)
- `--database` - D1 database name/binding (default: `polaris-prod-db`)
- `--queue` - Dead-letter queue filter (default: `polaris-guideline`)
- `--config` - Wrangler config path (default: `wrangler.guideline.jsonc`)
- `--limit` - Max pending rows to replay (default: `3`)
- `--local` - Use local D1 instead of remote
- `--dry-run` - Print replay plan without writing changes

**Environment variable fallbacks:**
- `GUIDELINE_WORKER_URL`
- `API_AUTH_TOKEN`

---

## AI & Analysis Scripts

### `i18n:scan`

Scans React UI files for hardcoded user-facing strings that should be
localized.

```bash
pnpm i18n:scan
```

**Purpose:** Prevents untranslated UI copy from entering the codebase.

**Notes:**
- Scans `app/**/*.tsx` and `app/**/*.jsx` with a TypeScript AST walker.
- Flags likely user-facing literals in JSX text, accessibility attributes, and
  toast/alert calls.
- Supports targeted suppression comments:
  - `// i18n-scan-ignore` (same line)
  - `// i18n-scan-ignore-next-line` (line above)

---

### `gemini:scan-pdf`

Analyzes PDF documents using Google Gemini AI.

```bash
# Basic usage
GEMINI_API_KEY=your-key pnpm gemini:scan-pdf

# With custom file
GEMINI_API_KEY=your-key pnpm gemini:scan-pdf -- --file ./path/to/document.pdf

# With custom prompt
GEMINI_API_KEY=your-key pnpm gemini:scan-pdf -- --prompt "Extract all lab results"

# With different model
GEMINI_API_KEY=your-key pnpm gemini:scan-pdf -- --model gemini-3.7-flash
```

**Purpose:** Quick PDF analysis for testing and development.

**Options:**
- `--file <path>` - Path to PDF file (default: hu_full.pdf)
- `--prompt <text>` - Custom analysis prompt
- `--model <name>` - Gemini model (default: gemini-3.7-flash)

**Requirements:** GEMINI_API_KEY environment variable must be set.

---

## Performance Testing Scripts

### `loadtest`

Runs load tests against the API.

```bash
# Default (localhost:8787, 60s, 8 concurrent)
pnpm loadtest

# Custom configuration
TARGET_BASE_URL=https://api.polaris.health DURATION_SECONDS=120 CONCURRENCY=16 pnpm loadtest

# With authentication
AUTH_BEARER_TOKEN=your-token pnpm loadtest
```

**Purpose:** Performance testing for document upload endpoints.

**Environment Variables:**
- `TARGET_BASE_URL` - API endpoint (default: http://127.0.0.1:8787)
- `DURATION_SECONDS` - Test duration (default: 60)
- `CONCURRENCY` - Parallel workers (default: 8)
- `AUTH_BEARER_TOKEN` - Optional bearer token for authentication

**Output:**
- Total requests processed
- Success/failure counts
- Average and p95 latency
- Error samples with counts

---

## Files Structure

```
scripts/
├── README.md                           # This file
├── backfill-document-insight-artifacts.mjs # Enumerate legacy insight text rows
├── deploy-all-workers.mjs              # Multi-worker deployment orchestrator
├── process-queue-local.test.ts         # Queue processing utility (Vitest)
├── process-stuck-document.test.ts      # Stuck document recovery
├── db/
│   └── create-admin.mjs                # Admin user creation
├── env/
│   ├── generate.mjs                    # Generate .dev.vars.example
│   ├── check.mjs                       # Validate .dev.vars
│   ├── push-secrets.mjs                # Push secrets to workers
├── gemini/
│   └── scan-pdf.mjs                    # PDF analysis with Gemini
└── perf/
    └── loadtest.mjs                    # API load testing
```

---

## Quick Reference

### Development Setup
```bash
pnpm env:generate          # Generate .dev.vars.example
cp .dev.vars.example .dev.vars
# Edit .dev.vars with real values
pnpm env:check             # Validate configuration
pnpm db:create-admin       # Create admin user
```

### Local Testing
```bash
pnpm dev                   # Start dev server
pnpm queue:process         # Process queued documents
pnpm queue:process-stuck   # Recover stuck documents
pnpm loadtest              # Run performance tests
```

### Deployment
```bash
pnpm env:check             # Verify environment
pnpm env:push:production   # Push secrets
pnpm deploy:all:production # Deploy all workers
```

### Maintenance
```bash
pnpm typecheck             # Type checking
pnpm lint                  # Linting and formatting
```

---

## Tips & Best Practices

- ✅ Always run `env:check` before pushing secrets
- ✅ Use `--dry-run` flags when testing deployment scripts
- ✅ Keep `.dev.vars` out of version control (it's in `.gitignore`)
- ✅ The deployment order matters - service workers must be deployed before the main app
- ✅ Run `queue:process-stuck` regularly if documents get stuck
- ✅ Use `loadtest` to verify performance before production deployments
- ⚠️ Never commit real secrets or API keys
- ⚠️ Rotate admin passwords in production
- ⚠️ Test with staging environment before production deployments
