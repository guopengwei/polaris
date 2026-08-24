# Runtime operations

Operate Polaris from durable state outward: inspect the D1 job/request record,
the referenced R2 object, queue/Worker logs, and PHI-safe metrics before taking
action. Prefer the owning sweeper or an idempotent repair script to manual row
changes.

## Environment and secret changes

The variable inventory is `config/env.manifest.json`; secret distribution is
`scripts/env/push-secrets.mjs`.

```bash
pnpm env:generate
pnpm env:check
pnpm env:push:staging
pnpm env:push:production
```

The push commands are remote mutations. Use the staging bootstrap flow for the
normal fail-closed staging policy instead of copying every local provider and
payment secret. See [Configuration](../reference/configuration.md).

## Queue and job triage

For any stuck workflow, capture:

- durable job ID, owning user/patient ID, job type, status, stage, attempt and
  lease timestamps;
- enqueue timestamp/error and idempotency key;
- referenced input version, Patient Snapshot or source-selection hash;
- payment reservation/status where applicable;
- R2 object existence for required source/output keys; and
- safe Worker logs and dead-letter records for the same trace/job ID.

Do not reset status to `queued` or publish an improvised message before checking
the consumer's claim and idempotency rules. A stale writer can otherwise
overwrite a newer result or charge twice.

### Documents

Inspect `documents`, `document_processing_jobs`, `document_upload_attempts`,
the source R2 object, and `job_payment_records`. The document Worker runs a
5-minute sweep for eligible jobs that were persisted but not enqueued. It skips
jobs missing their required R2 object or payment record; resolve those causes
instead of forcing a queue message.

For local or controlled test recovery:

```bash
pnpm queue:process-stuck
```

The upload idempotency key is patient-scoped. A retry with the same key should
reuse the durable attempt/document instead of creating a second charge.

### Guideline dead letters

Use the repository replay command only after classifying the failure and
confirming the target URL/token:

```bash
pnpm queue:replay:guideline-dead-letters -- \
  --worker-url=https://<target-guideline-worker> \
  --api-key=<API_AUTH_TOKEN>
```

The command can create provider traffic and new writes. Use a bounded selection
and verify terminal state after replay.

## Document artifact backfill

Older insight rows may contain inline D1 text without R2 artifact keys. First
enumerate a small batch without writes:

```bash
node scripts/backfill-document-insight-artifacts.mjs --limit=25
node scripts/backfill-document-insight-artifacts.mjs --remote --limit=25
```

An approved production write uses deterministic objects and bounded batches:

```bash
node scripts/backfill-document-insight-artifacts.mjs \
  --remote --write --all --limit=500 --concurrency=8
```

After each batch, verify the document detail full-text endpoint and MTB source
loading. The operation is resumable because object keys are deterministic and
D1 pointer updates are separate bounded statements.

## Document-date provenance

Audit before writing:

```bash
node scripts/audit-document-date-provenance.mjs
node scripts/backfill-document-date-provenance.mjs --limit=100
```

Read each script's options before remote execution and verify timeline and
biomarker chronology on a sample of changed records.

## Analysis rollout and rollback

Report-schema and grounded-evidence flags are independent by engine and several
paths use an exact `"true"` check. The shared LLM job-runtime helper instead
normalizes case and whitespace. Treat the consuming code as authoritative and
write the canonical lowercase value in configuration. Preserve the dependency
order guideline, second opinion, trial matcher, Deep Search, then MTB when
enabling a new shared report contract. Confirm the required migration,
engine-specific release approval, provider policy, PHI-processing gate,
authorization, and billing path independently.

Rollback disables only the affected gate. Keep durable reports, lineage,
upgrade grants, and payment records for audit/retry. Monitor safe counters for
schema rejection, source/citation validation, retries, generation failures,
latency, upgrade state, viewer failures, and export failures.

## Analytics

The merged analytics Worker is canonical. Production schedules are hourly for
cost, every 15 minutes for document ingestion, and every 30 minutes for queue,
streaming, and smoke checks. Staging schedules are disabled. Investigate alert
duplicates against the five legacy overlap Workers before concluding that an
event was emitted twice by one consumer.

## Performance checks

```bash
pnpm loadtest
TARGET_BASE_URL=https://<authorized-target> \
  DURATION_SECONDS=120 CONCURRENCY=16 pnpm loadtest
pnpm perf:route-budgets
```

Remote load tests require explicit authorization and an agreed traffic budget.
Record P95 latency, errors, target version, duration, and concurrency.
