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
1. **Service Workers**: Guideline, Deep Search, AI, Doc, API.
2. **Main Application**: React Router frontend (builds first, then deploys).
3. **Queue Consumers**: Payments, Notifications.
4. **Analytics Workers**: Cost, Stream, Doc Ingestion, Queue, Smoke.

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
4. **Smoke Tests:** If the smoke worker (`wrangler.analytics-smoke.jsonc`) is enabled in your environment, check its logs for any immediate failure alerts.

## Troubleshooting Deployments

- **Authentication Errors:** If you see `wrangler` auth errors, run `npx wrangler login`.
- **Missing Secrets:** If a worker crashes immediately, it might be missing a newly added secret. Rerun `pnpm env:push:production`.
- **Build Failures:** Ensure `pnpm run build` succeeds locally before attempting to deploy.
