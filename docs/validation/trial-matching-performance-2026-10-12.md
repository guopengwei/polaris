# Trial matching performance — October 12, 2026

## Scope

The prior recovered 100-candidate run took about 51 minutes. This release
removes serial batch scheduling and repeated whole-checkpoint reads, preserves
completed work across retries, caches validated assessments and registry pages,
and shows early validated results in both trial views.

Three independent batch leases run under the existing canonical parent. This
refines the plan's proposed child jobs without adding another payment or
cancellation owner. Five concurrent requests, smaller clinical prompts, model
routing and lower reasoning were not enabled: live quality and provider quota
evidence do not yet support those changes. Clinical criteria, model, reasoning
and existing feature gates remain unchanged.

## Verification

- Full suite: 446 files passed, two skipped; 2,976 tests passed, three skipped.
- Final focused verification: 75 tests passed across four files. Lint, typecheck,
  D1 write-model checks and the 19-Worker deployment dry run passed.
- Regression tests exercise parallel execution, restart reuse, exact candidate
  coverage, stale leases, parent cancellation, shared capacity, Retry-After,
  cache isolation/invalidation, evidence-reference reordering and preview UI.
- Simulated 100-candidate runs across ten latency seeds: median 36,450 ms at
  concurrency one, 12,550 ms at three, 7,300 ms at five. These are scheduler
  measurements with fake provider delays, not clinical end-to-end timings.
- A token-protected, expiring Worker version preview used synthetic data only.
  The same 12 candidates took 78,241 ms in three serial requests and 36,475 ms
  in three concurrent requests: about 2.1 times faster. All six four-candidate
  responses passed validation with zero request failures. This small sample
  does not establish production p95, accuracy or the 5–8-minute target.
- Desktop, mobile and Chinese component screenshots had no horizontal overflow
  or browser errors. Private artifacts are under
  `.scratch/trial-matching-performance/validation/` in the primary checkout.

## Release

Staging migrations 0076 and 0077 succeeded. Trial worker staging version:
`b19f8b98-81a6-46dd-84a8-172ea4d0fcad`.

Production deployment and final verification will be recorded after rollout.
No local `.dev.vars` is created for this release; remote secret-name inventory
verified all nine required app names and all three trial-worker names instead.
No secrets are added or rotated.

## Measurement limits and rollback

The completed patient's report is retained. This release does not fabricate
new clinical input, rerun a paid report or claim measured production SLOs from
the synthetic benchmark. Measure first visible results and total completion
on subsequent authorized runs, including snapshot, queue and publication waits.

Use the current worker with parallelism one to stop new parallel admission and
drain existing version-2 manifests. Keep the additive migrations. Do not
deploy an older reader while version-2 jobs are active.
