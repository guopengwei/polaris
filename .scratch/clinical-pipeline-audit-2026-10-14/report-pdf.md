# Report presentation and PDF audit

Audit baseline: `b65e1e14671d75128589be0ec1bf6090986da9ec` (full current implementation, not a diff). No product code was changed. Fixtures contain only synthetic text, never patient data.

## Scope and evidence

Reviewed `CONTEXT.md`, `docs/README.md`, the accessibility/UI contract, report/queue read-model documentation, trial export documentation, web report workspace and family routes, report-index links/currentness, PDF loaders/generator/parser/renderer, the alternate React-PDF templates, patient PDF recovery, and the direct Trial Candidate Assessment PDF exporter. Professional patient-education PDFs pass through the common PDF Worker; HIS exports are structured data, outside this PDF-layout slice.

The production PDF Worker calls `renderPdfWithPdfKit`. Most files under `workers/pdf/templates/` are not called from the production generator. Their good-looking `RichText`, `DataTable`, and Link components do not describe what users download.

Validation:

- 19 existing focused test files, 103 tests passed. The first invocation through the bundled `pnpm` wrapper tried dependency reconciliation and aborted without a TTY. Running the installed `./node_modules/.bin/vitest run ...` directly succeeded. No dependency installation or removal was performed.
- Created actual PDFs with the production renderer for English (blockquote warning, citation links, a table), Arabic, Thai, and a six-page long report.
- Created actual direct Trial Candidate Assessment V5 PDFs for English, Spanish and Chinese, including a distinctive verified-conflict explanation.
- Rendered seven representative PNG pages with Poppler and inspected them. Fontconfig cache-write warnings did not prevent rendering. Extracted text with `pdftotext`; inspected link annotations/fonts with `pypdf`.
- PDFs, screenshots and reproducible scripts are in `.scratch/clinical-pipeline-audit-2026-10-14/pdf-fixtures/`. These are intentionally failing diagnostic examples, not polished deliverables.

## Findings

### RPDF-1 — P1: Blockquote parsing silently removes clinical warnings from distributed PDFs

**Location:** `workers/pdf/utils/markdown-parser.ts:272-273` (unhandled token fallback); `app/lib/analysis-report/distribution.ts:55-57`; `workers/pdf/data-loaders.ts:627-639`.

**Trigger:** Any current analysis report is serialized by `buildAnalysisReportMarkdown`, which starts with `> **UNVERIFIED AI DRAFT — CLINICIAN REVIEW REQUIRED.**`. Language fallback notices are likewise prepended as blockquotes. The parser implements heading/paragraph/list/table/code only; every blockquote is discarded.

**Impact:** The clinical-review requirement and original-language notice vanish from downloadable/emailed PDFs, as does any quoted clinical caution or excerpt in report content. The separately rendered generic educational disclaimer does not restore the missing explicit AI/verification warning or fallback explanation. This is content loss, not cosmetic formatting.

**Evidence:** Calling `parseMarkdownToBlocks` on the mandatory warning returns `[]`. `clinical-en.pdf` and its PNG show neither the AI warning nor the second quoted treatment warning, despite both being present in the fixture markdown.

**Solution:** Represent blockquotes in the parsed tree and recursively render their content. Render mandatory artifact/safety/language notices as explicit presentation fields independent of model Markdown. Preserve the warning in both worker and direct trial exports.

**Regression:** Extract text from actual generated PDF bytes and require the mandatory warning, fallback notice and a nested quoted clinical paragraph; assert they are visually prominent on page one. Existing parser tests do not cover blockquotes.

### RPDF-2 — P1: Supported report languages generate unreadable PDF glyphs

**Location:** `workers/pdf/utils/pdfkit-renderer.ts:177-233`, especially unconditional Helvetica fallback at `228-232`; `workers/pdf/generator.ts:66-80`; `app/lib/services/trial-candidate-assessment-pdf.server.tsx:50-77`.

**Trigger:** Arabic or Thai report content is sent to the common renderer. Font selection recognizes only CJK/Lao/Myanmar and otherwise selects built-in Helvetica. Missing or invalid custom font bytes are also silently accepted and cause the same fallback. The direct trial exporter registers no custom font at all, including for CJK. The common generator's mutually exclusive `if/else if` loads only one script font for a mixed-script report.

**Impact:** Entire clinical reports, titles and disclaimers are published successfully but display gibberish. Arabic additionally overflows/clips at the right edge in the fixture. Right alignment is not Arabic shaping/bidi support. Chinese trial PDFs have corrupted title, warning, labels and overlapping text. This directly contradicts availability of the known locales in `app/lib/i18n/config.ts` and the UI/domain language contract.

