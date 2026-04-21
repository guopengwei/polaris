# Incidents And Observability Runbook

Use this runbook when the platform is degraded, alerts are firing, or a user
reports a workflow that appears broken in production.

## Current Observability Surface

### Strongest signals

- Analytics Engine metrics emitted by app and workers
- scheduled analytics monitor workers
- D1 job/report status rows
- audit log and support audit tables
- structured console logging in workers

### Known gaps

- external error reporting integration is not yet wired into
  `app/lib/utils/error-reporting.server.ts`
- some realtime expectations exceed the current implementation

Do not assume a centralized APM or trace view exists.

## Triage Model

### Severity 1

- auth outage
- broad request failures from the app worker
- queue fleet outage
- widespread billing or Stripe webhook failure
- critical data access/control regression

### Severity 2

- single AI feature failure
- delayed notifications
- PDF generation failures
- caregiver queue or polling issues

### Severity 3

- localized UI issue
- admin-only feature regression
- analytics monitor false positive

## First 15 Minutes

1. Capture the exact symptom and affected route or worker.
2. Identify whether this is:
   - interactive request failure
   - async job failure
   - notification/payment/export failure
3. Check recent deploys or env changes.
4. Check the owning worker configuration and metrics.
5. Decide whether to contain, rollback, or continue investigation in place.

## Symptom-Driven Checks

### App requests returning 500

Check:

- `workers/app.ts`
- route/action logs
- env validation through `app/lib/env.server.ts`
- auth middleware behavior

Containment:

- rollback app worker if tied to a recent deploy
- isolate whether a single loader/action is failing

### Users can sign in but workspaces are broken

Check:

- route loaders for the affected workspace
- D1 connectivity
- caregiver/patient access services
- recent schema or auth changes

### AI jobs not completing

Follow
[`queue-and-ai-operations.md`](./queue-and-ai-operations.md).

### Emails or notifications missing

Check:

- notification queue depth/consumer health
- `workers/notifications/index.ts`
- `email_notifications` and user preferences
- send-email binding availability

### Billing problems

Check:

- Stripe webhook route
- payment worker
- credit transaction and checkout session rows

### Export or payout issues

Check:

- admin campaign/export routes
- export worker or payouts worker status
- related batch/export tables

## Incident Notes Template

Capture these fields while investigating:

- start time
- detection source
- affected feature or worker
- affected roles
- recent deploy/config change
- immediate containment
- root cause
- fix applied
- data cleanup required
- follow-up docs/tests/tasks

## Verification Before Closing

1. Reproduce the formerly failing path successfully.
2. Confirm no secondary workflow broke during mitigation.
3. Confirm alerts are cleared or understood.
4. Record whether missing telemetry slowed response.
5. Add a follow-up task if the fix only mitigated rather than resolved root
   cause.

## Hardening Priorities

Based on the current repo state, the biggest observability improvements would
be:

- integrate external monitoring into `reportError` / `reportWarning`
- normalize alert ownership by worker/feature
- add explicit health assertions for caregiver queue realtime behavior
- document environment parity and staging support more clearly
