# Polaris Deployment Quick Reference

This guide provides quick commands for deploying all Polaris workers and managing environment variables/secrets.

## Quick Start

### 1. Deploy All Workers

```bash
# Deploy to staging
pnpm deploy:all:staging

# Deploy to production
pnpm deploy:all:production

# Preview deployment without executing
pnpm deploy:all:dry-run
```

### 2. Manage Secrets

```bash
# Push secrets to staging
pnpm env:push:staging

# Push secrets to production
pnpm env:push:production
```

### 3. Manage Environment Variables

Environment variables are configured directly in `wrangler*.jsonc` files under the `vars` section.
Edit the config files, then redeploy the workers:

```bash
# After editing vars in wrangler configs
pnpm deploy:all:production
```

---

## Available Workers

Your Polaris application consists of 8 Cloudflare Workers:

| Worker | Config | Purpose |
|--------|--------|---------|
| **Main App** | `wrangler.jsonc` | React Router application |
| **API** | `wrangler.api.jsonc` | API service worker |
| **Doc** | `wrangler.doc.jsonc` | Document processing (queue consumer) |
| **AI** | `wrangler.ai.jsonc` | AI task processing (queue consumer) |
| **Payments** | `wrangler.payments.jsonc` | Payment processing (queue consumer) |
| **Notifications** | `wrangler.notifications.jsonc` | Notifications (cron + queue) |
| **Analytics Cost** | `wrangler.analytics-cost.jsonc` | Cost monitoring (hourly cron) |
| **Analytics Stream** | `wrangler.analytics-stream.jsonc` | Streaming analytics (30-min cron) |

---

## Deployment Scripts

### Deploy All Workers

The `deploy-all-workers.mjs` script automates deployment of all workers:

```bash
# Deploy to an environment
pnpm deploy:all:staging
pnpm deploy:all:production

# Deploy to default environment
pnpm deploy:all

# Dry-run mode (see what would be deployed)
pnpm deploy:all:dry-run

# Skip build step (if already built)
node ./scripts/deploy-all-workers.mjs --skip-build --env staging
```

**What it does:**
1. Builds the React Router app (unless `--skip-build`)
2. Discovers all `wrangler*.jsonc` files
3. Deploys each worker in sequence
4. Provides deployment summary

### Deploy Individual Workers

```bash
# Main app
wrangler deploy

# Other workers
wrangler deploy --config wrangler.api.jsonc
wrangler deploy --config wrangler.doc.jsonc
wrangler deploy --config wrangler.ai.jsonc
wrangler deploy --config wrangler.notifications.jsonc
wrangler deploy --config wrangler.payments.jsonc
wrangler deploy --config wrangler.analytics-cost.jsonc
wrangler deploy --config wrangler.analytics-stream.jsonc
```

Add `--env <environment>` for staging/production.

---

## Environment Management

### Secrets Management

Push secrets to all workers using `.dev.vars`:

```bash
# Staging
pnpm env:push:staging

# Production
pnpm env:push:production

# Custom environment
pnpm env:push -- --env custom

# Dry-run
pnpm env:push -- --dry-run
```

**Secrets include:**
- `BETTER_AUTH_SECRET`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`
- `GEMINI_API_KEY`
- `LLM_CACHE_ENCRYPTION_KEYS`
- `ANALYTICS_API_TOKEN`
- `PAYMENT_PROVIDER_KEY`
- `PAYMENT_WEBHOOK_SECRET`
- `ALERTS_WEBHOOK_URL`
- `API_AUTH_TOKEN`

### Variables Management

Environment variables are configured directly in each `wrangler*.jsonc` file under the `vars` section.

**To update environment variables:**
1. Edit the `vars` section in the appropriate `wrangler*.jsonc` file(s)
2. Redeploy the worker(s): `pnpm deploy:all` or individual deployment

**Variables typically configured:**
- `ENVIRONMENT` (development/staging/production)
- `BETTER_AUTH_URL`
- `ALLOWED_ORIGINS`
- Session configuration (`SESSION_MAX_AGE_SECONDS`, etc.)
- LLM cache settings
- Cost/analytics settings
- Payment provider configuration

**Note:** Main app and API worker already have comprehensive `vars` configured in their wrangler files.

### Environment Setup Workflow

1. **Generate `.dev.vars` template:**
   ```bash
   pnpm env:generate
   ```

2. **Copy and fill in values:**
   ```bash
   cp .dev.vars.example .dev.vars
   # Edit .dev.vars with actual values
   ```

3. **Verify configuration:**
   ```bash
   pnpm env:check
   ```

4. **Push secrets to remote:**
   ```bash
   # Push secrets to all workers
   pnpm env:push:production
   ```

5. **Update environment variables:**
   - Edit `vars` sections in `wrangler*.jsonc` files as needed
   - Redeploy workers to apply changes

---

## Pre-Deployment Checklist

Before deploying to production:

- [ ] Run tests: `pnpm test`
- [ ] Run linter: `pnpm lint`
- [ ] Type check: `pnpm typecheck`
- [ ] Build locally: `pnpm build`
- [ ] Apply database migrations: `pnpm db:apply-prod`
- [ ] Update secrets: `pnpm env:push:production`
- [ ] Update variables in wrangler configs if needed
- [ ] Deploy to staging first: `pnpm deploy:all:staging`
- [ ] Test staging deployment
- [ ] Deploy to production: `pnpm deploy:all:production`

---

## Troubleshooting

### Deployment Fails for a Worker

The deploy-all script continues on failure. Check the summary for failed workers and deploy individually:

```bash
wrangler deploy --config wrangler.api.jsonc --env production
```

### Secret Not Available in Worker

Verify the secret was pushed:

```bash
# List secrets for a worker
wrangler secret list --config wrangler.api.jsonc

# Re-push secrets
pnpm env:push:production
```

### Variable Not Set

Environment variables are defined in the `vars` section of `wrangler*.jsonc` files.

To update a variable:

```bash
# 1. Edit the vars section in the wrangler config file
# 2. Redeploy the worker
pnpm deploy:all:production
```

---

## Additional Resources

- **Full Deployment Guide:** [docs/operations/cloudflare-deployment.md](docs/operations/cloudflare-deployment.md)
- **Secrets Management:** [docs/secrets.md](docs/secrets.md)
- **Local Development:** [docs/operations/local-development.md](docs/operations/local-development.md)
- **Rollback Playbook:** [docs/operations/rollback-playbook.md](docs/operations/rollback-playbook.md)

---

## GitHub Actions

The project includes automated deployment via GitHub Actions:

**File:** `.github/workflows/deploy.yaml`

**Trigger:** Manual workflow dispatch

**What it does:**
1. Validates code (lint, test)
2. Builds application
3. Deploys all 8 workers to chosen environment
4. Captures deployment versions

**Usage:**
1. Go to Actions tab in GitHub
2. Select "🚀 Deploy Polaris"
3. Click "Run workflow"
4. Choose environment (staging/production)
5. Monitor deployment progress
