# Polaris Operations & Queue Management Runbook

This runbook covers day-to-day operations, queue processing, and environment configuration for Polaris.

## 1. Environment Variables Configuration

Polaris uses a strict manifest-based approach to environment variables to ensure consistency across the microservices architecture.

### Setup a New Environment
1. Generate the template: `pnpm env:generate`
2. Copy to `.dev.vars`: `cp .dev.vars.example .dev.vars`
3. Fill in your secrets (e.g., `GEMINI_API_KEY`, `BETTER_AUTH_SECRET`, etc.).
4. Validate: `pnpm env:check`

### Adding a New Secret
1. Add the secret key to `config/env.manifest.json`.
2. Map it to the relevant workers in `scripts/env/push-secrets.mjs`.
3. Add the value to your `.dev.vars`.
4. Run `pnpm env:push` to sync it to the remote workers.

## 2. Queue Management

Polaris relies heavily on Cloudflare Queues for asynchronous AI tasks. Sometimes documents can get stuck or jobs fail.

### Processing Stuck Documents
If a document upload seems "stuck" in a processing state for more than 5 minutes, use the recovery script.
```bash
# Scans the DB for stuck jobs and automatically re-queues them
pnpm queue:process-stuck
```

### Replaying Dead Letters
If guideline jobs fail completely, they end up in a dead letter queue.
```bash
# Replay pending dead letters for the guideline worker
pnpm queue:replay:guideline-dead-letters -- \
  --worker-url=https://polaris-guideline.<subdomain>.workers.dev \
  --api-key=<API_AUTH_TOKEN>
```
*Note: Replace `<subdomain>` and `<API_AUTH_TOKEN>` with your environment's actual values.*

### Local Queue Processing (Debugging)
To manually step through the local queue processing logic during development:
```bash
pnpm queue:process
```

## 3. i18n Translation Scanning

Before releasing a new feature, scan the codebase for hardcoded English strings that need to be localized.
```bash
pnpm i18n:scan
```
If the scanner flags a string that should deliberately NOT be translated (e.g., an API key or brand name), use `// i18n-scan-ignore` on the same line in the source code.

## 4. Performance Load Testing

Before major infrastructure changes, run a load test against the API to ensure no performance regressions.

```bash
# Basic test against local API
pnpm loadtest

# Target production/staging with custom duration and concurrency
TARGET_BASE_URL=https://api.polaris.health DURATION_SECONDS=120 CONCURRENCY=16 pnpm loadtest
```
*Output will provide P95 latency metrics and an error breakdown.*
