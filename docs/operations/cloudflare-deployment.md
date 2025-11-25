# Cloudflare Deployment Guide

Use this guide when promoting Polaris from local/staging builds to production. It covers environment configuration, deployment commands, verification steps, and rollback guidance (complementing `docs/operations/rollback-playbook.md`).

---

## 1. Environments & Branching
- **Staging** mirrors production bindings with sandbox credentials. Deploy every PR or release candidate here first.
- **Production** uses the same Wrangler configs (`wrangler*.jsonc`) but secrets are managed through Cloudflare.
- Recommended branching model: `main` (production), `develop` or release branches for staging. Tag releases with the worker version hash from Wrangler.

---

## 2. Environment Configuration Checklist
1. Ensure `config/env.manifest.json` reflects all required **secrets** (non-secret config must live directly in `wrangler*.jsonc` under `vars`).
2. Generate updated examples:
   ```bash
   pnpm env:generate
   pnpm env:check
   ```
3. Push secrets to Cloudflare (per environment):
   ```bash
   pnpm env:push -- --env staging   # dry-run + confirmation
   pnpm env:push -- --env production
   ```
4. Provision Cloudflare resources (details below) and update `wrangler*.jsonc` bindings and `vars`:
   - D1 databases (`d1_databases`)
   - R2 buckets (`r2_buckets`)
   - KV namespaces (`kv_namespaces`)
   - Queues and Analytics datasets
   Do not commit live IDs; keep them in the deployment pipeline or secret manager.

### 2.1 Provision Cloudflare D1
1. Duplicate the example Wrangler config if needed:
   ```bash
   cp wrangler.jsonc.example wrangler.jsonc
   ```
2. Create a database per environment (names are scoped per account):
   ```bash
   npx wrangler d1 create rr7-better-auth              # production
   npx wrangler d1 create rr7-better-auth-staging      # staging
   ```
   The command prints a `database_uuid`. Record it together with the preview UUID returned under `uuid`.
3. Paste the UUIDs into the `d1_databases` blocks of every relevant `wrangler*.jsonc` and regenerate types:
   ```bash
   pnpm typegen
   ```
4. Apply migrations to the new database before you deploy:
   ```bash
   pnpm db:apply-prod                             # production binding
   npx wrangler d1 migrations apply DB --remote --env staging
   ```
   - Use `npx wrangler d1 info <NAME>` or `npx wrangler d1 list` to confirm bindings.
   - Capture the output from `npx wrangler d1 migrations list DB --remote --env <env>` as evidence in the launch ticket.

### 2.2 Provision Cloudflare R2
1. Create buckets for each environment (choose the appropriate jurisdiction for compliance requirements):
   ```bash
   npx wrangler r2 bucket create rr7-better-auth
   npx wrangler r2 bucket create rr7-better-auth-staging
   ```
2. Update `wrangler*.jsonc` `r2_buckets` entries with the new bucket names/bindings and run `pnpm typegen`.
3. Validate access by uploading and listing a test object:
   ```bash
   echo "smoke-test" | npx wrangler r2 object put rr7-better-auth/test.txt
   npx wrangler r2 object get rr7-better-auth/test.txt
   npx wrangler r2 object delete rr7-better-auth/test.txt
   ```
4. Ensure retention/SLA requirements are documented (e.g., versioning, lifecycle policies) in the release ticket.

### 2.3 Configure Google OAuth Redirects
1. In the Google Cloud Console, open `APIs & Services` → `Credentials` and create (or edit) the OAuth 2.0 Client ID used by Polaris.
2. Add each environment domain to **Authorized JavaScript origins**; they must align with the deployed `BETTER_AUTH_URL`, for example:
   - `https://polaris-staging.example.com`
   - `https://polaris.example.com`
   - Include the Workers.dev fallbacks (e.g., `https://polaris-staging.<account>.workers.dev`) if you rely on them for testing.
3. Add the matching **Authorized redirect URIs** for every origin using the Better Auth callback path:
   - `https://polaris-staging.example.com/api/auth/callback/google`
   - `https://polaris.example.com/api/auth/callback/google`
4. Store the resulting `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as Cloudflare secrets per environment:
   ```bash
   pnpm env:push -- --env staging   # includes GOOGLE_CLIENT_* values
   pnpm env:push -- --env production
   ```
5. Redeploy or restart workers so the updated credentials are in effect before running smoke tests.

---

## 3. Deployment Workflow
### 3.1 Build & Test Locally
```bash
pnpm lint
pnpm test
pnpm build
```

### 3.2 Apply Database Migrations
```bash
# Production (during maintenance window)
pnpm db:apply-prod

