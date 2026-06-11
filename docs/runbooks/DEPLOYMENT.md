# Polaris Deployment Runbook

This runbook covers the procedures for deploying the Polaris application to staging and production environments. Polaris uses a microservices architecture on Cloudflare Workers, meaning multiple workers must be deployed in a specific order.

## Prerequisites

1. Access to the Cloudflare dashboard and an authenticated local `wrangler` CLI (`npx wrangler login`).
2. All required environment variables and secrets must be configured in `.dev.vars` (or available via Cloudflare dashboard).
3. Ensure you are on the `main` branch and have pulled the latest changes.

## 1. Environment Verification

Before deploying, ensure your environment variables match the expected manifest.

```bash
# Validate your local .dev.vars file
pnpm env:check
```

If you have added new secrets, push them to the target environment first:
```bash
# For staging
pnpm env:push:staging

# For production
pnpm env:push:production
```

## 2. Deploying to Staging

It is highly recommended to deploy to staging before production to catch integration issues.

```bash
# Deploy all workers to staging
pnpm deploy:all:staging
```

This script will automatically sequence the deployments:
1. **Service Workers**: Guideline, Deep Search, AI, Doc, API, and Second Opinion.
2. **Main Application**: React Router frontend (builds first, then deploys).
3. **Operational Workers**: Payments, Notifications, PDF, Pro Reports, Gemini Proxy, Trials, Payouts, Cohorts, Exports, Molecular Tumor Board, and Cleanup.
4. **Analytics Workers**: The merged `wrangler.analytics.jsonc` dispatcher first, then the five legacy analytics configs while the cutover overlap is still active.

## 3. Deploying to Production

When staging is verified, you can proceed with the production deployment.

### Dry Run (Optional but recommended)
```bash
pnpm deploy:all:dry-run
```

### Production Deploy
```bash
pnpm deploy:all:production
```

## 4. Post-Deployment Verification

1. **Check the frontend:** Visit the main Polaris application URL to ensure it loads.
2. **Verify Auth:** Attempt to log in with an existing account.
3. **Check Cloudflare Dash:** Ensure no workers are showing crash loops in the Cloudflare dashboard.
4. **Smoke Tests:** Check `polaris-analytics` logs after the deployment. In non-production environments, the smoke monitor is enabled through `wrangler.analytics.jsonc`; legacy smoke-worker logs only matter while the overlap configs are still deployed.

## 5. Analytics Monitor Cutover

`wrangler.analytics.jsonc` is the canonical analytics worker. It combines the cost, queue reliability, smoke, streaming, and document-ingestion monitors under the `polaris-analytics` Worker. The five `wrangler.analytics-*` configs remain in the repository for the overlap window only.

Use this sequence when cutting over a target environment:

1. Push `ANALYTICS_API_TOKEN` to `polaris-analytics` with the normal secret push flow.
2. Deploy `wrangler.analytics.jsonc`.
3. Observe one full cron cycle for the target environment. Duplicate alerts are acceptable while old and new monitors overlap.
4. Delete the legacy analytics Workers in that same environment. For production, use the commands as shown; for named Wrangler environments, append `--env staging` or `--env development`.

   ```bash
   pnpm exec wrangler delete polaris-analytics-cost
   pnpm exec wrangler delete polaris-analytics-streaming
   pnpm exec wrangler delete polaris-analytics-doc-ingestion
   pnpm exec wrangler delete polaris-analytics-queue-reliability
   pnpm exec wrangler delete polaris-analytics-smoke
   ```

5. After all target environments are cut over, remove the legacy `wrangler.analytics-*` configs and per-monitor `export default` blocks in a cleanup commit.

## Troubleshooting Deployments

- **Authentication Errors:** If you see `wrangler` auth errors, run `npx wrangler login`.
- **Missing Secrets:** If a worker crashes immediately, it might be missing a newly added secret. Rerun `pnpm env:push:production`.
- **Build Failures:** Ensure `pnpm run build` succeeds locally before attempting to deploy.
