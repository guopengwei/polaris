# Cloudflare Deployment Guide

Use this guide when promoting Polaris from local/staging builds to production. It covers environment configuration, deployment commands, verification steps, and rollback guidance (complementing `docs/operations/rollback-playbook.md`).

---

## 1. Environments & Branching
- **Staging** mirrors production bindings with sandbox credentials. Deploy every PR or release candidate here first.
- **Production** uses the same Wrangler configs (`wrangler*.jsonc`) but secrets are managed through Cloudflare.
- Recommended branching model: `main` (production), `develop` or release branches for staging. Tag releases with the worker version hash from Wrangler.

---

## 2. Environment Configuration Checklist
1. Ensure `config/env.manifest.json` reflects all required variables/secrets.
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
4. Validate queue, KV, R2, D1 bindings in each `wrangler*.jsonc` file. Do not commit real IDs; maintain them locally or via secrets manager.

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
# Staging
pnpm db:apply-prod --env staging

# Production (during maintenance window)
pnpm db:apply-prod --env production
```

### 3.3 Deploy Workers
There are multiple workers; deploy them individually or via CI.

```bash
# App shell
wrangler deploy --env staging

# API worker
wrangler deploy --config wrangler.api.jsonc --env staging

# Document worker
wrangler deploy --config wrangler.doc.jsonc --env staging

# Continue for AI, notifications, payments, analytics-cost, analytics-stream...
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