# Staging (run manually with the staging environment flag)
npx wrangler d1 migrations apply DB --remote --env staging
```

### 3.3 Deploy Workers
There are multiple workers; deploy them individually or via CI.

#### Option 1: Deploy All Workers at Once (Recommended)
```bash
# Deploy all workers to staging
pnpm deploy:all:staging

# Deploy all workers to production
pnpm deploy:all:production

# Dry-run to see what will be deployed
pnpm deploy:all:dry-run

# Deploy to default environment (production)
pnpm deploy:all
```

The deploy-all script automatically:
- Builds the React Router app
- Finds all `wrangler*.jsonc` configs
- Deploys each worker in the correct order
- Reports deployment status for each worker

#### Option 2: Deploy Workers Individually
```bash
# App shell
wrangler deploy --env staging

# API worker
wrangler deploy --config wrangler.api.jsonc --env staging

# Document worker
wrangler deploy --config wrangler.doc.jsonc --env staging

# AI worker
wrangler deploy --config wrangler.ai.jsonc --env staging

# Notifications worker
wrangler deploy --config wrangler.notifications.jsonc --env staging

# Payments worker
wrangler deploy --config wrangler.payments.jsonc --env staging

# Campaign export worker
wrangler deploy --config wrangler.exports.jsonc --env staging

# Automated payout worker
wrangler deploy --config wrangler.payouts.jsonc --env staging

# Cohort matcher worker
wrangler deploy --config wrangler.cohorts.jsonc --env staging

# Analytics workers
wrangler deploy --config wrangler.analytics-cost.jsonc --env staging
wrangler deploy --config wrangler.analytics-stream.jsonc --env staging
```

For production, substitute `--env production`. Capture each `deployment_id`/version hash returned by Wrangler.

### 3.4 Versioned Deployments (Wrangler Versions API)
```bash
pnpm deploy:version          # upload new version (preview)
pnpm deploy:promote          # promote after validation
wrangler versions list --environment production
wrangler versions deploy --hash <HASH>   # promote specific hash
```

---

## 4. Post-Deploy Verification
1. Run smoke tests:
   ```bash
   pnpm test
   pnpm loadtest              # lower concurrency for production smoke (e.g., 4 for 60s)
   ```
2. Tail logs for critical workers:
   ```bash
   wrangler tail --worker polaris-api --format=json --environment production
   ```
3. Confirm SLO dashboard metrics are populating (see `docs/operations/slo-dashboard.md`).
4. Verify queuing and background tasks:
   - Trigger a document upload to ensure doc/AI workers consume messages.
   - Submit a payment batch with sandbox data to validate the payments worker.
   - Queue a campaign export job (dashboard action or direct DB insert) and confirm `polaris-exports` processes it.
   - Allow the payout worker cron to execute (or hit `/health`) and confirm new pending ledger entries are batched + enqueued.
   - Run the cohort matcher worker (wait for cron or call `/health`) and confirm `campaign_matches` reflects the expected patient invites.

---

## 5. Rollback Ready
- Keep the previous deployment hash handy (`wrangler versions list`).
- Follow `docs/operations/rollback-playbook.md` for coordinated rollback, including database restoration steps when necessary.

---

## 6. CI/CD Recommendations
- Automate `pnpm lint`, `pnpm test`, and `pnpm build` before deployment. The existing pipeline in `.github/workflows/pull-request-validation.yaml` is a good template (checkout → pnpm install → `pnpm typegen` → `pnpm lint` → `pnpm test`).
- Use the deployment workflow `.github/workflows/deploy.yaml` to promote releases via `workflow_dispatch`. It validates, builds, and runs the Wrangler deploy commands against the chosen Cloudflare environment.
- Use environment-specific API tokens tied to minimal scopes (Workers KV, D1, Queues, etc.).
- Cache `pnpm` store between jobs to speed up builds.
- Gate production deploys behind manual approvals referencing the Launch Checklist.
- For automated releases, extend GitHub Actions with a deploy job that:
  1. Completes the validation steps above.
  2. Builds assets (`pnpm build`) and archives them as workflow artefacts if needed.
  3. Runs Wrangler deploy commands with environment-scoped secrets (e.g., `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, per-environment `METRICS` dataset IDs).
  4. Publishes the promoted worker hash back to the release ticket or Slack via workflow outputs.

---

## 7. Monitoring & Alerting
- Ensure cost/streaming monitors (`workers/analytics/*`) are deployed and scheduled.
- Confirm alert deliveries in the target channel before and after release.
- Use `wrangler tail --metrics` (beta) or the SLO dashboard heatmap to spot anomalies immediately after deployment.

---

## 8. Reference
- Local workflows: `docs/operations/local-development.md`
- Load testing: `docs/operations/load-test.md`
- Security sign-off: `docs/operations/security-review.md`
- Launch checklist: `docs/operations/launch-checklist.md`
- Rollback: `docs/operations/rollback-playbook.md`
