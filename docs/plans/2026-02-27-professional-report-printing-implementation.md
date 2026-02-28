# Professional Report PDF Generation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace print-only report output with production-grade downloadable PDFs and optional email delivery for all core AI report types.

**Architecture:** Add a dedicated `pdf-worker` queue consumer that renders report-type-specific PDFs with `@react-pdf/renderer`, uploads them to R2, and stores `pdf_key` state in D1. Existing AI workers enqueue PDF jobs when reports complete. App routes expose authenticated PDF download + email endpoints and targeted polling signatures for `pdf_key` changes. UI report actions switch to a split Download/Email/Print menu with graceful print fallback.

**Tech Stack:** Cloudflare Workers, Cloudflare Queues, D1, R2, React Router 7, TypeScript, Drizzle ORM, Zod, `@react-pdf/renderer`, Vitest

**Design Doc:** `docs/plans/2026-02-27-professional-report-printing-design.md`

---

## Task 1: Add shared report-PDF contracts and queue schema

**Files:**
- Create: `app/lib/constants/report-pdf.ts`
- Create: `app/lib/validations/report-pdf.ts`
- Modify: `workers/shared/queues.ts`
- Test: `tests/report-pdf-queue.test.ts`
- Test: `tests/queue-language-normalization.test.ts`

**Step 1: Write failing queue-schema tests**

Create `tests/report-pdf-queue.test.ts` to assert:
- valid message parse for each `reportType`
- invalid `reportType` rejects
- missing required fields reject
- helper creates defaults (`version`, `traceId`, `queuedAt`, normalized `language`)

**Step 2: Add shared constants and validation schema**

Add `REPORT_PDF_TYPES` in `app/lib/constants/report-pdf.ts`:

```ts
export const REPORT_PDF_TYPES = [
  "guideline",
  "second-opinion",
  "deep-search",
  "mtb",
  "trial-search",
] as const;

export type ReportPdfType = (typeof REPORT_PDF_TYPES)[number];
```

Add `reportPdfTypeSchema` and `reportPdfQueueMessageSchema` in `app/lib/validations/report-pdf.ts` (non-`.server` for safe shared import).

**Step 3: Extend worker queue helpers**

In `workers/shared/queues.ts`:
- export `reportPdfQueueMessageSchema`
- add `createReportPdfQueueMessage`
- add `assertReportPdfMessage`
- add `enqueueReportPdfMessage`
- normalize `language` via existing `normalizeQueueLanguage`

**Step 4: Run focused tests**

Run:

```bash
pnpm vitest run tests/report-pdf-queue.test.ts tests/queue-language-normalization.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add app/lib/constants/report-pdf.ts app/lib/validations/report-pdf.ts workers/shared/queues.ts tests/report-pdf-queue.test.ts tests/queue-language-normalization.test.ts
git commit -m "feat(pdf): add shared report pdf queue contract"
```

---

## Task 2: Add D1 schema for PDF state and trial aggregate records

**Files:**
- Create: `drizzle/0015_add_report_pdf_columns.sql`
- Modify: `app/lib/database/schema.ts`
- Modify: `app/lib/queries/guidelines.server.ts`
- Modify: `app/lib/queries/second-opinion.server.ts`
- Modify: `app/lib/services/deep-search-worker.server.ts`
- Modify: `app/lib/services/molecular-tumor-board.server.ts`
- Modify: `app/lib/services/trial-matching.worker.server.ts`
- Test: `tests/report-pdf-db-shapes.test.ts`

**Step 1: Write failing data-shape tests**

Create `tests/report-pdf-db-shapes.test.ts` for:
- `GuidelineAnalysisView` (from `guideline_analysis_runs`) exposes `pdfKey`
- `SecondOpinionReportView` exposes `pdfKey`
- `DeepSearchReportView.report` exposes `pdfKey`
- `MolecularTumorBoardTaskSummary` exposes `pdfKey`
- `TrialMatchingJobSummary` can resolve `trialSearchPdfKey`