**Evidence:** Visually inspected `clinical-ar.png`, `clinical-th.png`, and `trial-v5-zh.png`. The first two PDFs contain only `/Helvetica` and `/Helvetica-Bold` font resources. Chinese trial corruption is independent of the common renderer because it uses React-PDF directly.

**Solution:** Share a script-aware font layer between both PDF paths, embed fonts covering every enabled locale, implement proper shaping/bidi where necessary, and use per-run fallback for mixed scripts. Treat required font load/registration failure as a retryable render failure, never a ready PDF. Version the presentation output so repaired exports can be regenerated without overwriting the immutable source report.

**Regression:** Generate and render a real fixture for all 16 known locales, plus Arabic/English and CJK/Lao mixtures. Check extracted Unicode, bounding boxes, glyph coverage and readable screenshots; test unavailable font objects explicitly. Script-detection booleans alone cannot verify rendering.

### RPDF-3 — P2: The production PDF renderer discards evidence URLs and inline emphasis

**Location:** `workers/pdf/utils/pdfkit-renderer.ts:330-357`; `workers/pdf/utils/markdown-parser.ts:43-61`; `app/lib/analysis-report/distribution.ts:48-53,97-102`.

**Trigger:** A source is encoded as `[trial protocol](https://...)`, including the standard V2 source directory and finding references. The parser retains `runs[].href` but flattens `block.text` to the display label. The production renderer writes only `block.text`/`block.items`, never the runs.

**Impact:** Clinicians receive source labels/IDs without clickable URLs or even a visible URL to copy. A report claiming evidence linkage becomes materially harder to verify away from Polaris. Bold/italic clinical qualifiers are also lost. The React-PDF `InlineRuns` component supports links, but is not in this production path.

**Evidence:** `clinical-en.pdf` contains zero `/Link` annotations. Extracted text includes “Trial protocol” and “Source publication” but neither `clinicaltrials.gov` nor the DOI URL. The fixture parser output contains the expected `href`, demonstrating loss in rendering.

**Solution:** Render inline runs with continued text, link annotations and font/style changes. Include a human-readable reference directory with full URLs or persistent identifiers for print. Preserve inline links in table cells as well.

**Regression:** Parse actual PDF annotations and require the expected HTTPS destinations; extract visible reference URLs; visually inspect bold qualifiers. Use the production generator rather than unused template smoke tests.

### RPDF-4 — P2: Clinical tables are converted into ambiguous, unaligned prose

**Location:** `workers/pdf/utils/pdfkit-renderer.ts:362-377`.

**Trigger:** A guideline comparison, supplement-interaction table, MTB evidence matrix or other Markdown table reaches the production PDF renderer. Every row is converted with `.join(" | ")` into a normal paragraph.

**Impact:** Column boundaries and header association disappear once long cells wrap. Multi-page rows can continue on another page with no repeated headings. Clinicians cannot reliably scan intervention/evidence/contraindication columns as they can on the website. This affects normal generated content: guideline composition explicitly emits Markdown tables.

**Evidence:** `clinical-en.png` shows three columns rendered as free text with pipe separators; `clinical-long-p2.png` shows wrapped rows spanning several lines without aligned columns or continuation context. There is no column measurement, row layout, repeated header or row pagination in the production renderer.

**Solution:** Implement a table primitive with computed column widths, cell wrapping, borders/spacing, repeated header rows, and explicit page splitting; alternatively route production through a proven shared table renderer after validating Worker compatibility. Keep header with the first row and headings with subsequent content.

**Regression:** Render short/long cells, escaped pipes, four-plus columns and a table crossing multiple pages. Compare text bounding boxes and screenshots for cell overlap, header repetition and complete content.

### RPDF-5 — P2: V5 clinician PDFs omit the reason for a verified trial exclusion

**Location:** `app/lib/services/trial-candidate-assessment-pdf.server.tsx:139-179` (V5 branch), compared with the legacy detailed branch at `209-265` and CSV export at `app/lib/trial-candidate-assessment/export.ts:151-156`.

**Trigger:** A V5 candidate contains `clinicalRelevance`, `screeningOutlook` and `recruitingSiteProximity` and an authorized clinician/admin exports it. The V5 branch prints the outlook label and confirmation needs, but never prints `screeningOutlook.reasons`, `verifiedConflicts`, `criterionFindings`, interventions, or the detailed sites/contacts. These fields are present and not concealed for clinicians in the export route.

**Impact:** A PDF can say “Known exclusion conflict” without saying which criterion conflicts or which evidence supports it; clinician evidence available on the site and in CSV/JSON is lost. The output cannot serve the documented screening discussion/review function. Patient-role redaction should remain intact; this concerns already-authorized clinician detail.

