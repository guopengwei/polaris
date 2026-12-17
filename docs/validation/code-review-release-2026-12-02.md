# December 2 review remediation

The [review](../../.scratch/code-review-2026-12-02/REVIEW.md) identified 41 findings and seven optimizations. The release changes Stripe fulfillment, research consent and export publication, payout settlement, clinical evidence selection, document recovery, email delivery, reminders, caregiver access and report queries.

Apply migrations 0097 and 0098 before updating the Worker graph. Migration 0097 tracks document checkpoint candidates and creates reminder occurrences when the schedule cursor advances. Migration 0098 applies consent changes atomically and projects payout outcomes into patient-visible records. An email left in `submitting` without a provider receipt requires reconciliation. [Recovery procedure](../operations/codebase-review-recovery.md)

Local verification passed 3,581 tests with three skipped. Lint, both TypeScript checks, the production build, all six route budgets, migration parity, repository hygiene and the production dependency audit passed. In regression tests, caregiver Queue query counts held constant across 2, 25 and 101 patients. During 12 minutes of simulated saturation, document Workflow capacity waits fell from 144 to 34.

GitHub restricts the production environment to the main branch. The production release workflow captures a D1 recovery bookmark, applies migrations, deploys and qualifies the Worker versions, and records the signed release manifest. [Deployment procedure](../operations/deployment.md)

## Production deployment

The [first release](https://github.com/guopengwei/polaris/actions/runs/47014662903) applied migrations 0097 and 0098. Worker deployment stopped when Wrangler requested zone route access for the existing Gemini proxy domain. The release script now verifies that attachment through the account inventory before publishing the remaining triggers.

The [successful production release](https://github.com/guopengwei/polaris/actions/runs/47018215798) deployed `cb47541d290affb684570d470af19c2cc0fa23bc`. It verified 100% traffic on each of the 19 recorded Worker versions, recorded the signed manifest through migration 0098, and exported the rollback baseline. The app version was `d082c514-3e7a-4e93-88c4-dcf2c529c4b6` and the document Worker version was `8f2f0792-da89-47d7-be1a-be5d9d4d364b`.

The public revision matched the deployed commit, the sign-in page returned HTTP 200, and the Gemini proxy health endpoint returned `ok`. This production-only run skipped the staging browser suite. [Production revision](https://polaris.dpath.ai/polaris-revision.json)
