# WF-13-B implementation result

Author: dependency and workflow lane  
Independent reviewer: integration owner  
Initial worktree: fe45dfcd. Reconciled with 404fbbbe and e0890fae before final verification.  
Product commit: d9bc390c1fbdbdf0fdab8941e67ca3d675fbcb60. D1 classification: 4ab017c9e3db6a730c6d4e5e18d3f613a0fc3868.

Outcome: done.

## Policy and caller closure

| Entry or consumer | Result | Verification |
| --- | --- | --- |
| Guideline Analysis and Second Opinion paid producers, Worker enqueue and report upserts | Check the selected snapshot before reservation. Persist exact sources on canonical admission. Completed upserts can repair from the stored execution manifest. | Both real admission services reject missing metadata before payment or Worker calls. Worker runtime suites check report publication using the original insight. |
| Deep Search interactive generation and historical regeneration | Require the selected snapshot manifest before reservation or a zero-credit replacement. The new job retains the authorized query, round count and execution sources. Completed delivery only replays an execution pin. | Deep Search Worker and historical patient actions suites cover original report access, payment, queued replacement and redelivery. |
| Trial Matching | Pin whole-patient matching executions. Single-trial scoring uses its existing distinct provenance. Terminal redelivery short-circuits before publication. | Trial Matcher Worker fixtures and strict job contract tests. |
| Case Refresh initial and delayed admission | Pin each new request carrying a report-producing family before planning or billing. Scheduler reads the stored planning pin. Old already-accepted plans may queue with a null marker when the snapshot has no verifiable evidence. | D1 planning tests mutate snapshot metadata between planning and dispatch, run new and pre-wave cases, and verify one payment each. Fresh plans with missing sources create zero payments and zero refresh rows. |
| Case Refresh operator recovery | New retries validate before accepting a new command/payment. Carry the pin across interrupted preparation in the accepted command evidence and replacement payment. Pre-existing accepted retries without one can still dispatch with unknown provenance. | Two families preserve original failed job/payment and exact replacement pin. A missing-manifest fixture rejects fresh retry and resumes a pre-wave accepted retry. |
| Shared execution publication and corrections | Validate patient, snapshot hash and unambiguous source triples. Explicit empty is exact. Unknown provenance logs a scoped warning and adds no rows. Snapshot upgrades preserve original source-manifest absence. | Correction after admission, malformed stored pin, cross-patient lookup, empty versus absent, metadata upgrade and idempotent repair fixtures. |
| Molecular Tumor Board, historical readers and correction impact queries | Continue consuming explicit source triples or existing persisted rows. | Existing lineage and integration tests. |

Removed the document-ID parser, latest-insight resolver and document-list writer from the lineage module. Checked production callers including replay paths. No production data was inventoried or rewritten. The compatibility document retains the local baseline results and aggregate read-only inventory query.

## Checks

| Command | Result | Evidence |
| --- | --- | --- |
| Baseline ticket suites | 8 files, 105 tests passed | /tmp/wf13b-base.log |
| Focused Vitest run covering lineage, report admission, four Worker families, historical actions, Case Refresh producer/recovery and snapshot upgrade | 18 files, 139 tests passed | /tmp/wf13b-final-focus.log |
| pnpm exec vitest run --project d1 tests/analysis-lineage-exact-publication.test.ts | 2 tests passed in the designated D1 project | /tmp/wf13b-d1.log |
| pnpm typecheck, pnpm modules:size | Both exited 0 | /tmp/wf13b-final-type.log, /tmp/wf13b-final-size.log |
| Commit hooks | Biome, TypeScript and message validation succeeded. Repository-wide pre-existing warnings remained. | /tmp/wf13b-final-amend.log |
| pnpm test | Exit 0. 3,500 tests passed, 3 pre-existing skips, 559 passing files and 2 skipped, 387.62s. Started against the final behavior diff before the separate D1 project classification. | /tmp/wf13b-final-full.log |

## Review and rollback

Independent review identified conflicting duplicate insight IDs at the persistence boundary and the need to test paid admission before Worker dispatch. The shared schema now validates all boundaries. Tests cover those failures, new and old Case Refresh commands, operator recovery and regenerated historical research. Local tests used synthetic data. No migration, deployment, credential use or remote inventory was needed. Reverting the product commit restores the previous admission and publication behavior. Historical rows written before or during this change remain intact.