**Evidence:** The `trial-v5.ts` fixture supplies the unique explanation `VERIFIED_CONFLICT_MARKER: exclusion criterion is met.` in both outlook reasons and verified conflicts. `trial-v5-en.pdf` contains the conflict label but neither explanation nor criterion text. The displayed “Confirmation needed: none recorded” provides no recovery context. Current trial docs require preservation of criterion evidence, sites, provenance, and meaning across export formats.

**Solution:** Keep the three-answer summary, then render authorized conflict, uncertainty, source and criterion details from the same governed export projection used by the UI/CSV/JSON. Reuse semantic export data rather than maintain an independently abbreviated V5 branch. Preserve role-based evidence concealment.

**Regression:** Export a V5 clinician fixture containing a verified conflict, unknown criterion and recruiting-site contact; extract and compare these semantics against the UI projection/CSV. Repeat with a patient-redacted fixture to ensure sensitive facts remain absent.

### RPDF-6 — P2: Report history “View” opens a different artifact

**Location:** `app/lib/services/report-index.server.ts:899-901`; `app/components/reports/report-index.tsx:228-230`; consumers at `app/routes/dashboard/second-opinion.tsx:435-445` and `app/routes/dashboard/molecular-tumor-board.tsx:499`.

**Trigger:** A patient or caregiver opens any non-latest guideline, trial, second-opinion or MTB history row. The index computes identity/date/snapshot/PDF metadata for that historical artifact but includes the artifact ID in the destination only for Deep Search. Other family destinations are the same URL for every history row. Second Opinion deliberately displays only the latest result; MTB selects `tasks[0]`.

**Impact:** “View” silently opens a different report than the dated, snapshot-bound artifact selected. Users cannot reliably inspect historical results or reconcile the listed freshness/PDF badge with the opened report. This undermines the immutable-history and currentness model even if authorization is correct.

**Solution:** Add immutable artifact-ID parameters/routes for all report families, enforce patient-scoped authorization in their loaders, and select that artifact explicitly. Preserve selected artifact identity in view/section navigation and PDF actions. Keep family cards as “latest” links; history rows must resolve exactly.

**Regression:** Seed two completed artifacts with different report content/snapshot/date in each family. Open the older row from both patient and support indexes and assert the exact ID/content and PDF endpoint, plus rejection of another patient's artifact ID.

### RPDF-7 — P2: Manual PDF recovery changes the artifact language to English

**Location:** `app/lib/services/patient-report-recovery.server.ts:181-191`; consumers at `workers/pdf/data-loaders.ts:311`, `453`, `492`; default at `app/lib/validations/report-pdf.ts:12`.

**Trigger:** A non-English Deep Search, patient-education or trial-search PDF failed and the patient uses free PDF retry/Needs attention. `resumeReportPdfRecovery` constructs a queue message without `language`, so it defaults to `en`; these three loaders use message language rather than reading durable source language.

**Impact:** The recovered PDF receives English headings, language metadata, section labels and disclaimers around an unchanged foreign-language report body, with no translation/fallback provenance. The result is stored at the original report's cache key and reused. Scheduled recovery does supply language, so behavior differs depending on recovery path.

**Solution:** Resolve Effective Language from the immutable source artifact/job in the data loader for every report family; queue language should be advisory/legacy fallback. Include durable effective/requested language and fallback provenance in recovery decisions if needed, never infer language from the retrying user's preference.

**Regression:** Recover failed Spanish Deep Search, patient-education and trial PDFs through the actual free-recovery command, then assert the loaded presentation and extracted PDF labels remain Spanish. Include original unsupported-locale fallback metadata.

### RPDF-8 — P2: Safety and interpretation copy remains English in localized report surfaces

**Location:** `app/components/reports/ReportMedicalNotice.tsx:25-27` and `app/lib/analysis-report/distribution.ts:21-22`; V4/V5 trial PDF constants at `app/lib/services/trial-candidate-assessment-pdf.server.tsx:16-35`; raw enum rendering at `app/components/reports/analysis-report-workspace.tsx:660-661`.

**Trigger:** A user reads a non-English V2 analysis workspace or downloads a non-English trial assessment. The prominently displayed AI/clinician-review warning is an English constant. Priority/certainty/status values are rendered by replacing underscores, and new trial interpretation labels are English constants mixed with translated dictionary labels.

**Impact:** The surrounding UI/report presents as localized but the clinical limitations and interpretation language are not understandable to all intended readers. The direct trial exporter also lacks the explicit fallback notice described for staging V4/V5 reports. This is distinct from glyph corruption: Spanish fonts work and the copy is still wrong-language.

**Evidence:** `trial-v5-es.pdf` has a Spanish title/disclaimer but English “Why it may fit”, “Screening outlook”, “Confirmation needed”, “Registry-listed recruiting site”, “Portfolio status”, and internal lifecycle/portfolio values. The same values are visible in the corresponding PNG. The shared web warning is statically English in every language.

