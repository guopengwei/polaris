# Run all and trial screening

## Production timing before the change

A December 2 Pacific production Run all completed all five clinical jobs on their first job attempt. The times below measure each worker's first processing event through the canonical completion event, including phase handoffs. The dashboard also waits for admission, prerequisites and required PDFs.

| Job | Elapsed |
| --- | ---: |
| Guideline recommendation | 8 s |
| Guideline Analysis | 46 s |
| Second Opinion | 44 s |
| Molecular Tumor Board | 58 s |
| Trial matching | 11 min 49 s |

The trial matcher assessed 100 candidates in 25 batches of four. Analytics Engine recorded three assessment windows totaling 7 min 50 s, with 8, 17 and 25 cumulative completed batches. The two gaps between windows totaled 2 min 22 s. The worker recorded four scheduled continuations, 25 validated provider responses and zero timeout-split markers. The final checklist contained 2,688 unknown, nine met and 221 unmet findings. These measurements come from the production canonical job events, trial batch records, validated cache writes and aggregate performance events.

## Changes and local verification

Independent analyses can start together. The tumor type gates Second Opinion and guideline recommendation when it needs clarification. An explicit guideline selection or an actionable recommendation releases Guideline Analysis. Second Opinion compares the diagnosis and treatment plan in the pinned uploaded records with current studies retrieved through Gemini Google Search. PDF completion wakes the dashboard's artifact check. [Case Refresh](../architecture/case-refresh.md) · [Clinical analysis contracts](../architecture/clinical-analysis-contracts.md)

