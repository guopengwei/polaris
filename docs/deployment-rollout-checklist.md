# Support Workspace Deployment Rollout Checklist

## Overview
This checklist covers the deployment of the Support Workspace Overhaul (Phases 1-7) to production. Follow these steps sequentially to ensure a safe, compliant rollout.

---

## Pre-Deployment (1-2 days before)

### Code Quality & Testing
- [ ] All Phase 1-7 code is merged to main branch
- [ ] `pnpm test` passes with 100% of test suites passing
- [ ] `pnpm lint` passes with zero errors
- [ ] `pnpm typecheck` passes with zero errors
- [ ] Audit logging tests confirm 100% coverage of specified actions
- [ ] Manual QA completed on staging environment for all user flows

### Database Migrations
- [ ] Review all pending migrations in `drizzle/` directory
- [ ] Verify migrations are idempotent (can be run multiple times safely)
- [ ] Test migrations on staging D1 database: `pnpm db:apply --env staging`
- [ ] Confirm schema changes are backwards compatible
- [ ] Document rollback plan for each migration
- [ ] Take snapshot/backup of production D1 database

**Critical migrations to verify:**
- `support_audit_entries` table exists with proper indexes
- `patient_caregivers` table has all Phase 5 columns
- No breaking schema changes that affect existing routes

### Environment Variables & Secrets
- [ ] Run `pnpm env:check` to validate all required env vars are defined
- [ ] Update production secrets via `pnpm env:push:production`
- [ ] Verify all workers have access to required bindings (D1, R2, KV, Queues)
- [ ] Confirm email notification credentials are valid (Resend API key)
- [ ] Test Gemini API credentials are working in staging