**Step 2: Add migration SQL**

Create `drizzle/0015_add_report_pdf_columns.sql`:

```sql
ALTER TABLE guideline_analysis_runs ADD COLUMN pdf_key TEXT;
ALTER TABLE second_opinion_reports ADD COLUMN pdf_key TEXT;
ALTER TABLE deep_search_reports ADD COLUMN pdf_key TEXT;
ALTER TABLE molecular_tumor_board_reports ADD COLUMN pdf_key TEXT;

CREATE TABLE trial_search_pdfs (
  job_id TEXT PRIMARY KEY REFERENCES trial_matching_jobs(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  context_hash TEXT NOT NULL,
  assessment_limit INTEGER NOT NULL,
  pdf_key TEXT NOT NULL,
  match_count INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
```

**Step 3: Update Drizzle schema**

In `app/lib/database/schema.ts`:
- add `pdfKey` columns to the 4 report tables
- add `trialSearchPdfs` table definition keyed by `jobId`

**Step 4: Thread `pdfKey` through query/service return types**

Update all report query/services listed above so route loaders can read
`pdfKey` without extra queries. For guideline analysis, surface `pdfKey` from
`guidelineAnalysisRuns` (not `guidelineJobs`) because report reads are run-based.

**Step 5: Apply migration + type checks**

Run:

```bash
pnpm db:apply
pnpm typecheck
pnpm vitest run tests/report-pdf-db-shapes.test.ts
```

Expected: PASS

**Step 6: Commit**

```bash
git add drizzle/0015_add_report_pdf_columns.sql app/lib/database/schema.ts app/lib/queries/guidelines.server.ts app/lib/queries/second-opinion.server.ts app/lib/services/deep-search-worker.server.ts app/lib/services/molecular-tumor-board.server.ts app/lib/services/trial-matching.worker.server.ts tests/report-pdf-db-shapes.test.ts
git commit -m "feat(pdf): persist report pdf keys in d1"
```

---

## Task 3: Register PDF queue bindings and worker deployment config

**Files:**
- Modify: `package.json`
- Create: `wrangler.pdf.jsonc`
- Modify: `wrangler.jsonc`
- Modify: `wrangler.guideline.jsonc`
- Modify: `wrangler.second-opinion.jsonc`
- Modify: `wrangler.deep-search.jsonc`
- Modify: `wrangler.molecular-tumor-board.jsonc`
- Modify: `wrangler.trials.jsonc`
- Modify: `scripts/deploy-all-workers.mjs`
- Modify: `workers/shared/bindings.ts`
- Modify: `tests/utils/test-env.ts`
- Modify: `tests/router.test.ts`

**Step 1: Add dependencies**

Install runtime libs:

```bash
pnpm add @react-pdf/renderer marked
```

(Use `marked` for markdown tokenization in PDF templates.)

**Step 2: Add new worker config**

Create `wrangler.pdf.jsonc`:
- `name`: `polaris-pdf`
- `main`: `./workers/pdf/index.ts`
- `nodejs_compat`
- `DB`, `R2`, `METRICS`
- queue consumer: `polaris-report-pdf`

**Step 3: Add queue bindings**

Add producer binding `PDF_QUEUE` (`polaris-report-pdf`) to:
- `wrangler.guideline.jsonc`
- `wrangler.second-opinion.jsonc`
- `wrangler.deep-search.jsonc`
- `wrangler.molecular-tumor-board.jsonc`
- `wrangler.trials.jsonc`

Add producer binding `NOTIFICATION_QUEUE` to `wrangler.jsonc` (app worker) for manual report email dispatch.

**Step 4: Update deploy order and binding types**

- Insert `wrangler.pdf.jsonc` in `scripts/deploy-all-workers.mjs` deployment phases.
- Extend `workers/shared/bindings.ts` env/registry to include `PDF_QUEUE`.
- Update queue test stubs in `tests/utils/test-env.ts` and `tests/router.test.ts`.

