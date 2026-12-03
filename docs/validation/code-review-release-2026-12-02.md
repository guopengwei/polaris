# December 2 review remediation

The [review](../../.scratch/code-review-2026-12-02/REVIEW.md) identified 41 findings and seven optimizations. The release changes Stripe fulfillment, research consent and export publication, payout settlement, clinical evidence selection, document recovery, email delivery, reminders, caregiver access and report queries.

Apply migrations 0097 and 0098 before updating the Worker graph. Migration 0097 tracks document checkpoint candidates and creates reminder occurrences when the schedule cursor advances. Migration 0098 applies consent changes atomically and projects payout outcomes into patient-visible records. An email left in `submitting` without a provider receipt requires reconciliation. [Recovery procedure](../operations/codebase-review-recovery.md)

Local verification passed 3,581 tests with three skipped. Lint, both TypeScript checks, the production build, all six route budgets, migration parity, repository hygiene and the production dependency audit passed. In regression tests, caregiver Queue query counts held constant across 2, 25 and 101 patients. During 12 minutes of simulated saturation, document Workflow capacity waits fell from 144 to 34.

GitHub restricts the production environment to the main branch. The production release workflow captures a D1 recovery bookmark, applies migrations, deploys and qualifies the Worker versions, and records the signed release manifest. [Deployment procedure](../operations/deployment.md)
