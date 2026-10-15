# Clinical pipeline audit remediation

Status: all 35 findings resolved and deployed to staging and production on October 14, 2026 (Pacific time). Historical clinical review remains a separate operational task.
Baseline: `b65e1e14671d75128589be0ec1bf6090986da9ec`.

All 35 counted findings have code and regression coverage. The original audit
records and diagnostic probes remain retained. The [production release record](../../docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md)
identifies the deployed versions and live verification. Neither software tests
nor deployment certify historical clinical output.

| Finding | Resolution | Regression evidence (tests/) |
| --- | --- | --- |
| DS01 | Metadata-only date edits preserve fact-level dates and provenance. | document-storage.server; clinical-pipeline/document-snapshot |
| DS02 | Prioritized complete context sections and explicit omissions. | clinical-pipeline/document-snapshot |
| DS03 | Claim-fenced structured writes, compensation, and attempt publication. | clinical-pipeline/document-snapshot; document worker suites |
| DS04 | Explicit empty clinical snapshot after final withdrawal. | clinical-pipeline/document-snapshot |
| DS05 | Retained-source exclusion with historical snapshots/files preserved. | document-storage.server; document-recovery-support.server; patient-dashboard.documents |
| DS06 | Complete source and fact-digest manifests, including retained revisions. | clinical-pipeline/document-snapshot |
| DS07 | Accepted-source SQL selection before clinical budgets. | clinical-pipeline/document-snapshot |
| DS08 | Failed corrections remain excluded drafts with durable review status. | document-insights.server; clinical-pipeline/document-snapshot |
| DS09 | Separate immutable jobs and artifacts for Markdown corrections. | document-insights.server |
| DS10 | Localized views share one canonical clinical head. | clinical-pipeline/document-snapshot |
| DS11 | Atomic dirty revision triggers, guarded publication, bounded recovery. | clinical-pipeline/document-snapshot; snapshot publication suites |
| LLM-01 | Snapshot-pinned, digest-verified MTB source package on every producer. | clinical-audit-sources; molecular-tumor-board.worker; case-refresh-mtb-dispatch |
| LLM-02 | Provider-bound citations; honest partial record-only fallback. | clinical-audit-llm; molecular-tumor-board-grounded-report |
| LLM-03 | Separate source budgets, no hidden per-source cap, fail closed on omissions. | clinical-audit-llm; grounded-evidence |
| LLM-04 | Exact source section and scalar/array evidence coverage. | clinical-audit-llm; guideline-audience |
| LLM-05 | Unknown hereditary risk remains not_assessed through output. | clinical-audit-llm; guideline-report; report presentation tests |
| LLM-06 | Patient education requires governed exact-source content and review. | clinical-audit-completion; workers/pro-reports |
| LLM-07 | Non-STOP education output never reaches storage or PDF. | clinical-audit-completion |
| LLM-08 | Typed research facts preserve relationships, negation, variants and units. | clinical-audit-llm; grounded-evidence |
| LLM-09 | Typed provider errors retain bounded retry and terminal classification. | clinical-audit-llm; gemini-adapter |
| LLM-10 | Record-only Second Opinion disables search and requires exact source bindings. | clinical-audit-llm; second-opinion.fail-closed |
| ORCH-01 | Persisted planning command and initialized-revision admission gate. | clinical-pipeline/planning-recovery |
| ORCH-02 | Durable family extensions with stable billing and dependency closure. | clinical-pipeline/planning-recovery |
| ORCH-03 | Second Opinion consumes its exact prerequisite artifact and versions. | clinical-pipeline/planning-recovery; case-refresh-guideline-selection |
| ORCH-04 | Immutable execution artifacts, exact retry recovery, versioned PDFs. | guideline.worker.runtime; second-opinion.worker.runtime; clinical-pipeline/report-publication |
| ORCH-05 | Active professional execution selected independently of old artifact. | services/pro-reports |
| RPDF-1 | Quoted warnings retained and mandatory notices explicit. | clinical-pipeline PDF byte regressions |
| RPDF-2 | Shared script fonts, shaping/bidi, mixed scripts and fail-closed font loading. | all 16 locale PDFs; mixed-script byte/layout regressions |
| RPDF-3 | Inline emphasis, clickable links and printable URLs retained. | PDF byte/parser regressions |
| RPDF-4 | Measured wrapped table cells and repeated headers across pages. | long-table PDF byte/layout regression |
| RPDF-5 | V5 conflict reasons and supporting criteria share authorized export projection. | trial-candidate-assessment export/PDF tests |
| RPDF-6 | Authorized exact-artifact history routes for patient and support. | clinical-pipeline/pdf-recovery-history; report-index.service |
| RPDF-7 | PDF retry derives effective language from immutable source artifact. | clinical-pipeline/pdf-recovery-history |
| RPDF-8 | Localized safety/interpretation labels and explicit artifact fallback. | analysis-report-workspace; all 16 locale PDF fixtures |
| RPDF-9 | Embedded caregiver report retains a single shell-level h1. | caregiver-guidelines-content |

