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

The production clinical pointer at verification was revision 7, `release-b1279dce41c9cc81b5feed5ce1f758e8`. Run all therefore still selected trial prompt 3 and Second Opinion prompt 2. The prepared release selects prompt 4 for both. The existing Admin Operations activation marks every saved artifact projection stale and schedules refreshes. Its scope at verification was 357 saved report states across 70 patients. A clinical cutover and a new production case timing remain pending. [Activation procedure](../operations/deployment.md#case-refresh-release-preparation-and-cutover)

The release workflow's full unit suite passed. A separate push check timed out after five seconds on an unfinished Deep Search regression test that attempted a live model call with a test credential. The test now injects a failed research round and verifies that the unfinished report cannot publish a completed result. All six tests in its file and the full local suite passed after this test-only change.

## Future runs only

The operator selected future runs only. Migration 0099 and the scoped Admin Operations action make that choice durable. Integration coverage exercises a previously stale backlog, delayed release events, consecutive future-only cutovers, a pinned job finishing, and the next request dispatching trial matching and Second Opinion with prompt 4. [Activation procedure](../operations/deployment.md#case-refresh-release-preparation-and-cutover) · [Integration tests](../../tests/case-refresh-future-activation.test.ts)

Preflight found one previous trial run whose clinical work completed with 100 matches and whose PDF generation failed. Its selected item was waiting for PDF recovery under the original contract. The release health check now reports that failure as a critical PDF incident. It continues to flag mismatched clinical job states, owners and contract versions separately. Production had zero such mismatches and zero current reports missing provenance. The history cohort was complete with two zero-delta scans.
