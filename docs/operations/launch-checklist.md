# Launch Readiness & Go/No-Go Checklist

Complete this checklist before promoting Phase 6 changes to production. Capture evidence (links, screenshots, command output) for each item and attach it to the release ticket.

---

## Observability & SLOs
- [ ] SLO dashboard imported and dashboards labelled (`polaris_slo_prod`, `polaris_slo_staging`).
- [ ] Cost monitor (`workers/analytics/cost-monitor.ts`) executed in staging – alert received in Slack/Teams.
- [ ] Streaming monitor thresholds verified – synthetic alert raised and resolved.
- [ ] Metrics dataset retention policy confirmed (minimum 30 days).

## Functional Validation
- [ ] `pnpm test` ✅ in staging with production-like `.dev.vars`.
- [ ] `pnpm loadtest` executed against staging with ≥ 10 concurrency for ≥ 120s; success rate ≥ 99.5%, p95 latency ≤ SLO target.
- [ ] Payments worker processed a staging batch end-to-end (using sandbox credentials).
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
