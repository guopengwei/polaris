# Comprehensive clinical pipeline code review

Implementation follow-up: [resolution record and verification](RESOLUTION.md).
Deployment follow-up: [staging and production release](../../docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md).
The findings below describe the original audit baseline.

**Reviewed:** October 14, 2026, current checkout `b65e1e14671d75128589be0ec1bf6090986da9ec`.

**Result: 35 actionable findings — 15 P1, 19 P2, 1 P3.** No P0 was established. P1 means high-priority clinical-evidence, reliability, or report-integrity risk; P2 means a material correctness/quality defect; P3 means a smaller accessibility defect. These priorities describe reproducible or code-established failure paths, not confirmed incidents affecting real patients.

The main weaknesses are at publication boundaries: corrected facts can disagree with accepted evidence; snapshot and prompt budgets silently omit inputs; generation identity does not always pin source revisions; reports can overwrite published history; PDF rendering loses information present on the website. Existing validation is substantial but often proves structure and successful execution rather than factual completeness or presentation fidelity.

This audit reviewed the full current implementation rather than a branch diff, with depth concentrated on the requested document, Patient Snapshot, LLM, analysis, report-page and PDF systems. It traced their shared storage, jobs, recovery, provenance and tests. Unrelated product areas were exercised by the full test run but were not independently audited line by line. No finite review can establish that all latent defects have been found.

At the original audit stage, no production code or deployment was changed.
The subsequent remediation and deployment are recorded in the links above.

## Review axes and coverage

The code-review skill's Standards and Spec axes were run independently. Because the request explicitly covers the whole codebase, no diff baseline or originating issue was required: current docs, domain terminology and executable behavior supplied the contracts.

| Axis / slice | Findings | Severity | Detailed review |
| --- | ---: | --- | --- |
| Spec: document processing and Patient Snapshots | 11 | 7 P1, 4 P2 | [Document/snapshot review](document-snapshot.md) |
| Spec: LLMs, prompts and analysis quality | 10 | 4 P1, 6 P2 | [LLM/analysis review](llm-analysis.md) |
| Spec: Case Refresh and report lifecycle | 5 | 2 P1, 3 P2 | [Orchestration review](orchestration.md) |
| Standards: report presentation and PDF contracts | 9 | 2 P1, 6 P2, 1 P3 | [Report/PDF review](report-pdf.md) |

Each detailed finding includes current file locations, a concrete trigger, impact, proposed solution, and regression checks. Prompt-quality/design opportunities are labeled separately and excluded from the defect count. The Standards slice also records maintainability heuristics separately from documented accessibility, localization, provenance and export-fidelity violations.

## Spec

### Documents and Patient Snapshots

| ID | Priority | Issue | Concrete solution |
| --- | --- | --- | --- |
| DS01 | P1 | Editing a document date rewrites independently sourced lab/event dates. | Restrict date propagation to facts derived from that document date; preserve row-level decisions and history. |
| DS02 | P1 | The 24k snapshot truncator removes late clinical facts and safety context, sometimes retaining only an empty heading. | Budget complete clinical sections, reserve material facts and safety constraints, and expose omissions. |
| DS03 | P1 | A superseded extraction can delete a newer extraction's structured facts. | Stage immutable fact revisions and atomically promote the accepted revision; fence cleanup to its owner. |
| DS04 | P1 | Removing the last fact leaves the obsolete snapshot current. | Publish an explicit empty snapshot occurrence and invalidate dependent analyses. |
| DS05 | P1 | Document deletion conflicts with protected Case Refresh references; deleting unprotected snapshots destroys history. | Use retained-source exclusion plus a replacement snapshot; handle physical erasure through a deliberate graph-aware workflow. |
| DS06 | P1 | Snapshot text includes evidence absent from its source manifest. | Build lineage from every included fact/revision, independent of narrative limits. |
| DS07 | P2 | Historical extraction rows consume query limits before current-source filtering. | Select accepted eligible revisions in SQL before ordering and applying clinical budgets. |
| DS08 | P1 | Failed re-extraction after a text correction still marks the document ready while retaining contradicted facts. | Save a new draft revision and promote only validated extraction or explicit fact-level confirmation. |
| DS09 | P2 | Legacy Markdown correction overwrites the original machine extraction and source artifacts. | Route edits through immutable revision commands and preserve original bytes/provenance. |
| DS10 | P2 | Reader language changes the global clinical snapshot head. | Separate language-neutral clinical identity from localized rendering derivatives. |
| DS11 | P2 | Manual fact changes can permanently miss snapshot invalidation after a transient rebuild failure. | Persist a durable clinical revision/dirty marker with the mutation and reconcile it. |

See [the full document/snapshot findings](document-snapshot.md) for evidence and regression cases.

### LLMs, prompts and analysis

