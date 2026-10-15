# Document, snapshot, and immutable publication remediation

Historical implementation evidence recorded before deployment. For the final
status and later runtime fixes, see the [resolution ledger](RESOLUTION.md) and
[staging/production release record](../../docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md).

The original diagnostic fixtures remain as audit evidence. Their behavioral
assertions were inverted into production regressions; no real patient data or
provider generation was used.

| Finding | Resolution | Primary regression |
| --- | --- | --- |
| DS01 | Metadata dates never rewrite independent lab/event dates. Scoped fact confirmation retains authority and provenance. | `document-storage.server.test.ts`, `clinical-pipeline/document-snapshot.test.ts` |
| DS02 | Safety and flagged labs precede narratives. Budgeting keeps complete rows/sections, drops empty headings, reserves an explicit incompleteness/abstention notice. | long narratives plus urgent potassium fixture in `document-snapshot.test.ts` |
| DS03 | Each structured insert, update, delete, and compensation embeds document revision, latest source job, and attempt/trace ownership. | newer-job and reclaimed-attempt interleavings in `document-snapshot.test.ts`; structured-data rollback and parameter-limit suites |
| DS04 | Withdrawal publishes empty clinical context instead of reusing an obsolete head. | final-fact withdrawal fixture |
| DS05 | Removing a document archives/excludes it and rebuilds current context. Historical snapshots, source bytes and referenced results remain. UI describes retention. | protected Case Refresh snapshot fixture; dashboard archived-list/history regression |
| DS06 | Fact digests and source job/insight identities cover all eligible evidence, independent of narrative limits, including retained rows from partial confirmations. | omitted-narrative source and partial-confirmation fixtures |
| DS07 | Current accepted revision eligibility is evaluated in SQL before display budgets; raw extraction history cannot consume current-source limits. | 51-revision history plus older independent source fixture |
| DS08 | Missing key, provider failure or incomplete extraction keeps corrected text as a new excluded draft, with durable failure status and review required. | failed-retraction fixture and document insight service failure cases |
| DS09 | Compatibility Markdown edits allocate immutable source jobs/artifact keys; original machine output is retained. | document insight revision/artifact retention tests |
| DS10 | Canonical snapshot identity is shared across localized views. | English/Chinese ID equality and distinct rendering regression |
| DS11 | Migration 0090 triggers dirty revision in the same SQL mutation. Reads and bounded scheduled reconciliation recover it; revision CAS fences publication. | mutation-then-termination recovery fixture and existing snapshot publication races |
| ORCH-04 | Migration 0092 removes input-identity uniqueness. Per-execution publish-once results preserve historical content/PDFs; retry recovery and stage/failure updates target exact execution. PDF derivatives have presentation version keys. | guideline/second-opinion worker runtime and report publication fixtures |
| ORCH-05 | Professional report execution selection uses active state then durable insertion order independently of published artifacts. | replacement job with future-dated old completion in `services/pro-reports.test.ts` |

Implementation is in application services, document workers, shared guarded SQL,
and migrations 0090/0092. The guarded SQL batch sizes remain below D1's parameter
limit. Physical erasure is deliberately separate from source exclusion; this
change does not introduce a new erasure authorization path.

Focused verification before the final full gate: 33 tests passed across the
expanded document/snapshot, dashboard-document and insight-service suites;
58 boundary regressions passed across document actions/APIs, date provenance,
clinical-state review, medication reconciliation, worker lifecycle, professional
reports, and immutable publication. These counts overlap earlier focused runs;
see RESOLUTION.md for final whole-repository results.

Historical data is not silently corrected or certified. The rollout inventory
reports aggregate candidates for retained-evidence review. Ambiguous original
facts still require a Clinical Review Task; irrecoverable overwritten historical
content cannot be reconstructed by changing current code.

Final integration review added three boundary regressions: failed corrections
also withhold record-derived diagnosis selections until their exact source
revision is ready/current; individual field tails are preserved until the shared
snapshot budget (which sets incompleteness); document attempt ownership is carried
through insight/R2 publication and terminal state, including the document revision
claim. Source-package selection also keeps the accepted current insight when a
snapshot separately retains an older insight for explicitly preserved facts.

Final document worker verification passed **5 files, 46 tests**, including
twelve concurrent-update cases across ordinary ingestion and recovery. A revoked
worker cannot publish even before its attempt counter changes. Snapshot-head
publication retains its own revision guard, while document-job bookkeeping uses
the document attempt guard. Strict TypeScript, Biome, module-size and D1
write-model checks passed, as did the local document Worker bundle dry run.
See the [regression log](remediation-document-attempt-tests.log) and
[bundle log](remediation-document-worker-dry-run.log).

Platform constraints were checked against the current [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
and [SQL API](https://developers.cloudflare.com/d1/sql-api/sql-statements/).
Structured persistence regression tests enforce the 100-bound-parameter limit.