**Solution:** Put safety warnings and domain enum labels in the locale dictionaries and require localized labels at the export boundary. If a staging assessment intentionally remains English, use an explicit whole-artifact fallback notice with requested/effective language instead of a silently mixed artifact. Keep exact source-language protocol text separate and labeled.

**Regression:** Assert translated warning and enum labels in Spanish/Arabic report component tests; extract trial PDF text to verify the locale policy/fallback notice. Do not only scan JSX literals: shared constants and interpolation paths must be covered.

### RPDF-9 — P3: Caregiver guideline reports create a second page-level heading

**Location:** `app/components/guideline/CaregiverGuidelinesContent.tsx:560-573`; default at `app/components/reports/analysis-report-workspace.tsx:211`; surrounding shell at `app/routes/dashboard/support.patients.$patientId/_layout.tsx:240`.

**Trigger:** A current V2 guideline report renders in the caregiver patient workspace. The shell already renders the page `h1`; the shared report workspace is invoked without `headingLevel`, whose default is `h1`.

**Impact:** The page has two competing top-level headings, contrary to the explicit accessibility contract that workspace child routes start at `h2`. Support second-opinion/MTB callers already pass `headingLevel="h2"`, so this is an inconsistent caller, not a limitation of the shared component.

**Solution:** Pass `headingLevel="h2"` for the caregiver guideline workspace and audit the other nested callers; ideally require the heading level when used in workspace shells.

**Regression:** Render a completed report inside the support workspace shell and assert one `h1` and a correctly labeled report `h2`; include deferred-module resolution so the assertion is not limited to the loading skeleton.

## Cross-cutting design and test observations

These are maintainability/coverage recommendations, not additional independent defects:

1. Three diverging output paths now exist: a production PDFKit Markdown renderer, unused React-PDF report templates, and a separate direct trial React-PDF exporter. The latter two imply coverage/features (tables, links, polished layout) that do not govern production worker outputs. Choose one report presentation contract and a small renderer boundary; remove dead templates after migrating any useful behavior.
2. Test assertions such as “Buffer length greater than 100” and “R2 object exists” prove a file was emitted, not that evidence, disclaimers, language or table meaning survived. Existing 103 passing tests coexist with directly reproduced corruption/content loss. Use byte/text/annotation checks plus a compact visual corpus.
3. Add a renderer/presentation version to PDF storage keys and a controlled regeneration path. The current `generator.ts:107-111` reuses an existing R2 object forever by report ID; fixing rendering alone does not repair PDFs users already downloaded or cached. Keep source analysis immutable and regenerate a labeled presentation derivative.
4. Baseline exported accessibility is limited: generated PDFKit fixtures report `Tagged: no`. Assess tagged structure, meaningful document language/title, reading order and accessible tables alongside web axe coverage. This audit did not claim WCAG/PDF-UA certification or run live authenticated browser testing.
5. Evaluate clinical-report navigation with actual long localized content on 375/768/1024/1440 px, keyboard, dark mode and RTL after fixes. This slice used component tests and code inspection for web surfaces, and actual rendered PDFs for layout; it did not use production patient records or claim a live deployment audit.

## Commands run

The PDF fixture scripts were subsequently renamed to `.ts.txt` to keep audit-only code out of repository lint/typechecking. Restore a temporary `.ts` copy at the original path to reproduce these historical commands, then remove that copy.

```sh
./node_modules/.bin/vitest run tests/pdf.worker.test.ts tests/pdf.templates.test.tsx tests/pdf.markdown-parser.test.ts tests/pdf.cjk-detection.test.ts tests/pdf.guideline-markdown.test.ts tests/pdf.second-opinion-markdown.test.ts tests/analysis-report-workspace.test.tsx tests/report-index.service.test.ts tests/deep-search-report-viewer.test.tsx tests/mtb-clinical-report-panel.test.tsx tests/report-action-menu.test.tsx tests/api.report-pdf-routes.test.ts
./node_modules/.bin/vitest run tests/trial-candidate-assessment.presentation-seam.test.ts tests/trial-candidate-assessment.v5-three-answers.test.ts tests/report-pdf-recovery.test.ts tests/api.report-pdf-retry-route.test.ts tests/patient-reports.route.test.tsx tests/report-pdf.server.test.ts tests/analysis-report-route-defaults.test.ts
node --import tsx .scratch/clinical-pipeline-audit-2026-10-14/pdf-fixtures/render.ts
node --import tsx .scratch/clinical-pipeline-audit-2026-10-14/pdf-fixtures/trial-v5.ts
```

Poppler was used to render the emitted PDFs and extract their text; `pypdf` checked annotation/font resources. Existing Deep Search component suites emitted React `act(...)` warnings, and trial PDF tests emitted a pdfjs standard-font-data warning; all assertions passed.
