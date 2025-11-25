# R&D Contribution Marketplace — Architecture & Runbook

_Last updated: 2025-01-08 07:49 UTC_

The Polaris data marketplace merges patient-facing Remix routes with a Cloudflare worker mesh (export, payout, payments, cohort). This runbook documents the moving parts so operations can triage issues without diving into source.

## System Overview

```
Patient UI → Remix loaders/actions → data-marketplace service
                        │
                        ├─ write consent + audit records (D1)
                        ├─ schedule campaign exports (CAMPAIGN_EXPORT_QUEUE)
                        └─ display worker state (exports, rewards, batches)

Workers:
- workers/exports (queue) → anonymize data, upload to R2, update `campaign_export_jobs`
- workers/payouts (cron) → read pending `reward_ledger_entries`, call `createPaymentBatchForCampaign`, enqueue payment jobs
- workers/payments (queue) → call provider API and reconcile batches/items
```

Shared DB tables: `data_campaigns`, `patient_consents`, `reward_ledger_entries`, `payment_batches`, `payment_batch_items`, `payment_records`, `campaign_export_jobs`, `consent_events`, `support_audit_entries`, `integration_dead_letters`.

## Environment & Configuration

| Component | Config file | Non-secret vars | Secrets |
| --- | --- | --- | --- |
| Remix app | `.dev.vars`, `config/env.manifest*.json` | `CAMPAIGN_EXPORT_QUEUE`, `PAYMENT_QUEUE`, `PAYMENT_AUTOMATION_PROCESSOR`, `PAYMENT_AUTOMATION_USER_ID` | `PAYMENT_PROVIDER_BASE_URL`, `PAYMENT_PROVIDER_KEY`, `ALERTS_WEBHOOK_URL` |
| workers/exports | `wrangler.exports.jsonc` | `ENVIRONMENT` | `ALERTS_WEBHOOK_URL` |
| workers/payouts | `wrangler.payouts.jsonc` | `PAYMENT_AUTOMATION_USER_ID`, `PAYMENT_AUTOMATION_PROCESSOR` | `ALERTS_WEBHOOK_URL` |
| workers/payments | `wrangler.payments.jsonc` | `PAYMENT_PROVIDER_BASE_URL` | `PAYMENT_PROVIDER_KEY`, `PAYMENT_WEBHOOK_SECRET` |

After editing configs run `pnpm typegen` to regenerate bindings.

## Operational Flows

### Consent & Audit
1. Patient toggles consent → `toggleCampaignConsent` writes/updates `patient_consents`, logs `consent_events`, emits `support_audit_entries` with action `GRANTED/REVOKED_CAMPAIGN_CONSENT`.
2. IP/User-Agent captured from headers; revocation reason saved on consent + audit metadata.

### Campaign Exports
1. Remix action posts `request-export` which enqueues `CAMPAIGN_EXPORT_QUEUE`.
2. `workers/exports` consumes, marks job `processing`, invokes `generatePatientDataExport`, writes R2 + `campaign_export_jobs`.
3. Failures mark job `failed`, insert `integration_dead_letters` (`queue = polaris-campaign-exports`), and alert `campaign_export.dead_letter`.
4. Patient/caregiver UI polls loader to render download links (signed URLs + expiry stored on job record).

### Payout Automation
1. Cron triggers `workers/payouts.scheduled` every 30 min.
2. Worker queries pending `reward_ledger_entries` lacking `payment_batch_items` (max 5 per run).
3. `createPaymentBatchForCampaign` writes batch/items/records, enqueues `PAYMENT_QUEUE` message (metadata includes `campaignId`, `itemCount`).
4. Campaign-level failures log DLQ row (`queue = polaris-payouts`) and alert `payouts.dead_letter`. Worker throws if any failures occurred to keep telemetry loud.

### Payment Processor Worker
1. `workers/payments` consumes queue messages, fetches batch, POSTs to provider using `PAYMENT_PROVIDER_BASE_URL/KEY`.
2. Success → update batch/item status, metadata, provider reference. Failure → retry/backoff, mark batch/items failed if non-retryable, alert `payment-worker` channel.

## Runbook / Troubleshooting

| Symptom | Checks | Remediation |
| --- | --- | --- |
| Consent toggle fails | Inspect Remix logs + `support_audit_entries`. Ensure `patient_consents` row exists. | Retry; otherwise seed row manually and log audit entry. |
| Export stuck queued | Inspect `campaign_export_jobs` + `integration_dead_letters` for `polaris-campaign-exports`. Tail worker logs. | Requeue job via Wrangler; rerun worker after fix. |
| Payouts stuck pending | Query `reward_ledger_entries` joined to `payment_batch_items`. Tail `workers/payouts` logs, check `integration_dead_letters`. | Confirm cron deployed, queue binding present, automation user valid admin. |
| Payment batch stuck pending | Check `payment_batches.metadata.lastError`, run `tests/payments.worker.test.ts` locally. | Fix provider settings, requeue payment job. |

## Deployment Checklist
1. Update env manifests when introducing new vars (queues, processors, provider endpoints) and sync `.dev.vars.example`.
2. Edit worker configs + run `pnpm typegen`.
3. Verify DB seeds (`payout_test_*` fixtures) and migrations.
4. Run coverage suites:
   ```bash
   pnpm vitest run tests/anonymization.phi.test.ts \\
     tests/data-marketplace.server.test.ts \\
     tests/campaign-export.worker.test.ts \\
     tests/payout-worker.test.ts
   pnpm biome check app/lib/services/*.ts workers/**/*.ts
   ```
5. Deploy via `pnpm deploy:all` or targeted `wrangler deploy` commands.
6. Post-deploy: verify patient dashboard summary cards, export downloads, caregiver marketplace, and scheduled payout logs.

## References
- UI: `app/routes/dashboard/data-marketplace.tsx`
- Admin UI: `app/routes/admin/dashboard.tsx`
- Services: `app/lib/services/data-marketplace.server.ts`, `payment-batches.server.ts`
- Workers: `workers/exports`, `workers/payouts`, `workers/payments`
- Tests: coverage added under `tests/anonymization.phi.test.ts`, `tests/data-marketplace.server.test.ts`, `tests/campaign-export.worker.test.ts`, `tests/payout-worker.test.ts`
