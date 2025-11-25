# Support Workspace Worker/Binding Plan

_Last updated: 2025-11-22 11:35 UTC_

This document aligns the Cloudflare worker mesh with the new support workspace requirements, detailing binding changes and shared event contracts.

## 1. Binding Updates by Worker
| Worker | File | Changes |
| --- | --- | --- |
| API Router (`workers/api`) | `wrangler.api.jsonc` | Add `D1_SUPPORT_AUDIT` (points to new support audit table) and `ATTENTION_EVENTS_KV` for caching queue payloads. Expose `SUPPORT_QUEUE_STREAM` durable object/SSE binding. |
| Notifications (`workers/notifications`) | `wrangler.notifications.jsonc` | Add queue binding `SUPPORT_NOTIFICATIONS_QUEUE`, email provider secrets, and read access to `ATTENTION_EVENTS_KV` for cleared events. |
| Audit Export (`workers/doc` or new `workers/audit`) | `wrangler.analytics-doc-ingestion.jsonc` (or new) | Mount `SUPPORT_AUDIT` D1 + `AUDIT_EXPORT_R2` bucket for CSV exports. |
| Guideline | `wrangler.guideline.jsonc` | Publish `patient_attention.created` events into shared queue when guideline alerts trigger. |
| Cron (new) | `wrangler.invite-monitor.jsonc` | Sweep pending invites close to `invitation_expires_at`, emitting `caregiver.invite_expiring`. |

After editing the configs, run:
```bash
pnpm typegen
```
to regenerate `@workers/shared/bindings` and keep TS types aligned.

## 2. Event Contracts
Source of truth in `app/lib/constants/notifications.ts` and mirrored in `@workers/shared/events.ts` (to be created). Standard payloads:
```ts
type PatientAttentionCreated = {
  type: "patient_attention.created";
  payload: {
    eventId: string;
    patientId: string;
    reason: AttentionReason;
    severity: AttentionSeverity;
    detectedAt: string;
  };
};
```
- API worker emits events when loaders/actions mutate attention status.
- Notifications worker listens for the subset that require fan-out (invites, role changes, critical attention).
- Audit worker records every event in `support_audit_entries` for compliance.

## 3. SSE / Realtime Flow
1. API worker exposes `GET /api/support/queue/stream` using Durable Object or `fetcher.subscribe` to broadcast JSON patches.
2. When `patient_attention_events` mutates, service code enqueues `patient_attention.created|cleared` events.
3. Queue stream worker invalidates `ATTENTION_EVENTS_KV` entries and pushes SSE message `{ type: "queue:update", payload: PatientQueueItem }`.
4. Frontend reconnect logic uses `Last-Event-ID` to ensure at-least-once delivery.

## 4. Deployment Checklist
- [ ] Update listed `wrangler.*.jsonc` files with new bindings/secrets.
- [ ] Run `pnpm typegen` and verify `git diff` only touches generated binding files.
- [ ] Add integration tests in `tests/workers/notifications.test.ts` (or new) covering event-to-email pipeline.
- [ ] Document fallback plan (feature flags) in the relevant `wrangler*.jsonc` `vars` sections and reference it in `config/env.manifest.json` (secrets only).