**Step 5: Run typegen/typecheck**

Run:

```bash
pnpm typegen
pnpm typecheck
```

Expected: PASS

**Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml wrangler.pdf.jsonc wrangler.jsonc wrangler.guideline.jsonc wrangler.second-opinion.jsonc wrangler.deep-search.jsonc wrangler.molecular-tumor-board.jsonc wrangler.trials.jsonc scripts/deploy-all-workers.mjs workers/shared/bindings.ts tests/utils/test-env.ts tests/router.test.ts
 git commit -m "feat(pdf): register pdf queue bindings and worker config"
```

---

## Task 4: Build PDF worker core pipeline (consume -> render -> upload -> persist)

**Files:**
- Create: `workers/pdf/index.ts`
- Create: `workers/pdf/generator.ts`
- Create: `workers/pdf/data-loaders.ts`
- Create: `workers/pdf/types.ts`
- Test: `tests/pdf.worker.test.ts`

**Step 1: Write failing worker integration test**

Create `tests/pdf.worker.test.ts` with cases:
- queue message for guideline report writes a PDF object to R2
- corresponding row `pdf_key` is updated
- missing report sets `pdf_key = "failed"` and acks message

**Step 2: Implement queue handler skeleton**

In `workers/pdf/index.ts`:
- parse with `assertReportPdfMessage`
- call `generateAndStorePdf`
- `ack` success, `retry` transient failure
- emit queue metrics like other workers

**Step 3: Implement orchestrator**

In `workers/pdf/generator.ts`:
- load report + patient data via `data-loaders.ts`
- select template by `reportType`
- render PDF bytes
- upload to R2 key: `reports/{patientId}/{reportType}/{reportId}.pdf`
- update `pdf_key` column (or `trial_search_pdfs` keyed by `job_id` for trial-search)

**Step 4: Handle failure sentinel + retry policy**

- on irrecoverable data errors: set `pdf_key = "failed"`
- on transient errors (R2/network): throw for queue retry

**Step 5: Run tests**

Run:

```bash
pnpm vitest run tests/pdf.worker.test.ts
```

Expected: PASS

**Step 6: Commit**

```bash
git add workers/pdf/index.ts workers/pdf/generator.ts workers/pdf/data-loaders.ts workers/pdf/types.ts tests/pdf.worker.test.ts
git commit -m "feat(pdf-worker): add queue consumer and storage pipeline"
```

---

## Task 5: Implement reusable PDF template system and markdown renderer

**Files:**
- Create: `workers/pdf/templates/shared/report-shell.tsx`
- Create: `workers/pdf/templates/shared/page-header.tsx`
- Create: `workers/pdf/templates/shared/page-footer.tsx`
- Create: `workers/pdf/templates/shared/medical-disclaimer.tsx`
- Create: `workers/pdf/templates/shared/section-heading.tsx`
- Create: `workers/pdf/templates/shared/metadata-block.tsx`
- Create: `workers/pdf/templates/shared/data-table.tsx`
- Create: `workers/pdf/templates/shared/rich-text.tsx`
- Create: `workers/pdf/utils/markdown-parser.ts`
- Create: `workers/pdf/utils/fonts.ts`
- Create: `workers/pdf/templates/guideline-report.tsx`
- Create: `workers/pdf/templates/second-opinion-report.tsx`
- Create: `workers/pdf/templates/deep-search-report.tsx`
- Create: `workers/pdf/templates/mtb-report.tsx`
- Create: `workers/pdf/templates/trial-search-report.tsx`
- Test: `tests/pdf.markdown-parser.test.ts`
- Test: `tests/pdf.templates.test.tsx`

**Step 1: Write failing parser/template tests**

- `tests/pdf.markdown-parser.test.ts`: headings/lists/links/tables/code blocks map correctly
- `tests/pdf.templates.test.tsx`: each template renders without throw for mock payloads

**Step 2: Implement shared layout primitives**

Implement A4 shell with fixed header/footer and style tokens from design doc:
- typography sizes/weights
- colors (`#2563eb`, slate/gray palette)
- disclaimer block styling

