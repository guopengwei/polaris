# R&D Contribution & Reward Redesign — Task List

## Data Model, Seeds & Config
- [x] Update `app/lib/database/schema.ts` + generate Drizzle migrations to add missing campaign metadata (requestor type, purpose, usage type, expanded cohort JSON) and align with legacy spec.
- [x] Introduce standalone `payment_records`/`disbursements` table modeled after legacy schema; wire to `reward_ledger_entries` via foreign keys.
- [x] Extend `data_exports` with storage + delivery metadata (`r2Key`, `exportFormat`, signed URL timestamps) so exports migrate off inline JSON blobs.
- [x] Capture consent audit evidence by adding IP address, user agent, payload hashes, and `consent_events` writers; ensure schema + drizzle types reflect additions.
- [x] Regenerate seeds in `app/lib/database/seed.sql` to populate academic vs commercial campaigns, eligible matches, baseline rewards, and consent history for demos.
- [x] Update `config/env.manifest*.json` and `.dev.vars.example` with any new secrets introduced by the redesign (non-secret config now lives in `wrangler*.jsonc`).

## Domain Services & APIs
- [x] Port/implement a unified `campaigns.server.ts` service that mirrors `CampaignManagerService` responsibilities (create, consent toggle, anonymized export, reward status updates) using the new schema.
- [x] Surface Remix loader+action endpoints (or `/workers/api` routes) for: listing active campaigns, toggling consent, launching export jobs, and acknowledging payouts—reusing validation+auth guards.
- [x] Replace `getMarketplaceSnapshot` call sites to use the new service responses (campaigns, consents, rewards, exports, payment batches, cohort matches) and remove redundant normalization logic.
- [x] Introduce shared PHI anonymization helpers (date shifting + `anonymizeText`) accessible to Remix routes and Cloudflare workers; add unit tests for deterministic output.
- [x] Emit structured audit logs (existing `audit_logs` or new table) for every domain mutation; ensure actions send payloads to `consent_events`/notifications.

## Workers, Queues & Automation
- [x] Implement a campaign export queue/worker that processes `campaign_export_jobs`, builds anonymized payloads, uploads to R2, and updates `data_exports` + validation results.
- [x] Build a reward payout worker that batches `reward_ledger_entries` into `payment_batches`, calls configured processor/Tango APIs, and reconciles `payment_records`.
- [x] Add a nightly cohort matcher job that reads `campaign_cohort_filters`, evaluates patient data, and refreshes `campaign_matches` to keep invites accurate.
- [x] Wire failure handling + retries into new workers (use `integration_dead_letters`, alerting, notifications) to match legacy operational expectations.

## Patient & Admin Experience
- [x] Refactor `app/routes/dashboard/data-marketplace.tsx` loader/action wiring so consent toggles, reward exports, and batch info reflect live data; maintain optimistic UI + toast feedback.
- [x] Bring forward the legacy “Contribute to Research” summary cards (earnings, active consents, privacy assurances) into the Remix dashboard with translation hooks.
- [x] Add Remix components/forms for consent revocation reasons, payout references, and export downloads; ensure accessibility + keyboard flows.
- [x] Build/extend an admin dashboard (route + API) to manage campaigns, review consents, trigger exports, queue payouts, and view audit logs end-to-end.
- [x] Add caregiver workspace marketplace tab to review campaigns, trigger exports, and monitor export history for each patient.

## Compliance, Migration & Testing
- [x] Expand Vitest coverage for the new service layer (consent toggles, anonymization, reward state machine) plus integration specs for queue workers using `tests/mocks`.
- [x] Document architecture, runbooks, and deployment steps for the redesigned flow in `docs/` (include env changes, worker commands, troubleshooting).