| ID | Priority | Issue | Concrete solution |
| --- | --- | --- | --- |
| LLM-01 | P1 | MTB retries reload later document revisions under the original input identity. | Pin source insight IDs, artifact digests and snapshot; bind grounding caches to the same package. |
| LLM-02 | P1 | The production MTB path accepts fabricated citation URLs that satisfy format/count checks. | Validate every published external claim against provider-derived sources and supporting spans; allow honest partial output. |
| LLM-03 | P1 | A hidden 16k per-source cap can omit the entire prerequisite guideline analysis. | Give patient facts, prior analysis and reference sections separate budgets; propagate omissions and abstention. |
| LLM-04 | P2 | Guideline scalar assertions and invented section references bypass evidence validation. | Validate an exact section registry and evidence coverage for populated scalar fields as well as arrays. |
| LLM-05 | P2 | Hereditary-risk schema forces a classification even when evidence is unknown. | Add and preserve an explicit not-assessed state throughout schema, UI and exports. |
| LLM-06 | P1 | Patient education lacks the source and medication safeguards used elsewhere. | Require a source-linked documented plan, reconciliation constraints and structured publication validation. |
| LLM-07 | P2 | Truncated education output is cached and exported as complete. | Reject unsuccessful finish reasons before storage; validate completion and old cached artifacts. |
| LLM-08 | P2 | Grounded research briefs erase negation, exact variants and biomarker measurements. | Use a typed de-identified research object preserving polarity, value/unit and gene/variant relationships. |
| LLM-09 | P2 | GeminiAdapter turns its own retryable completion errors into terminal errors. | Preserve typed errors and classify provider failures from structured reasons/status. |
| LLM-10 | P2 | The record-only Second Opinion pass still enables external search and assigns input-source provenance automatically. | Remove search from that pass and require actual claim/source bindings. |

**Deployment distinction:** LLM-08 concerns the grounded path enabled in checked-in staging/preview configuration. Default production flags still use the legacy path affected by LLM-02. Activating the newer path without repairing the brief would exchange one defect for another. The audit inspected configuration; it did not query live deployed settings.

See [the full LLM findings](llm-analysis.md) for evidence, prompt-quality improvements and regression cases.

### Orchestration and report lifecycle

| ID | Priority | Issue | Concrete solution |
| --- | --- | --- | --- |
| ORCH-01 | P1 | Interrupted planning leaves a partial/empty Case Refresh that retries do not repair. | Persist the planning command and initialization phase; resume materialization before allowing admission. |
| ORCH-02 | P2 | An active subset silently absorbs a request for additional analysis families. | Check dependency-set coverage before deduplication; durably add or schedule missing work. |
| ORCH-03 | P2 | Second Opinion selects an unrelated newer prerequisite, including one its worker rejects for language/version mismatch. | Resolve the exact completed prerequisite edge and immutable result ID. |
| ORCH-04 | P1 | Report regeneration overwrites historical content while retaining the previous PDF and artifact identity. | Allocate per-generation immutable reports, separate cache lookup from publication, and version PDF derivatives. |
| ORCH-05 | P2 | Professional-report status can return the old completed job while its replacement is active. | Select active execution independently of published artifact; use durable generation ordering. |

See [the full orchestration findings](orchestration.md) for database reproductions and recovery designs.

## Standards

| ID | Priority | Issue | Concrete solution |
| --- | --- | --- | --- |
| RPDF-1 | P1 | Markdown blockquotes are discarded, removing explicit AI-review and language-fallback warnings. | Render quoted content and move mandatory notices into explicit presentation fields. |
| RPDF-2 | P1 | Arabic/Thai common PDFs and Chinese direct trial PDFs contain unreadable glyphs. | Embed script-complete fonts, shape/bidi correctly, support mixed scripts, and fail visibly on font failure. |
| RPDF-3 | P2 | Evidence hyperlinks and inline emphasis disappear. | Render inline runs and PDF annotations; include printable source URLs/identifiers. |
| RPDF-4 | P2 | Clinical tables flatten into unaligned pipe-separated paragraphs. | Render measured cells, wrapped rows and repeated headers with tested page splitting. |
| RPDF-5 | P2 | V5 clinician PDFs omit verified-conflict explanations and supporting criterion detail. | Render the authorized governed export projection consistently across web/PDF/CSV. |
| RPDF-6 | P2 | Historical report links open the latest family artifact instead of the selected one. | Add authorized immutable-artifact destinations for every report family. |
| RPDF-7 | P2 | Manual PDF recovery defaults source language to English. | Resolve Effective Language from the immutable artifact in every loader. |
| RPDF-8 | P2 | Safety/interpretation labels remain English inside localized reports. | Localize notices/domain labels or declare a coherent artifact-level language fallback. |
| RPDF-9 | P3 | Caregiver guideline embeds add a second page-level heading. | Pass the correct nested heading level and test the completed report inside its shell. |