**Step 3: Implement markdown -> react-pdf renderer**

Use `marked` tokens in `workers/pdf/utils/markdown-parser.ts` and render through `rich-text.tsx`.

**Step 4: Implement all 5 report templates**

Ensure section mapping matches design:
- guideline: overview/diagnosis/treatment/toxicity/holistic/questions
- second opinion: executive/diagnostic/treatment/issues/action plan
- deep search: query/body/citations
- mtb: executive/case facts/takeaways/variants/next steps/references
- trial search: per-trial title/status/location/decision/rationale/matched criteria

**Step 5: Run tests**

Run:

```bash
pnpm vitest run tests/pdf.markdown-parser.test.ts tests/pdf.templates.test.tsx
```

Expected: PASS

**Step 6: Commit**

```bash
git add workers/pdf/templates workers/pdf/utils tests/pdf.markdown-parser.test.ts tests/pdf.templates.test.tsx
git commit -m "feat(pdf-worker): add professional report templates"
```

---

## Task 6: Enqueue PDF generation from report-producing workers

**Files:**
- Modify: `workers/guideline/index.ts`
- Modify: `workers/second-opinion/index.ts`
- Modify: `workers/deep-search/index.ts`
- Modify: `workers/molecular-tumor-board/index.ts`
- Modify: `workers/trial-matcher/index.ts`
- Test: `tests/report-pdf-dispatch.test.ts`
- Modify: `tests/trial-matcher.worker.test.ts`
- Modify: `tests/molecular-tumor-board.worker.test.ts`

**Step 1: Write failing dispatch tests**

Create `tests/report-pdf-dispatch.test.ts` with mocked queue bindings asserting:
- enqueue occurs only on successful completion
- payload carries normalized `language`
- report types map correctly to IDs/patient IDs

**Step 2: Add enqueue calls at completion points**

After each successful completion update:
- guideline -> reportType `guideline`, reportId `analysisRun.id`
- second opinion -> reportType `second-opinion`, reportId `secondOpinionReport.id`
- deep search -> reportType `deep-search`, reportId `message.reportId`
- mtb -> reportType `mtb`, reportId `message.taskId`
- trial matcher finalize/legacy -> reportType `trial-search`, reportId `message.jobId` (job-specific, not context-hash-derived)

**Step 3: Guard missing queue binding**

If `PDF_QUEUE` is missing, log warning but do not fail original report job.

**Step 4: Run worker tests**

Run:

```bash
pnpm vitest run tests/report-pdf-dispatch.test.ts tests/trial-matcher.worker.test.ts tests/molecular-tumor-board.worker.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add workers/guideline/index.ts workers/second-opinion/index.ts workers/deep-search/index.ts workers/molecular-tumor-board/index.ts workers/trial-matcher/index.ts tests/report-pdf-dispatch.test.ts tests/trial-matcher.worker.test.ts tests/molecular-tumor-board.worker.test.ts
git commit -m "feat(pdf): enqueue report pdf jobs on report completion"
```

---

## Task 7: Add authenticated PDF download API and PDF status polling endpoint

**Files:**
- Create: `app/lib/services/report-pdf.server.ts`
- Create: `app/routes/api/reports.$reportType.$reportId.pdf.ts`
- Create: `app/routes/api/poll.report-pdfs.ts`
- Test: `tests/api.report-pdf-routes.test.ts`
- Modify: `tests/api.poll-jobs.test.ts`

**Step 1: Write failing API tests**

`tests/api.report-pdf-routes.test.ts` should cover:
- 401/403 for unauthorized access
- 404 for missing report or missing R2 object
- 409 for `pdf_key` null (still generating)
- 410 for `pdf_key = "failed"`
- 200 with attachment headers when ready

Also extend `tests/api.poll-jobs.test.ts` for new `poll.report-pdfs` signature route.

**Step 2: Implement report PDF lookup service**