**Required environment variables:**
- `APP_BASE_URL` - Production URL (e.g., https://polaris.dpath.ai)
- `RESEND_API_KEY` - Email notification API key
- `GEMINI_API_KEY` - AI extraction API key
- All worker bindings configured in `wrangler.jsonc`

### Performance & Capacity
- [ ] Run performance benchmarks on staging:
  - Support queue loader <800ms p95 ✓ Target
  - Document preview <500ms p95 ✓ Target
  - Message thread load <400ms p95 ✓ Target
- [ ] Verify D1 indexes are created for audit queries
- [ ] Test with realistic data volumes (simulate 100+ patients, 1000+ documents)
- [ ] Confirm R2 bucket has sufficient capacity
- [ ] Review Cloudflare Workers usage limits and quotas

### Security & Compliance
- [ ] Security team review of audit logging implementation
- [ ] HIPAA compliance verification for all data access patterns
- [ ] Verify all PII is encrypted at rest (D1 and R2)
- [ ] Confirm audit trail is immutable (no update/delete operations)
- [ ] Review permission guards on all new routes
- [ ] Penetration testing completed (if applicable)

---

## Deployment Day

### Build & Deploy Workers (30-45 minutes)

#### 1. Build Application
```bash
pnpm build
```
- [ ] Build completes without errors
- [ ] Review build output for any warnings
- [ ] Confirm bundle size is reasonable (<2MB per worker)

#### 2. Apply Database Migrations
```bash
pnpm db:apply-prod
```
- [ ] Migrations applied successfully
- [ ] Verify schema changes via Cloudflare dashboard
- [ ] Confirm no data loss occurred

#### 3. Deploy All Workers
```bash
pnpm deploy:all:production
```

**Workers to deploy (in order):**
1. [ ] **API Worker** - External API endpoints
2. [ ] **Notification Worker** - Email delivery
3. [ ] **Document Worker** - Document processing
4. [ ] **App Worker** - Main application (deploy last)

**For each worker:**
- [ ] Deployment succeeds with zero errors
- [ ] Verify worker is running via Cloudflare dashboard
- [ ] Check worker logs for startup errors: `wrangler tail --worker <name>`

#### 4. Smoke Tests (Production)
Immediately after deployment, verify critical paths:

**Support Workspace:**
- [ ] Navigate to `/dashboard/support` - queue loads
- [ ] Click into patient workspace - all tabs render
- [ ] View document - preview opens, audit entry created
- [ ] Send message - message delivered, audit entry created
- [ ] Create task - task appears in board, audit entry created

**Caregiver Management:**
- [ ] Navigate to `/dashboard/caregivers` - caregivers list loads
- [ ] Send invitation - email sent, invitation created
- [ ] Update permissions - changes persisted, notification sent
- [ ] Revoke access - caregiver removed, email sent

**Audit Trail:**
- [ ] Verify audit entries appear in Access tab
- [ ] Confirm filtering works (timeframe, resource type)
- [ ] Check actor names and timestamps are correct

---

## Post-Deployment Monitoring (First 24 hours)

### Metrics to Monitor
- [ ] Worker invocation count (expect baseline + new support workspace traffic)
- [ ] Worker error rate (<0.1% target)
- [ ] Database query latency (p95 <500ms)
- [ ] Email delivery success rate (>98%)
- [ ] Queue backlog (should remain near zero)

### Error Monitoring
- [ ] Set up alerts for worker errors via Cloudflare dashboard
- [ ] Monitor Sentry/error tracking for exceptions
- [ ] Watch for failed email notifications in `email_notifications` table
- [ ] Check for stuck queue jobs in `DOCUMENT_QUEUE`, `AI_QUEUE`

### User Feedback
- [ ] Monitor support tickets for new issues
- [ ] Review in-app feedback/bug reports
- [ ] Check analytics for unusual drop-offs or errors
- [ ] Survey support team for usability issues

---

## Feature Flags (If Applicable)

If using feature flags to control rollout:

### Progressive Rollout Schedule
- [ ] **Day 1:** Enable for 10% of users (internal team + beta patients)
- [ ] **Day 3:** Enable for 50% of users if no critical issues
- [ ] **Day 7:** Enable for 100% of users

### Rollback Plan
If critical issues arise:
1. [ ] Disable feature flag immediately
2. [ ] Investigate root cause via logs and error reports
3. [ ] Apply hotfix if possible, redeploy
4. [ ] Re-enable incrementally once validated

---

## Rollback Procedure

### If Deployment Fails
```bash
# Rollback to previous worker version via Cloudflare dashboard
# Or redeploy previous git commit:
git checkout <previous-commit-hash>
pnpm build
pnpm deploy:all:production
```

### If Database Migration Fails
```bash
# Restore from snapshot (if available)
# Or manually rollback migration:
pnpm db:generate # Generate rollback migration
# Edit SQL to reverse changes
pnpm db:apply-prod
```

### Critical Issues Requiring Rollback
- Worker error rate >5%
- Database query latency >2000ms p95
- Data corruption or loss detected
- Security vulnerability discovered
- HIPAA compliance violation

---

## Documentation & Training

### Internal Documentation
- [ ] Update internal wiki with new support workspace features
- [ ] Document common troubleshooting scenarios
- [ ] Create runbook for support team operations
- [ ] Update API documentation for external integrations

### User Training
- [ ] Deliver training session for support team (30-45 min)
- [ ] Provide video walkthrough of new features
- [ ] Share written quick-start guide
- [ ] Schedule Q&A session for first week

### Training Topics to Cover:
- How to use the prioritized support queue
- Navigating the consolidated patient workspace
- Understanding audit logs and recent activity
- Managing caregiver permissions and invitations
- Email notification expectations

---

## Success Criteria

### Week 1 Metrics
- [ ] Support queue usage >80% of support team
- [ ] Average workspace load time <800ms
- [ ] Zero critical bugs reported
- [ ] Email notification delivery rate >98%
- [ ] Audit log coverage verified at 100%

### User Satisfaction
- [ ] Support team satisfaction survey >4/5 stars
- [ ] Patient satisfaction with support team access >4/5 stars
- [ ] Zero compliance violations or security incidents

---

## Post-Deployment Cleanup (Week 2)

- [ ] Remove deprecated routes or legacy code
- [ ] Archive old documentation
- [ ] Update README.md with new features
- [ ] Celebrate successful launch! 🎉

---

## Emergency Contacts

**On-Call Engineering:**
- Primary: [Name] - [Phone/Slack]
- Secondary: [Name] - [Phone/Slack]

**Product Owner:**
- [Name] - [Email/Slack]

**Security Team:**
- [Name] - [Email/Slack]

**Compliance Officer:**
- [Name] - [Email/Slack]

---

## Sign-Off

Before proceeding with deployment, obtain sign-off from:

- [ ] **Engineering Lead** - Code quality and technical readiness
- [ ] **QA Lead** - Test coverage and validation
- [ ] **Security Lead** - Security review completion
- [ ] **Compliance Officer** - HIPAA/regulatory approval
- [ ] **Product Owner** - Business requirements met

**Deployment Date:** _______________
**Deployment Lead:** _______________
**Approved By:** _______________