See [the full report/PDF review](report-pdf.md) for documented standards, screenshots and exact source locations. The production PDFKit renderer, alternate unused React-PDF templates, and separate trial exporter are a **possible duplicated-logic / divergent-change smell**, not an additional counted defect. A shared presentation contract would make their behavior and tests easier to keep aligned.

## Implementation sequence and acceptance criteria

This is a dependency-based implementation plan, not a request to execute changes or re-rank the two review axes.

1. **Stabilize accepted evidence.** Fix DS01/DS03/DS08/DS09 and LLM-01 around one immutable source-revision interface. Acceptance: a superseded writer cannot alter accepted facts; a correction cannot publish contradicted evidence; every analysis consumes exactly its pinned revision.
2. **Make snapshot identity and completeness explicit.** Fix DS02/DS04/DS06/DS07/DS10/DS11 and LLM-03 together. Acceptance: all included facts have source lineage; excluded facts are disclosed; empty state is representable; language views do not move the clinical head; every committed mutation has recoverable invalidation.
3. **Repair planning and immutable report publication.** Fix ORCH-01–05 and DS05. Acceptance: interrupt every state transition and recover without missing/duplicate work; preserve old reports/PDFs while publishing replacements with distinct IDs; consume the exact prerequisite result.
4. **Enforce analysis publication contracts.** Fix LLM-02/04–10. Acceptance: unknown remains unknown, incomplete output is unpublished, citations resolve to validated supporting evidence, and record-only work cannot cross an external-search boundary. Evaluate the grounded path before promotion.
5. **Repair report delivery semantics and layout.** Fix RPDF-1–9 against the production renderer and direct trial exporter. Acceptance: warning, sources, conflict reasons and artifact identity survive every format; all enabled locales render legibly; long tables paginate; history and PDF actions stay on the selected revision.
6. **Audit affected historical artifacts using retained evidence.** Inventory bulk date changes, corrected-ready documents with failed extraction, incomplete source manifests, mutable report/PDF pairs and unsupported-language PDFs. Preserve original records, record uncertainty, regenerate labeled replacements where inputs are recoverable, and route ambiguous cases to Clinical Review Tasks. Do not silently certify or relabel historical output.

## Prompt and analysis quality program

The detailed review identifies concrete prompt defects. Beyond those fixes, add an adjudicated synthetic/de-identified evaluation corpus covering missing/conflicting evidence, medication status, negation, exact molecular variants, OCR errors, long cases and each supported language.

Measure separately: supported-claim precision, material-fact omission, evidence-reference validity, abstention when evidence is insufficient, source/currentness accuracy, and clinician/patient readability. Do not use word count, citation count or model self-confidence as a proxy for analysis quality. Bind evaluation evidence to model, prompt, schema, policy and renderer versions. Keep these clinical quality evaluations separate from deterministic software tests; no live model-quality score was measured in this audit.

## Verification

- **Full existing test run:** 467 files passed, 2 failed, 2 skipped; 3,080 tests passed, 1 failed, 6 skipped; two worker-start errors. See [full-test.log](full-test.log). This was **not a green full run**.
- The Stripe suite hook timeout and two trial-suite worker-start timeouts all passed unchanged in a focused rerun: **3 files / 18 tests**. See [timeout-rechecks.log](timeout-rechecks.log).
- The professional-report replacement assertion failed again in isolation: expected queued replacement, received old completed job. It is tracked as ORCH-05; see [pro-reports-recheck.log](pro-reports-recheck.log).
- Existing focused review suites also passed: document/snapshot 85 tests, LLM 102 tests, web/PDF 103 tests. These overlap the full suite and each other; they are not additional unique test counts.
- **22 diagnostic probes** reproduced current defects: 10 document/snapshot, 8 LLM, 4 orchestration. Their `.test.ts.txt` sources are retained outside normal test discovery; they assert defective behavior and must be inverted when turned into regression tests.
- **Seven synthetic PDFs** were generated, with representative pages rendered and inspected. [English common-renderer example](pdf-fixtures/clinical-en.pdf), [Arabic corruption](pdf-fixtures/clinical-ar.png), [Spanish V5 mixed-language example](pdf-fixtures/trial-v5-es.png), [Chinese direct-trial corruption](pdf-fixtures/trial-v5-zh.png). The fixtures intentionally expose defects; they are not polished report deliverables.
- Local tests used the pinned pnpm through `corepack pnpm --config.verifyDepsBeforeRun=false` or the installed Vitest binary because the generic wrapper attempted dependency reconciliation. No dependencies changed.
- Lint/build were not rerun: no production source changed. No live authenticated browser session, provider generation, real patient-data audit, clinical adjudication or deployed-environment verification was performed. Assertions about production/staging pathways refer to checked-in source and configuration.

**Axis totals:** Spec **26 findings**, with source-revision publication/data loss among its most consequential issues; Standards **9 findings**, with unreadable supported-language PDFs its clearest severe failure. Each axis remains independently reported in the linked reviews.
