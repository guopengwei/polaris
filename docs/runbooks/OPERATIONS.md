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
If a document upload seems "stuck" in a queued or processing state, inspect
`documents.status`, `documents.status_version`,
`document_processing_jobs.status`,
`document_processing_jobs.current_stage`, `last_error`,
`queue_enqueued_at`, `queue_enqueue_error`, and the related
`document_upload_attempts.status` before changing anything.

Do not manually reset `documents.status` to force progress. Document status
updates are guarded by job recency and legal transitions, and manual edits can
reintroduce stale writer races.

For local or controlled recovery, use the recovery script:

```bash
# Scans the DB for stuck jobs and automatically re-queues them
pnpm queue:process-stuck
```

For production stranded-enqueue cases, the document worker scheduled handler
runs every 5 minutes and re-enqueues eligible queued jobs whose R2 object and
`job_payment_records` row exist but whose `queue_enqueued_at` is still null. If
that sweep is not running, deploy or inspect `wrangler.doc.jsonc` and the
document worker logs before mutating rows.

The sweep intentionally skips jobs without the expected R2 object or payment
record. Those cases need source-file/payment investigation, not a blind queue
send.

### Document Upload Retry Semantics

Document upload clients send a patient-scoped idempotency key. If the client
times out or receives an enqueue error, retrying with the same key should return
the existing document or preserve the same recoverable attempt instead of
double-charging.

Expected durable states:

- `document_upload_attempts.status = 'initializing'`: attempt started but the
  file/job may not be fully durable yet.
- `binary_stored`: R2 object exists and D1 has enough state to continue.
- `queued`: queue send was attempted or completed.
- `recovered`: the scheduled sweeper re-enqueued the job.
- `failed`: terminal upload setup failure; check `last_error`.

### Document Insight Artifact Backfill

New document insights store extracted text and markdown in R2, with D1 columns
holding artifact keys plus legacy fallback text. Existing rows may still have
large legacy D1 text without artifact keys. Enumerate those rows in bounded
batches first:

```bash
node scripts/backfill-document-insight-artifacts.mjs --limit=25
node scripts/backfill-document-insight-artifacts.mjs --remote --limit=25
```

After confirming the backlog size, migrate production rows explicitly:

```bash
node scripts/backfill-document-insight-artifacts.mjs --remote --write --all --limit=500 --concurrency=8
```

The script is bounded by a maximum 500-row batch. Write mode stores deterministic
R2 objects and then updates D1 pointers with bounded statements, so a failed
batch can be retried without relying on D1 transactions. Verify document detail
full-text loading plus molecular tumor board source loading after production
batches.

### Document Date Provenance Backfill

To ensure historical documents accurately reflect their clinical dates rather than upload timestamps, use the provenance scripts:

```bash
# Audit current document date provenance without writing
node scripts/audit-document-date-provenance.mjs

# Perform a bounded backfill of legacy document dates
node scripts/backfill-document-date-provenance.mjs --limit=100
```
Run these scripts to align older documents and extracted biomarkers with the new chronological timelines.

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
