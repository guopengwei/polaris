# Rollback Playbook

This playbook restores the previous stable version of Polaris when the go/no-go criteria fail or regressions are detected post-release.

---

## 1. Decision Gate
- Trigger: Automated monitors breach SLOs, payment reconciliation fails, or security incidents occur.
- Required approvals: Incident commander + product owner + platform lead.
- Reference documentation: `docs/operations/security-review.md`, `docs/operations/load-test.md`, SLO dashboard.

---

## 2. Immediate Stabilisation
- [ ] Freeze deployments (`wrangler versions pause` or block CI merges).
- [ ] Notify stakeholders through the alerts channel and incident room.
- [ ] Capture diagnostics:
  - Export relevant metrics from Analytics Engine (use the SLO dashboard panels).
  - Tail logs for API/doc/AI/payments/exports/payout/cohort workers (`wrangler tail --worker <name> --format json --sampling-rate 1.0`).

---

## 3. Rollback Procedure
1. **Promote previous worker version**
   ```bash
   wrangler versions list --environment production
   wrangler versions deploy --hash <PREVIOUS_DEPLOY_HASH>
   ```
2. **Revert queue/scheduled workers**
   - Payments worker: `wrangler deploy --config wrangler.payments.jsonc --version <previous>`
   - Campaign export worker: `wrangler deploy --config wrangler.exports.jsonc --version <previous>`
   - Payout worker: `wrangler deploy --config wrangler.payouts.jsonc --version <previous>`
   - Cohort matcher worker: `wrangler deploy --config wrangler.cohorts.jsonc --version <previous>`
   - Analytics monitors: same command using `wrangler.analytics-*.jsonc`.
3. **Restore database state (if required)**
   - For schema-only migrations, run rollback script `drizzle-kit revert --tag <tag>`.
   - For data-impacting migrations, execute the paired rollback SQL kept in `drizzle/rollback/`.
4. **Rehydrate caches**
   - Clear partial LLM cache entries (`LLM_CACHE_PURGE=1 pnpm env:push -- --env production --dry-run` to review).
   - Purge R2 staging buckets if corrupted ingestion data triggered the rollback.

---

## 4. Verification After Rollback
- Run smoke tests:
  - `pnpm test` (with `GEMINI_LIVE_TEST=1` when connectivity is restored).
  - `pnpm loadtest` with reduced concurrency to confirm baseline stability.
- Check dashboards:
  - Ensure error heatmap drops back to normal levels.
  - Payments throughput panel reflects the previous deployment behaviour.
- Confirm payments queue depth is draining and no new failures are recorded.

---

## 5. Communication & Follow-up
- Provide status update in the incident room and stakeholder channel.
- File a retrospective issue that captures:
  - Root cause & contributing factors.
  - Fix-forward tasks with owners and timelines.
  - Required monitoring or test coverage changes.
- Once stabilised, unfreeze deployments and restart the go/no-go process with remediation actions tracked in `docs/migration-tracker.md`.
