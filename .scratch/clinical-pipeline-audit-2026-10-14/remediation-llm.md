# LLM audit remediation — 2026-10-14

Historical implementation evidence recorded before deployment. For the final
status and later runtime fixes, see the [resolution ledger](RESOLUTION.md) and
[staging/production release record](../../docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md).

Implemented LLM-01 through LLM-10 in the local worktree. No deployment, live
provider call, or clinical adjudication was performed.

| Finding | Resolution | Regression coverage |
| --- | --- | --- |
| LLM-01 | MTB creation persists a content-addressed immutable R2 source package, exact insight IDs, and source identity. The consumer verifies the package digest and original input hash on every attempt and never substitutes live insights. External research cache also binds extraction, language, and prompt. The evidence-contract salt separates prior cache identities. | `clinical-audit-sources`, `molecular-tumor-board.worker` (newer/racing insight remains unused), service generation/retry tests |
| LLM-02 | Removed free-text narrative publication and model-authored bibliography promotion. Both prompt contracts render deterministically; absent validated external grounding yields an explicit partial record-only report with zero external sources. Only provider-grounded spans feed externally sourced claims. Historical exports without grounding metadata are gated by the PDF/distribution remediation. | Fabricated eight-reference probe rejects; grounded/partial rendering and worker integration tests |
| LLM-03 | Removed the hidden 16k per-source cap. Patient facts, prior machine analysis, and guideline excerpt have separate IDs. Bounded packets visibly mark omissions, and GA/SO generation stops before invoking the model if any source is omitted. | 16k/24k patient tails, 20k guideline tail, prerequisite source isolation, packet size/omission tests |
| LLM-04 | Guideline findings require exact supplied excerpts and registered headings. All assessed scalar fields and retained rows require path bindings. Unbound scalars are replaced with localized not-assessed text and a null score/insufficient-evidence state; unsupported arrays are removed with path remapping. | Inverted adversarial scalar/section probe; supported rows, removed rows, remapped rows, repair, invalid IDs, score validation |
| LLM-05 | Added `not_assessed` to worker schema/types, normalizer, and fallback payload. Invalid/missing legacy classifications no longer become sporadic. Assessed categories require a binding. UI/localization/PDF handling is in the PDF slice. | Unknown/incomplete/conflicting/missing normalization loop; guideline audience fixtures; sibling UI/PDF tests |
| LLM-06 | Patient education is now a structured exact-record-excerpt discussion aid requiring review. Entries must match supplied snapshot text; medication sections remain unassessed and dose-like content is rejected across all sections. Search is disabled, reconciliation/untrusted-input rules are included, and missing sections remain unknown. Labels and review notices use the requested locale. | Unsupported Markdown rejected; structured records accepted; governed prompt and no-search assertions |
| LLM-07 | Pro-report provider helper requires STOP before storage. Education artifact metadata records contract version, snapshot identity, completion, and review status. Unvalidated cached fragments regenerate; non-success output never reaches R2/PDF. Existing queue retry limits bound recovery. | MAX_TOKENS, SAFETY, RECITATION no-storage/no-PDF; old fragment replaced only after successful completion |
| LLM-08 | Research briefs now serialize typed fact paths/values, preserve object and array association, exact variants, numbers/units, negation/status/timing, multilingual strings, and the separate explicit question. Direct-identifier fields are excluded; suspicious identifier-bearing/oversized clinical text fails closed instead of collapsing to selected words. Unknown container names are anonymized. | Positive/negative pair, G12C/G12D with PD-L1/TMB contrast, opposite biomarker associations, prior therapy, multilingual text, identifiers and question |
| LLM-09 | Known AI error types survive the adapter catch boundary. Structured HTTP status drives bounded retry for 408/429/5xx; incomplete token output retries, safety remains terminal, and transport messages contain no raw provider payload. | MAX_TOKENS then STOP, 500/502/503/429 then STOP, sanitized logged errors |
| LLM-10 | Record-only Second Opinion requests contain no search tool. Exact validated field bindings drive source attribution; unbound takeaways are omitted from manifest findings instead of receiving invented patient/guideline refs. Prior analysis and source guideline are distinct. | No-tools generation test; adversarial external claim loses provenance while exact supplied fact retains it |

The saved audit probes were inverted into regression assertions and first ran
red: six tests reproduced the six deterministic defects before implementation.
The initial red run was `node_modules/.bin/vitest run tests/clinical-audit-llm.test.ts`.

Focused verification: **23 files, 258 tests passed** after the final source-packaging and retry/cache corrections. Production module-size gate and `git diff --check` also pass.

```sh
node_modules/.bin/vitest run tests/clinical-audit-llm.test.ts tests/clinical-audit-completion.test.ts tests/clinical-audit-sources.test.ts tests/guideline-audience.test.ts tests/grounded-evidence.test.ts tests/second-opinion.fail-closed.test.ts tests/second-opinion.worker.runtime.test.ts tests/second-opinion-report.test.ts tests/deep-search.citations.test.ts tests/molecular-tumor-board-grounded-report.test.ts tests/molecular-tumor-board.server.test.ts tests/molecular-tumor-board.worker.test.ts tests/workers/molecular-tumor-board-helpers.test.ts tests/workers/pro-reports.test.ts tests/gemini-adapter.test.ts tests/guideline.worker.runtime.test.ts tests/analysis-report-v2.test.ts tests/guideline-report.test.ts tests/guideline-report-source-boundary.test.ts tests/medication-reconciliation-prompts.test.ts tests/medication-reconciliation-second-opinion.test.ts tests/case-refresh-mtb-dispatch.test.ts tests/trial-matcher.engine.test.ts
node_modules/.bin/tsc --noEmit --pretty false
```

Adjacent lifecycle corrections: guideline/Second Opinion cache eligibility now requires
current model and evidence-policy metadata; opinions also require the exact
prerequisite artifact identity. Same-second records use rowid tie-breaking.
Queue recovery and failure writes use the artifact ID derived from the execution,
so another generation completed in the same second cannot satisfy a forced retry.
Case Refresh and Run All use snapshot-bound insight revisions and the same source
package writer as direct MTB starts; the consumer checks report content identity,
which is distinct from the Case Refresh execution-generation key.

The narrower publication contract is intentional: legacy MTB jobs without an
immutable source package require a new generation; education does not provide
medication administration advice; oversized evidence and unsafe research text
require source review instead of silently shortened clinical input. Citation
and binding checks establish mechanical provenance, not clinical correctness.
