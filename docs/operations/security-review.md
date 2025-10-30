# Security Review Checklist

Use this checklist during Phase 6 release readiness. Complete every item and record evidence (links, screenshots, issue references) in the release tracking ticket.

---

## Application & Infrastructure
- [ ] Verify Cloudflare Worker bindings:
  - `wrangler*.jsonc` only reference the expected queues, D1 databases, KV namespaces, R2 buckets, and Analytics datasets.
  - `scripts/env/check.mjs` passes for the target environment (staging & production).
- [ ] Confirm `.dev.vars` and production secrets are rotated (Better Auth, Gemini, payment provider keys, webhook secrets).
- [ ] Review access controls for the Analytics datasets and queues (principle of least privilege).

## Authentication & Session Hardening
- [ ] Ensure Better Auth session settings (`SESSION_*_SECONDS`) match policy requirements.
- [ ] Re-run `pnpm test` focusing on `tests/auth.integration.test.ts`; capture artefacts for audit.
- [ ] Validate that refresh token rotation and session revocation flows are operational (manually sign in/out in staging).

## Data Protection
- [ ] Inspect Drizzle migrations and confirm no sensitive columns are stored in plaintext (LLM cache encryption keys, payment metadata).
- [ ] Confirm R2 buckets and AI cache storage enforce access policies (read/write scoped to workers only).
- [ ] Review logging output (`wrangler tail --format=json`) to ensure no PII/PHI is emitted outside the secure dataset.

## Third-party Integrations
- [ ] Gemini API: quotas, billing caps, and alert emails configured.
- [ ] Payment provider: validate API key scope, IP allow-list, and webhook secret handshake.
- [ ] Notifications channels (email/SMS) still honour unsubscribe preferences.

## Monitoring & Incident Response
- [ ] Import the SLO dashboard (`docs/operations/dashboards/polaris-slo.jsonc`) into the production analytics account.
- [ ] Validate cost and streaming monitors fire (temporarily lower thresholds in staging to trigger alerts).
- [ ] Test alert routing by sending a synthetic notification through `@workers/shared/alerts.notify`.
- [ ] Confirm on-call rotation and escalation paths are documented (`docs/phase6-observability.md` references).

## Compliance & Documentation
- [ ] Update `docs/migration-tracker.md` with security review status and outstanding risks.
- [ ] Export a snapshot of the SLO dashboard and attach it to the go/no-go packet.
- [ ] Record any deviations or temporary exceptions with a mitigation timeline.
