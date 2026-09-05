# Production queue recovery — 2026-09-05

## Scope and authorization

The operator requested fixes for second-opinion payload validation failures
and trial-assessment failures, then explicitly authorized committing all changes,
pushing, deploying to production, and replaying failed jobs. Production is the
top-level Wrangler configuration. Recovery uses the operator's authenticated
Chrome Admin session and the normal fresh-session Admin Operations action.

## Changes and release evidence

- `9339c7450f82f7034672aecd19fc2c96abb4136c`: align the second-opinion
  producer with its queue contract, accept persisted legacy `default` identity,
  separate claim failures from payload parsing, and validate trial assessments
  before cache reuse/write.
- Queue fix release: [workflow 33976577680](https://github.com/guopengwei/polaris/actions/runs/33976577680).
  All 19 immutable production Worker versions deployed successfully. CI passed
  2,613 tests across 420 files (3 tests / 2 files intentionally skipped), lint,
  build, migration application, and signed manifest preparation.
- `785af1c4b4c36bf8dbd8f9ef0e7165f654ff1592`: add the guarded Admin retry
  action with execution generation identity, a distinct zero-credit payment,
  normal capacity admission, and current-canonical-job reconciliation.
- Recovery control release: [workflow 33978130541](https://github.com/guopengwei/polaris/actions/runs/33978130541).

The recovery-control workflow also completed successfully: 2,622 tests passed
across 422 files (3 tests / 2 files intentionally skipped), and all 19 immutable
Worker versions were deployed and recorded in signed prepared release
`release-df1ba7a69c11c12fbb623975917d3e70` (19/19 members verified).

Final relevant production versions at 100%:

| Worker | Version |
| --- | --- |
| Main app | `7ffc9421-a3fb-40a1-aa45-ee72fa0dc007` |
| Case Refresh | `b7100e7d-3840-4cf5-b3b4-fe0785701ffd` |
| Second opinion | `681c1228-de6b-4b9e-9b95-0dc649e52aa1` |
| Trial matcher | `9dfc40df-d379-48a2-8dd2-33b44523fc0c` |

The original clinical activation pointer remains
`release-7ebf7755c87f797e38c6360347584d3d`, revision 4. Runtime patches do not
activate a new clinical cohort or rerun successful sibling work.

## Validation

Local targeted tests covered producer-to-consumer compatibility, invalid trial
cache entries, early delivery, transient claim errors, original job/payment
preservation, concurrent duplicate recovery commands, lost queue delivery,
capacity limits, stale failure events, and fresh-session/admin authorization.
Lint, typecheck, the main app build, complete deployment discovery, and the
Case Refresh Worker dry-run bundle passed.

The local `.dev.vars` check reports pre-existing missing manifest entries and
extra keys. No local secret file was copied to production. Required provider
secret names were checked remotely for both affected workload Workers; this
release changes no secrets, bindings, or schema. Deployment uses the existing
production configuration and GitHub production credentials.

Before replay, 45 second-opinion jobs created after the queue fix had completed
and one was processing, with no failed jobs in that new-job group. No overdue
undelivered canonical queue messages were found for either affected Worker.

## Recovery

The bounded current-failure inventory contains 22 items: 16 second opinions and
6 trial assessments. Historical failed jobs that have been superseded by newer
work are preserved and excluded from replay. No terminal canonical job is reset
and no obsolete queue envelope is sent.

The first second-opinion replay completed successfully. The first trial replay
completed all six assessment batches and publication on attempt 1. Both
received distinct canonical identities and zero-credit payments before the
remainder of the batch was submitted.

All 18 still-eligible items were accepted through Admin Operations: 12 second
opinions and 6 trial assessments. Four of the original 22 items had already
been superseded before submission. Every recovery payment has zero credits
charged, all 18 source jobs remain failed as historical evidence, and the
Admin retry list is empty after submission. Queue capacity limits remain in
force; waiting items are durable `retrying` work until admitted.

### Final verification — 17:35 UTC

All 18 recovered items and their current canonical jobs are `completed`:
12 second opinions and 6 trial assessments. All 18 patient-family projections
are `current`, with published artifacts. No recovery admission remains active,
and the Admin retry list is empty.

One initial trial replay finished its eight assessment batches and saved a
report manifest, then exhausted its finalization retries with the generic
`analysis_failed` error. The recorded error does not establish its underlying
cause. One further audited replay reused the validated assessment cache and
completed on attempt 1. That failed intermediate execution is preserved.
There were therefore 19 recovery execution/payment records for 18 recovered
items; all payments are `free_upgrade` and total credits charged are zero.
All 19 retry commands have append-only audit events.

Final verification used read-only D1 aggregate queries against canonical jobs,
Case Refresh items, patient-family currentness, artifact references, payments,
admission reservations, and the active release pointer. The pointer remains
unchanged at revision 4. Recovery writes were exclusively Admin Operations
form submissions using the authenticated fresh admin session. The signed
release and production Worker versions listed above remain the deployed code;
this receipt is a documentation-only follow-up.