The trial matcher groups short checklists into larger requests, asks for findings with patient evidence, and restores the complete registry checklist when constructing the report. A deterministic test screening 100 synthetic candidates with 12 criteria each used 13 provider requests, compared with 25 at the previous four-candidate limit. It retained 1,200 findings. Other tests cover long checklists, unsupported conclusions, invalid evidence, worker capacity, backoff and older prompt versions. This measures request count with a provider double. Production elapsed time depends on registry entries, provider speed and queue traffic. [Tests](../../tests/trial-matcher.compact-screening.test.ts) · [Runtime limits and timing signals](../operations/runtime.md#parallel-trial-assessment)

Local verification passed 3,603 tests with three skipped. Lint, TypeScript checks, the production build and the 19-Worker deployment dry run passed. This release host has no local `.dev.vars`. Read-only inventory confirmed the mapped production secret names and the expected staging secret names across all 19 Workers in each environment. The release introduces no new secrets or schema migrations.

## Rollout

The release workflow deployed `c2514f4c0a10b2a0d71e2b0ab0ce3a7ef6375e9d` to staging and production. It completed at 10:17 UTC on December 3. The staging browser suite passed 48 tests and skipped 20. Both signed release sets contain 19 verified Worker versions and eight clinical contracts through migration 0098. The staging release ID is `release-bfd9a402876cbc4846b5eebea41536e3` and the production release ID is `release-b7bbb50f6c4cf6d431a86064d77e4164`. [Release workflow and manifests](https://github.com/guopengwei/polaris/actions/runs/47080144663)

Post-deployment inspection matched all 19 active production Worker versions to the manifest at 100% traffic. The app and Second Opinion consumer have Google Search grounding enabled. The trial consumer has parallelism three and the PDF consumer has the Case Refresh queue binding. The public revision matched the deployed SHA, sign-in returned HTTP 200, the dashboard returned HTTP 401 to an unauthenticated request, and the Gemini proxy reported healthy. [Production revision](https://polaris.dpath.ai/polaris-revision.json)

| Production Worker | Active version |
| --- | --- |
| App | `94427444-3eb2-4d0e-b692-cee401960c20` |
| Case Refresh | `ac67df5b-14af-4d56-93c9-84d3b75d1f24` |
| Second Opinion | `f2c555bc-83cf-49b6-b2b3-00583efedf24` |
| Trial matching | `138c07a2-2104-4e04-91d3-d4e3ff211dcb` |
| PDF | `58a8fe1f-9379-4cbb-84a4-11875c4b0e67` |

At that deployment, the production clinical pointer was revision 7, `release-b1279dce41c9cc81b5feed5ce1f758e8`. Run all still selected trial prompt 3 and Second Opinion prompt 2. The prepared release selected prompt 4 for both. The original Admin Operations action would have marked 357 saved report states across 70 patients stale and scheduled refreshes. The operator deferred activation until a future-only scope was available. [Activation procedure](../operations/deployment.md#case-refresh-release-preparation-and-cutover)

The release workflow's full unit suite passed. A separate push check timed out after five seconds on an unfinished Deep Search regression test that attempted a live model call with a test credential. The test now injects a failed research round and verifies that the unfinished report cannot publish a completed result. All six tests in its file and the full local suite passed after this test-only change.

## Future runs only

The operator selected future runs only. Migration 0099 and the scoped Admin Operations action make that choice durable. Integration coverage exercises a previously stale backlog, delayed release events, consecutive future-only cutovers, a pinned job finishing, and the next request dispatching trial matching and Second Opinion with prompt 4. [Activation procedure](../operations/deployment.md#case-refresh-release-preparation-and-cutover) · [Integration tests](../../tests/case-refresh-future-activation.test.ts)

Preflight found one previous trial run whose clinical work completed with 100 matches and whose PDF generation failed. Its selected item was waiting for PDF recovery under the original contract. The release health check now reports that failure as a critical PDF incident. It continues to flag mismatched clinical job states, owners and contract versions separately. Production had zero such mismatches and zero current reports missing provenance. The history cohort was complete with two zero-delta scans.

Local verification of the future-only change passed 3,609 tests with three skipped. Lint, TypeScript, the production build, migration parity and the 19-Worker deployment dry run passed. The release workflow's full unit and build gates also passed. [Release workflow](https://github.com/guopengwei/polaris/actions/runs/47240137639)

The staging browser signed in as the synthetic administrator and activated `release-5e6c754242d121190e20d3e5dae807ad` at revision 1. It restored `release-adaa4f87d17a9848b3b4c0567f21e054` at revision 2. D1 recorded `future_runs_only` on both events and zero release-triggered refreshes. The staging browser suite passed 48 tests with 20 skipped. [Browser gate](https://github.com/guopengwei/polaris/actions/runs/47240137639/job/144740115533)

Production deployed `47d2ffd499ee3677fcb3d6d83a1332f3ad1db10c` and recorded signed release `release-1480119ac6d8e562999dde1cc84dc5d5` at 01:33 UTC on December 4 (December 3 Pacific). Both environments applied migration 0099 and qualified 19 Workers and eight family contracts. A second live production check matched all 19 Worker versions to the signed manifest at 100% traffic. The public revision matched, sign-in returned HTTP 200, an unauthenticated dashboard request returned HTTP 401 and the Gemini proxy reported healthy. The app and Second Opinion consumer had search grounding enabled, the trial consumer had parallelism three and the PDF consumer had its Case Refresh queue binding. [Production release job](https://github.com/guopengwei/polaris/actions/runs/47240137639/job/144741514957)

Immediately after Worker deployment, the production clinical pointer was still at revision 7. Its 357 saved report states covered 70 patients, including an existing release-change backlog of 22 projections across 20 patients. The new release had zero release-triggered refreshes. The SHA-256 digest of the ordered saved states was `1db3b26a9ea2bb1ae0986c9116d4b514cf9dba9c66e61a80c77cb0446a359143`.

At 17:39:14 Pacific on December 3 (01:39:14 UTC on December 4), Admin Operations activated `release-1480119ac6d8e562999dde1cc84dc5d5` for future runs only. D1 recorded revision 8 and `activation_scope = 'future_runs_only'`. Revision 7's release retained its existing results. New requests select prompt 4 and schema 2 for both trial matching and Second Opinion.

Cloudflare recorded successful Case Refresh scheduler invocations at 01:40, 01:41 and 01:42 UTC on the deployed Worker version `11761176-8264-429a-9af1-5a4c071b6747`. After those invocations, D1 showed zero release-triggered refreshes. All 357 saved states had the same digest as before activation, including the 22 previously stale projections. The health check reported zero mismatched clinical jobs and the one pre-existing failed PDF.

Production elapsed time for the revised matcher awaits a new patient-requested run. The measured request-count reduction above uses a synthetic case.