`app/lib/services/report-pdf.server.ts`:
- normalize/validate `reportType`
- lookup report record by `reportId` + `patientId`
- return `pdfKey`, status, display filename
- for trial-search, resolve through `trial_search_pdfs.job_id = reportId` (with patient guard), not latest context hash

**Step 3: Implement download route**

`app/routes/api/reports.$reportType.$reportId.pdf.ts`:
- `requireUser`
- `assertPatientAccess`
- fetch R2 by `pdfKey`
- return stream with:
  - `Content-Type: application/pdf`
  - `Content-Disposition: attachment; filename="..."`

**Step 4: Implement polling signature route**

`app/routes/api/poll.report-pdfs.ts` returns:
- `signature` from `pdfKey + updatedAt + status`
- `state` (`ready`, `generating`, `failed`, `missing`)

**Step 5: Run tests**

Run:

```bash
pnpm vitest run tests/api.report-pdf-routes.test.ts tests/api.poll-jobs.test.ts
```

Expected: PASS

**Step 6: Commit**

```bash
git add app/lib/services/report-pdf.server.ts app/routes/api/reports.$reportType.$reportId.pdf.ts app/routes/api/poll.report-pdfs.ts tests/api.report-pdf-routes.test.ts tests/api.poll-jobs.test.ts
git commit -m "feat(api): add report pdf download and polling endpoints"
```

---

## Task 8: Add report-email API and notification worker PDF attachment delivery

**Files:**
- Create: `app/routes/api/reports.$reportType.$reportId.email.ts`
- Create: `app/lib/services/report-email.server.ts`
- Modify: `workers/shared/queues.ts`
- Modify: `workers/notifications/index.ts`
- Test: `tests/api.report-email-route.test.ts`
- Test: `tests/notifications.report-email.worker.test.ts`

**Step 1: Write failing email-route and worker tests**

`tests/api.report-email-route.test.ts`:
- validates email format
- enforces ownership/auth
- enforces 5-per-report-per-hour rate limit
- enqueues `report_email` notification payload

`tests/notifications.report-email.worker.test.ts`:
- parses `report_email` message
- fetches R2 PDF
- calls Resend with attachment

**Step 2: Add report-email queue schema**

In `workers/shared/queues.ts`, add:
- `reportEmailQueueMessageSchema`
- `createReportEmailQueueMessage`
- `assertReportEmailQueueMessage`

Keep backward compatibility with existing reminder messages.

**Step 3: Implement email API route**

In `app/routes/api/reports.$reportType.$reportId.email.ts`:
- POST only
- validate `{ to }` with Zod
- `requireRateLimit(createRateLimitKey(user.id, "report_email", `${reportType}:${reportId}`), { windowMs: 3_600_000, maxRequests: 5 }, ... )`
- verify `pdfKey` exists and not failed
- enqueue NOTIFICATION_QUEUE message

**Step 4: Extend notification worker queue handler**

In `workers/notifications/index.ts`:
- detect message type (`reminder` vs `report_email`)
- for `report_email`:
  - fetch `pdfR2Key` from R2
  - send via Resend attachment
  - ack/retry with existing retry policy

**Step 5: Run tests**

Run:

```bash
pnpm vitest run tests/api.report-email-route.test.ts tests/notifications.report-email.worker.test.ts
```

Expected: PASS

**Step 6: Commit**

```bash
git add app/routes/api/reports.$reportType.$reportId.email.ts app/lib/services/report-email.server.ts workers/shared/queues.ts workers/notifications/index.ts tests/api.report-email-route.test.ts tests/notifications.report-email.worker.test.ts
git commit -m "feat(email): send report pdf via notification worker"
```

---

## Task 9: Replace report print buttons with shared split action menu

