# WF-10-MTB implementation result

Executor: metadata. Reviewer: root. Base: e753e7ac6436a53377c512601e6dc0afb2028024. Commit: ccc5e28ff4ad1506d8b13df5ae503e28f4a45ebe. Outcome: done.

## Changes and caller closure

The extraction and optional interpretation callbacks in workers/molecular-tumor-board/index.ts use generateGeminiContent via the existing report-generation seam. Both calls share an absolute deadline bounded by the processing attempt, task total age, and initial owned canonical lease when present. The family retains its stored model selector, exact request configuration, response finish checks, text parsing and safe diagnostics.

The prior direct non-streaming SDK request was removed. workers/molecular-tumor-board/interpretation.ts propagates the controlled TimeoutError across its optional-fallback catch. Other invalid or unavailable optional interpretations retain their established source-bound fallback. At the processing boundary a deadline is classified as HTTP 408 and returned to the existing fenced queue retry path. Grounding, external evidence, persistence, charges and terminal ownership remain with their existing owners.

## Verification

| Check | Evidence |
| --- | --- |
| Original worker, grounded-report and sweeper suites at base | 33 tests passed, /tmp/wf10mtb-baseline.log |
| Final worker, grounded-report, sweeper and mtb-provider-deadline suites | 35 tests passed, /tmp/wf10mtb-tests.log |
| Standalone optional interpretation fixture after TypeScript library compatibility fix | Passed, /tmp/wf10mtb-fixture.log |
| pnpm typecheck and standard commit hooks | Passed, /tmp/wf10mtb-type.log and /tmp/wf10mtb-commit.log |

The D1 worker fixture stalls the actual SDK fetch, observes its network signal abort, verifies durable retry and absence of published Markdown after the late response, and redelivers to normal completion. The separate interpretation fixture verifies rejected deadline propagation through optional caching and timer cleanup. Root independently approved the two call sites and the deadline handling. Revert this commit to restore the former MTB request behavior. No migrations, provider requests to a live service or external side effects.
