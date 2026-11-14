# Operations health production correction — November 14, 2026

Production app commit: `1309255761cab79bc00e970bf6493e1334bff1d6`.
App Worker version: `86d428bf-d340-4d61-8909-87801416113b`.

This app-only release fixes a misleading critical badge: all-time failed jobs
previously made Operations report Error indefinitely. Normal in-flight work also
incorrectly raised a warning. The page now distinguishes current-release failures,
consistency violations, actionable backlogs, and historical failure totals. Failed
metric reads remain unavailable. Admission weight excludes expired reservations.
The badge lists its actionable reasons; the subtitle and refresh/review labels
now describe Operations. Copy is maintained for all 16 supported locales.

Validation: lint (including D1 write-model and module-size checks), TypeScript,
production build, and 12 focused Operations tests passed. Regression tests first
reproduced the historical-failure false alarm, ignored provenance violations, and
hidden dispatch-query failure. The signed-in production page was visually checked
after deployment: current-release failures, terminal mismatches, and missing
current provenance were all zero; the historical total remained 289.

The read-only backlog audit found four pending second-opinion dead letters. All
four refer to snapshots that are no longer current, none has a matching completed
report or deterministic completed recovery, and the supported recovery dry run
returned zero candidates and zero completable records. Their original failures
and pending records were retained. These require case-specific review; this
release did not replay clinical work or mark unresolved work complete.

The live page correctly showed a warning for four dead letters and 241 open
clinical reviews. One overdue dispatch appeared during verification and cleared
on the subsequent read without intervention. Counts are observations, not fixed
expectations for the ongoing production workload.

Only `polaris-app` changed in before/after Worker deployment inventories. All
other 18 deployments were unchanged and all 19 configurations had zero variable
drift. No schema or secret changes were made. The active clinical release remains
`release-b1279dce41c9cc81b5feed5ce1f758e8`, activation revision 7. Its original signed
manifest records the earlier app version; this compatible app-only correction
does not replace or re-sign that manifest or change its activation pointer.