**Files:**
- Create: `app/components/reports/report-action-menu.tsx`
- Create: `app/components/reports/report-email-dialog.tsx`
- Modify: `app/routes/dashboard/guidelines.tsx`
- Modify: `app/routes/dashboard/second-opinion.tsx`
- Modify: `app/routes/dashboard/deep-search.tsx`
- Modify: `app/components/patient/deep-search/ReportModal.tsx`
- Modify: `app/routes/dashboard/molecular-tumor-board.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/guidelines.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/second-opinion.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/deep-search.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/molecular-tumor-board.tsx`
- Modify: `app/routes/dashboard/trials.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/trials.tsx`
- Test: `tests/report-action-menu.test.tsx`

**Step 1: Write failing UI tests**

`tests/report-action-menu.test.tsx` should verify:
- primary action label switches (`Download PDF` vs `Generating PDF...`)
- dropdown items include Download / Email / Print
- disabled states while generating/failed

**Step 2: Implement shared action menu component**

`report-action-menu.tsx` props:
- `downloadHref`
- `onEmail`
- `onPrint`
- `isPdfReady`
- `isPdfGenerating`
- `isPdfFailed`
- localized labels

Use 44px touch targets for mobile.

**Step 3: Integrate into all report pages**

Replace existing print-only buttons in listed files (patient + caregiver routes)
while preserving copy action and analytics tracking.

**Step 4: Keep print fallback path**

Retain existing `window.print()` behavior for legacy fallback and failure state.

**Step 5: Run UI tests**

Run:

```bash
pnpm vitest run tests/report-action-menu.test.tsx
```

Expected: PASS

**Step 6: Commit**

```bash
git add app/components/reports/report-action-menu.tsx app/components/reports/report-email-dialog.tsx app/routes/dashboard/guidelines.tsx app/routes/dashboard/second-opinion.tsx app/routes/dashboard/deep-search.tsx app/components/patient/deep-search/ReportModal.tsx app/routes/dashboard/molecular-tumor-board.tsx app/routes/dashboard/caregiver.$patientId/guidelines.tsx app/routes/dashboard/caregiver.$patientId/second-opinion.tsx app/routes/dashboard/caregiver.$patientId/deep-search.tsx app/routes/dashboard/caregiver.$patientId/molecular-tumor-board.tsx app/routes/dashboard/trials.tsx app/routes/dashboard/caregiver.$patientId/trials.tsx tests/report-action-menu.test.tsx
git commit -m "feat(ui): add download/email/print report action menu"
```

---

## Task 10: Add targeted PDF polling hooks for report pages

**Files:**
- Create: `app/lib/hooks/use-report-pdf-polling.ts`
- Modify: `app/routes/dashboard/guidelines.tsx`
- Modify: `app/routes/dashboard/second-opinion.tsx`
- Modify: `app/routes/dashboard/deep-search.tsx`
- Modify: `app/components/patient/deep-search/ReportModal.tsx`
- Modify: `app/routes/dashboard/molecular-tumor-board.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/guidelines.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/second-opinion.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/deep-search.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/molecular-tumor-board.tsx`
- Modify: `app/routes/dashboard/trials.tsx`
- Modify: `app/routes/dashboard/caregiver.$patientId/trials.tsx`
- Test: `tests/use-report-pdf-polling.test.tsx`

**Step 1: Write failing hook test**

`tests/use-report-pdf-polling.test.tsx` should verify revalidation triggers only when signature changes.

**Step 2: Implement hook wrapper over `useTargetedPolling`**

- Poll `/api/poll/report-pdfs?...`
- enable only when `pdfKey` is null for completed report
- call `revalidator.revalidate()` when signature changes

**Step 3: Wire hook into report screens**

Use normalized inputs (`reportType`, `reportId`, optional `patientId` for caregiver/proxy contexts).
Apply this consistently to both patient and caregiver report pages.

**Step 4: Run tests**

Run:

```bash
pnpm vitest run tests/use-report-pdf-polling.test.tsx
```

Expected: PASS

**Step 5: Commit**