## Detailed evidence

Current system contracts are maintained in [Clinical evidence and Patient Snapshots](../../docs/architecture/clinical-evidence.md),
[Clinical analysis contracts](../../docs/architecture/clinical-analysis-contracts.md),
[Case Refresh](../../docs/architecture/case-refresh.md), and
[Report PDFs](../../docs/operations/report-pdf.md). The implementation records
below preserve the sequence and scope of their original verification.

- [Document/snapshot and immutable publication changes](remediation-documents.md)
- [LLM contracts and source provenance](remediation-llm.md)
- [Planning/recovery and billing](remediation-planning.md)
- [Report/PDF presentation and visual evidence](remediation-pdf.md)

## Release and historical-data work

Both environments received migrations 0090–0092, all 19 Workers, and six pinned
full font assets through the coordinated GA/SO writer cutover. Live checks
verified every active version, 20 HTTP/asset responses per environment, unchanged
secret names and bindings, enabled queue delivery, and zero remaining dirty
snapshot heads. The production clinical release activation pointer was preserved.
The [rollout procedure](../../docs/operations/clinical-pipeline-audit-rollout.md)
contains the prerequisites and a bounded, SELECT-only historical inventory
command. Operational verification used content-free database aggregates;
historical clinical artifacts were not adjudicated or repaired.

The inventory selects candidates for review; it does not certify old dates,
reports or PDFs. Preserve original artifacts, resolve ambiguous facts through
Clinical Review Tasks, and label any replacements. Legacy MTB jobs without a
source package require a new generation. Incomplete education and oversized
evidence stop for review instead of being presented as complete output.

## Final verification

- Deployment preflight completed a green full suite: **481 files / 3,201 tests
  passed**, with two files / three live tests skipped. See
  [full preflight run](deployment/full-tests-final.log). This supersedes the
  earlier non-green implementation sweep below.
- Staging exposed a PDF module-startup error missed by packaging. The corrected
  font loader passed **37 focused PDF tests**, strict types, actual workerd
  startup and six mixed-script PDFs using full production fonts. Both apps were
  rebuilt before final deployment. See [runtime evidence](deployment/pdf-runtime/README.md)
  and the [release record](../../docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md).
- App production build, React Router type generation, and strict TypeScript: passed.
- Biome: passed with warnings; locale scan and coverage: passed for all sixteen
  locales with zero translation issues. D1 write-model and module-size gates:
  passed. `git diff --check`: passed.
- Initial whole-repository sweep: 470 files / 3,160 tests passed, with 14
  assertion failures in eight suites and one unrelated worker-start timeout.
  This initial run was not green. Every failed assertion was corrected and the
  timed-out suite rerun; the combined nine-suite recheck passed **104 tests**.
  See [initial sweep](remediation-full-test-initial.log) and
  [complete failure recheck](remediation-full-test-rechecks.log).
- Final focused LLM aggregate: **23 files, 258 tests passed**. The later retained
  source-order integration regression passed with **3 files, 28 tests**.
- Final PDF aggregate: **17 files, 121 tests passed**; 22 real synthetic PDF
  outputs cover all sixteen locales, two mixed-script cases, a twelve-page
  table, and three direct trial-export requests. PDF Worker bundling and font
  checksum/lockfile verification passed.
- Final manual correction / snapshot / Patient Action aggregate: **3 files,
  38 tests passed**, including diagnosis withdrawal and preservation of clinical
  field tails. Planning, migration metadata and historical inventory checks are
  recorded in the planning remediation.
- Final document worker aggregate: **5 files, 46 tests passed**, including
  twelve R2/SQL interleaving cases, a human revision before the successor job
  exists, and revocation before the attempt counter changes. The final document
  Worker bundle dry run, TypeScript, Biome, module-size and D1 write-model gates
  passed. See [worker regression log](remediation-document-attempt-tests.log)
  and [local bundle log](remediation-document-worker-dry-run.log).

Counts overlap across focused runs and are not summed. Logs are retained here.
No live provider generation, authenticated patient journey, email delivery or
payment submission was initiated for validation. Routine deployed background
processing resumed after cutover. Clinical adjudication and historical repair
remain separate from the completed software release.
