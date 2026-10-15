# Clinical Trial Results Experience

The Clinical Trial Results Experience is the shared presentation for patient,
managed-patient, and support routes. It presents one complete ranked list with
the same clinical meaning across audiences while deriving actions and sensitive
evidence from the existing access boundary.

## Presentation boundary

`CLINICAL_TRIAL_RESULTS_EXPERIENCE` is an exact-string activation flag. The new
experience is active only when its value is `"true"`.

- Staging is enabled in `wrangler.jsonc`.
- Production and the manifest default are disabled.
- Matching, assessment persistence, D1, Workers, queues, payments, and every
  other report family are outside this flag.
- Disabling the flag restores the prior viewer without changing stored Trial
  Candidate Assessments or historical Legacy Assessments.

The loader chooses the latest authorized canonical Trial Candidate Assessment
first. Historical saved trial matches are a separate Legacy Assessment fallback
and are never merged with canonical candidates or a different Patient Snapshot.
Legacy results retain their non-comparable warning in the UI and exports.

The legacy read path publishes one immutable result set per completed matching
job. Migration `0048_trial_result_set_publication.sql` adds the nullable
`result_set_id` compatibility column and partial indexes. A running or retrying
job may stage its own rows, but readers continue to resolve the latest
completed job until the replacement completes. Pre-migration rows remain
readable as the historical fallback. This is a publication-boundary change;
it does not change discovery, scoring, ranking, payments, or queue semantics.

When the experience is enabled, filtering receives the complete retained
recruiting set. The prior 30-row surface limit remains in effect only when the
feature boundary is disabled.

## Clinical and export semantics

Persisted Relevance Scores are heuristic ordering values on a 0–100 scale, not
eligibility probabilities. A missing score remains unavailable. Each candidate
keeps its NCT identifier and source link, patient-specific reasoning, separate
inclusion and exclusion findings, Verified Conflicts, unknowns, registry
freshness, and screening-only boundary.

Print, PDF, CSV, email-safe text, and copied shortlists preserve the same
meaning. CSV output protects cells that could be interpreted as spreadsheet
formulas. Interactive navigation, filters, and disclosure controls are hidden
from print.

Canonical V5 discussion exports use the authorized shared projection, including
conflict reasons, criterion detail and unknowns. Their clinical labels currently
use English; requests for another language receive an explicit whole-artifact
fallback notice. Source protocol text retains its original wording. The direct
PDF path shares the shaped, font-backed renderer used by report PDFs. See
[Trial Candidate Assessment](trial-candidate-assessment.md) and
[Report PDFs](operations/report-pdf.md) for the source, language and access
contracts; enabling this viewer does not change those contracts.

## Verification and rollback

Before a staging release, run:

```bash
pnpm lint
pnpm test
pnpm build
pnpm d1:writes:check
pnpm exec vitest run tests/data.integration.test.ts tests/drizzle-meta.test.ts
pnpm db:apply:staging
pnpm deploy:all:staging
```

Inspect the immutable main-app version and confirm the staging variable is the
exact string `"true"`:

```bash
pnpm exec wrangler versions list --env staging --config wrangler.jsonc
pnpm exec wrangler versions view <version-id> --env staging --config wrangler.jsonc
```

Acceptance covers patient, managed-patient, and support paths; 320px through
desktop; light, dark, and RTL; keyboard interaction; print/PDF; filters,
shortlist, detail, legacy, score-unavailable, rerunning, retrying, failed, and
stale-snapshot states. Use synthetic staging data only.

Rollback is presentation-only: set the staging value to `"false"`, build and
redeploy the main app using the repository deployment runbook, then verify the
new immutable version and the restored legacy viewer. If application rollback
is required, redeploy a known-good immutable main-app version compatible with
the current schema and Worker interfaces. The 0092 report-generation boundary
must follow the [deployment rollback rules](operations/deployment.md#failure-and-rollback).
Do not
rewrite D1 rows or deploy production. Production activation requires separate
explicit approval after staging acceptance.