```bash
git add app/lib/hooks/use-report-pdf-polling.ts app/routes/dashboard/guidelines.tsx app/routes/dashboard/second-opinion.tsx app/routes/dashboard/deep-search.tsx app/components/patient/deep-search/ReportModal.tsx app/routes/dashboard/molecular-tumor-board.tsx app/routes/dashboard/caregiver.$patientId/guidelines.tsx app/routes/dashboard/caregiver.$patientId/second-opinion.tsx app/routes/dashboard/caregiver.$patientId/deep-search.tsx app/routes/dashboard/caregiver.$patientId/molecular-tumor-board.tsx app/routes/dashboard/trials.tsx app/routes/dashboard/caregiver.$patientId/trials.tsx tests/use-report-pdf-polling.test.tsx
git commit -m "feat(polling): refresh report actions when pdf generation state changes"
```

---

## Task 11: Add i18n copy and run localization scan

**Files:**
- Modify: `app/lib/i18n/locales/en.ts`
- Modify: `app/lib/i18n/locales/zh.ts`
- Modify: `app/lib/i18n/locales/es.ts`
- Modify: `app/lib/i18n/locales/ar.ts`
- Modify: `app/lib/i18n/locales/fr.ts`
- Modify: `app/lib/i18n/locales/de.ts`
- Modify: `app/lib/i18n/locales/id.ts`
- Modify: `app/lib/i18n/locales/ja.ts`
- Modify: `app/lib/i18n/locales/ko.ts`
- Modify: `app/lib/i18n/locales/ms.ts`
- Modify: `app/lib/i18n/locales/sw.ts`
- Modify: `app/lib/i18n/locales/th.ts`
- Modify: `app/lib/i18n/locales/vi.ts`
- Modify: `app/lib/i18n/locales/zh-Hant.ts`

**Step 1: Add report action strings**

Add keys for:
- `downloadPdf`
- `emailReport`
- `printFallback`
- `generatingPdf`
- `pdfUnavailable`
- email dialog title/description/submit/toasts/errors

**Step 2: Run i18n scan**

Run:

```bash
pnpm i18n:scan
```

Expected: PASS

**Step 3: Run typecheck**

Run:

```bash
pnpm typecheck
```

Expected: PASS

**Step 4: Commit**

```bash
git add app/lib/i18n/locales/*.ts
git commit -m "feat(i18n): localize report pdf and email actions"
```

---

## Task 12: Final verification and rollout checks

**Files:**
- Modify: `docs/plans/2026-02-27-professional-report-printing-implementation.md` (if implementation notes are added)

**Step 1: Run full quality gates**

```bash
pnpm check
pnpm typecheck
pnpm test
pnpm i18n:scan
```

Expected: all PASS.

**Step 2: Run queue-path smoke tests locally**

```bash
pnpm queue:process
pnpm queue:process-stuck
```

Expected: no regressions in queue processing scripts.

**Step 3: Manual verification checklist**

- Generate each report type and confirm `pdf_key` transitions: `null -> reports/...pdf`
- Download endpoint streams a valid PDF
- Email endpoint sends attachment and enforces 5/hour limit
- UI shows `Generating PDF...` until ready, then enables Download
- Print fallback still works when `pdf_key = "failed"`

**Step 4: Deployment dry run**

```bash
pnpm deploy:all:dry-run
```

Expected: includes `wrangler.pdf.jsonc` in deploy order.

**Step 5: Commit final integration fixes**

```bash
git status --short
# Stage only report-PDF feature files from Tasks 1-11 (no blanket add).
git add <explicit report-pdf file list>
git commit -m "feat(pdf): ship professional report pdf download and email pipeline"
```

---

## Rollout Notes

- Roll out backend first (migrations + worker bindings + pdf worker), then UI.
- Keep legacy print option permanently as fallback.
- Monitor worker logs/metrics for:
  - PDF render failures by report type
  - R2 upload failures/retries
  - notification delivery failures
- If `@react-pdf/renderer` shows runtime incompatibility in Cloudflare Worker production, switch renderer behind `workers/pdf/generator.ts` to a `pdf-lib` adapter without changing queue/API/UI contracts.
