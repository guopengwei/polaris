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

The release workflow prepares staging, checks its deployed revision with the synthetic browser suite, then prepares production. The Worker deployment and the clinical release activation each have their own recorded state. [Deployment and activation procedure](../operations/deployment.md)
