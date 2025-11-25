# Launch Readiness & Go/No-Go Checklist

Complete this checklist before promoting Phase 6 changes to production. Capture evidence (links, screenshots, command output) for each item and attach it to the release ticket.

---

## Cloudflare Resources
- [ ] D1 databases created for staging and production; `wrangler d1 info` output attached and migrations applied (`pnpm db:apply-prod` + `wrangler d1 migrations apply DB --remote --env staging`).
- [ ] R2 buckets created per environment; smoke-test object read/write evidence captured.
- [ ] `wrangler*.jsonc` bindings updated (without secrets) and `pnpm typegen` re-run after binding changes.
- [ ] `.dev.vars` (secrets only) validated against `config/env.manifest.json`; `pnpm env:check` output stored with release notes.

---

## Observability & SLOs
- [ ] SLO dashboard imported and dashboards labelled (`polaris_slo_prod`, `polaris_slo_staging`).
- [ ] Cost monitor (`workers/analytics/cost-monitor.ts`) executed in staging – alert received in Slack/Teams.
- [ ] Streaming monitor thresholds verified – synthetic alert raised and resolved.
- [ ] Metrics dataset retention policy confirmed (minimum 30 days).

## Functional Validation
- [ ] `pnpm test` ✅ in staging with production-like secrets (`.dev.vars`).
- [ ] `pnpm loadtest` executed against staging with ≥ 10 concurrency for ≥ 120s; success rate ≥ 99.5%, p95 latency ≤ SLO target.
- [ ] Payments worker processed a staging batch end-to-end (using sandbox credentials).
- [ ] Campaign export worker consumed a queued job and persisted the export metadata (R2 or D1 verification captured).
- [ ] Payout worker cron ran successfully (either scheduled or manual `/health` trigger) and batched pending ledger entries.
- [ ] Cohort matcher worker completed a refresh (scheduled run or manual verification) and `campaign_matches` reflects expected invitations.
- [ ] Notifications worker delivered a scheduled reminder using staging channels.

## Security & Compliance
- [ ] Security review checklist (`docs/operations/security-review.md`) completed with sign-offs recorded.
- [ ] All secrets rotated and stored in secure vault (Better Auth, Gemini, payment provider, alerts webhook).
- [ ] Data retention & backup strategy updated for D1, R2, Analytics dataset.

## Rollback Preparedness
- [ ] Verified previous worker version hash noted in the release ticket.
- [ ] Rollback playbook walk-through completed (`docs/operations/rollback-playbook.md`).
- [ ] Database rollback scripts validated (`drizzle-kit revert --dry-run` output captured).

## Communication
- [ ] Release notes drafted (highlighting Phase 6 changes).
- [ ] On-call schedule confirmed for the launch window (minimum 24h coverage).
- [ ] Stakeholder go/no-go meeting scheduled with representatives from product, engineering, data, and customer success.

## Final Approval
- [ ] Go decision recorded with timestamp and approvers.
- [ ] Production deploy command executed (`wrangler versions deploy` + worker deploys).
- [ ] Post-deploy monitoring window (≥ 2 hours) staffed; SLO dashboard reviewed at T+15, T+60, T+120 minutes.
