# Production Case Refresh cutover — 2026-09-05

## Final release identity

| Field | Value |
| --- | --- |
| Environment | Production |
| Active release set | `release-7ebf7755c87f797e38c6360347584d3d` |
| Activation revision | 4 |
| Git commit | `3cc30ff71b9597d4a54d2d552283f9af54fd6a54` |
| Manifest digest | `sha256:c7f832d59c8a8f8b7c3ce9124756313b7ebf7755c87f797e38c6360347584d3d` |
| Release workflow | GitHub Actions run `33948042766` |
| Worker members / contracts | 19 verified / 8 |
| Migration high-water mark | `0071_global_admission_capacity.sql` |
| Staging | Explicitly bypassed by operator instruction |

The production-only workflow retained the full lint, test, build, migration,
Worker deployment, signing, and release-recording gates. No staging resource or
pointer was changed.

## Historical backfill

The Admin-created cohort `ef317df2-ed1e-47ae-ad4c-b212e13d676c` completed in
phase `verify` after two consecutive zero-delta scans.

| Measure | Result |
| --- | ---: |
| Durable inventory rows represented | 5,887 |
| Explicit migration-review blocks | 183 |
| Artifact provenance rows at completion | 635 |
| Patient/family projections at completion | 269 |
| Duplicate provenance identities | 0 |
| Duplicate patient/family projections | 0 |

The scan counter was 24,626 because recovery retried bounded pages before
per-source serialization was deployed; represented identities remained
deduplicated. Unknown deployment provenance was recorded as `legacy_unknown`
and was not considered current.

## Cutover and recovery chronology

1. Revision 1 activated `release-9b56fd05f8a6c4f3cd571efbdba2807f`.
   Guideline-analysis terminalization incorrectly read the PDF key from the
   dispatch row rather than `guideline_analysis_runs`.
2. Revision 2 rolled back to the signed legacy release
   `release-92e429ebb86a4932ba45e62e0ad7b36c` with an audited safety reason.
3. Forward fixes added correct PDF ownership (`0d2ab0a4`), pinned rollback rows
   (`d0aa74b5`), non-starving terminal selection (`d6c6c949`), rollback
   currentness invalidation (`abaf2244`), and revision-aware race recovery
   (`92aa1418`). Revision 3 activated
   `release-0526a59c461639fb976e4b2cab6f8fa0`.
4. Cross-release reservations then showed that capacity was partitioned by
   release set. Commits `2ebd39b8` and `3cc30ff7` introduced Worker-wide
   capacity, migration `0071`, correct reservation bindings, and regression
   coverage. Revision 4 activated the final release above.

No report body or historical artifact was deleted during rollback or forward
recovery. Durable refreshes resumed from their stored items.

## Admission fairness operational patch

After revision 4, a patient refresh remained `planned` for about 20 minutes
with no canonical job, reservation, failure, or pending dispatch. The
reconciler repeatedly selected the same oldest 50 capacity-blocked parents
because an unchanged parent state did not advance `updated_at`.

Commit `69fe347c` makes the bounded scan a durable round robin and adds a
51-refresh/two-tick regression. Production workflow run `33950638121` passed
the full suite and deployed Case Refresh Worker version
`d48961f2-31aa-4034-a1dc-e5053e853ea4` at 100%. Its signed prepared release is
`release-4e596edfbbb573b287ff7d67f1636c7c` with manifest digest
`sha256:abb18eacd3db1c98ab0e68c300989b1b4e596edfbbb573b287ff7d67f1636c7c`.
The clinical release pointer was intentionally not advanced because another
release activation would create a redundant 64-patient release-change cohort.

Production verification observed the affected refresh scheduling timestamp
advance on the next bounded rotation while its domain revision remained
unchanged. It then continued waiting normally because guideline capacity was
10/10. Terminal divergence remained zero and no manual queue replay or billing
mutation was used.

## Final verification baseline

Immediately after revision 4 and the first capacity handoff:

| Gate | Result |
| --- | --- |
| Terminal reconciliation dry run | 0 candidates, 0 findings, 0 writes |
| Canonical job / refresh-item terminal divergence | 0 |
| Reservation leaks | 0 |
| Duplicate provenance identities | 0 |
| Current artifacts bound to another active release | 0 |
| Automatic items with non-`free_upgrade` payment or nonzero credits | 0 |
| Final-release terminal failures | 0 |
| Live MTB admission weight | 8 / 8 |
| Live second-opinion admission weight | 6 / 6 |
| Live trial-matcher admission weight | 10 / 10 |

An `active` reservation whose lease has expired is excluded from live capacity
and becomes `expired` on the next reconciler pass. Verification therefore uses
`state = 'active' AND lease_expires_at > unixepoch()`.

The final release planned one deduplicated release-change refresh for each of
64 patients with a previously available standard artifact. Deep Search and
professional reports remained stale and require their explicit replacement
actions. All automatic replacement payment rows were `free_upgrade` with zero
credits charged. Clinical migration ambiguities remained in the global review
queue rather than being guessed.

## Soak and deletion gate

The seven-day compatibility soak starts at revision-4 activation. During the
soak, monitor Worker-wide live admission weight, terminal divergence,
reservation leaks, terminal payment settlement, automatic-refresh billing,
required PDFs, PHI-safe failure records, refresh age, and current-release
failures.

Do not delete v1/v2 readers, mirror writers, legacy parsers, or signed rollback
history until seven full days have elapsed, no old-runtime job is active,
rollback is rehearsed again, and every deletion gate in the deployment runbook
passes. Historical data and read-only audits remain immutable.
