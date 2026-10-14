# Spec review: frontend / backend contracts

Reviewed the current codebase at `9e6dcef`, using current product, architecture, capability and trial feature docs as the specification. This is a whole-codebase review, not a diff review. No application code was changed. Eight high-confidence findings follow; three have executable UI reproductions. This report does not claim that every possible defect has been identified.

## Findings

### FE-01 — P1: queued uploads can switch patients after navigation

- **Primary location:** `app/components/documents/document-upload-panel.tsx:383-389`.
- **Corroboration:** queued uploads hold only `id` and `file` at lines 74–77; `processQueuedUploadsRef.current` is rebound to the latest callback at line 436; delayed work calls that ref after completion (lines 214–225) and HEIC normalization (around lines 490–503). The managed documents route passes a changing patient prop without a key at `app/routes/dashboard/managed-patients.$proxyPatientId/documents.tsx:90-98`. Its parent renders an unkeyed Outlet. React Query's provider persists its cache, so navigating between previously loaded patient document routes can preserve the uploader instance.
- **Trigger:** select four or more files for proxy patient A (three requests start), then navigate directly to an already cached proxy patient B document route before an upload completes. The remaining queue is drained using B's current `targetPatientId`. Retry payloads and multipage selections likewise retain no target identity.
- **Consequence:** A's medical record is uploaded to B. Because the caregiver can own both patients, the backend authorization succeeds and extraction can contaminate B's clinical evidence and analyses. This is a wrong-patient write, not merely stale UI.
- **Evidence:** the isolated test selected four `patient-A-*.pdf` files, observed the first three requests carrying `patient-A`, changed the component target to `patient-B`, completed the first request and observed the fourth send `patient-A-3.pdf` with `patientId=patient-B`. Test passed in 28 ms.
- **Spec:** `docs/architecture/patient-workspace-access.md` requires patient-scoped capability enforcement and billing; `docs/product/user-journeys.md` requires preserving patient context in clinical workflows.
- **Solution:** bind patient ID, upload endpoint and additional submission fields immutably into each queued/retry/recovered submission when selected. Key/reset patient-scoped UI by patient identity and clean up unmounted queues. Do not simply abort active accepted uploads without retaining their receipt/idempotency semantics.
- **Regression:** queue A files, switch target to B before queued/HEIC normalization completes, and assert every A submission still targets A (or is explicitly canceled), with no A selections offered for B. Cover cached route navigation and retry.

### FE-02 — P1: successful support document actions cause an unbounded read/write loop

- **Primary location:** `app/routes/dashboard/support.patients.$patientId/documents.tsx:210-218`.
- **Corroboration:** parent passes a new inline `onRefresh` function at lines 162–166. It calls `detailFetcher.load`; the preview loader writes an audit entry for every GET at `app/routes/dashboard/support.patients.$patientId/documents.$documentId.preview.tsx:64-70`.
- **Trigger:** successfully add a note, mark status, or approve extraction in a granted-patient document preview.
- **Consequence:** the success remains in `actionFetcher.data`. Loading the preview rerenders the parent, producing a new `onRefresh` identity; the effect runs again and loads again indefinitely. The page repeatedly fetches the document and writes document-view audit rows. It also repeatedly clears a newly typed note.
- **Evidence:** real React Router memory-router reproduction completed one note action and observed more than six subsequent preview loader calls in about 150 ms; the test then unmounted to stop the loop.
- **Spec:** the supported Manage journey includes document write/review. `docs/architecture/patient-actions.md` specifically requires unchanged polling state not to trigger additional loader requests.
- **Solution:** memoize the parent refresh callback and consume each successful action result once, keyed by submission or a stable result identifier. Avoid tying mutation completion handling to a changing callback identity.
- **Regression:** after one successful mutation, allow the intended revalidation/refresh, then assert the request count stays constant across unrelated renders and note typing.

### FE-03 — P2: confirmed Manage caregivers cannot upload evidence for granted patients

- **Primary location:** `app/routes/api/documents.ts:64-68`.
- **Corroboration:** same branch in `app/routes/api/documents.recovered-reports.ts:62-66`; `resolveProxyContext` rejects every non-proxy target at `app/lib/services/proxy-patient.server.ts:59-60`. The support Documents UI provides no upload panel. `patient-workspace-access.server.ts:299` explicitly grants `document.write` to effective or confirmed Manage.
- **Trigger:** an accepted, patient-confirmed managing caregiver attempts to upload a record for an independently signed-in patient.
- **Consequence:** the API always returns `proxy_patient_invalid_target` (400), even though the actor has `document.write`. The visible support workspace also lacks a way to perform the promised workflow, including obtaining new evidence to resolve Needs attention.
- **Spec:** `docs/architecture/patient-workspace-access.md`: “Document evidence upload, replacement and exclusion (`document.write`) also follow that confirmed authority so the guided workflow can collect evidence.” The capability table explicitly includes upload, and the user journey says confirmed Manage adds document write/review. This is an explicit current contract, not a proposed new capability.
- **Solution:** resolve `document.write` for the requested patient through the common access module and obtain billing ownership from that result; use the same boundary for regular and recovered uploads. Expose the shared uploader for authorized granted patients with a patient-scoped target. Retain View, pending Manage and unrelated-patient denial tests.
- **Regression:** standard and recovered uploads for patient self, proxy owner, confirmed Manage (including its documented rollout behavior), View and pending Manage; assert the initiating caregiver's wallet for successful delegated work.

### FE-04 — P2: support Documents silently hides every record after the newest 20

- **Primary location:** `app/routes/dashboard/support.patients.$patientId/documents.tsx:56-57`.
- **Corroboration:** the route renders only `documents.map` at lines 117–147, with no cursor, load-more control, filter, or alternate full document list. `getSupportPatientDocuments` delegates that limit directly to `getPatientDocuments`.
- **Trigger:** a granted patient has more than 20 records.
- **Consequence:** authorized View and Manage caregivers cannot discover/open the older records from their Documents workspace. A clinician reviewing a history can miss older pathology or treatment records without any indication that results were capped.
- **Spec:** the View-caregiver user journey says “Read authorized records”; the shared workspace policy grants document lists, detail and preview through `document.read`.
- **Solution:** use the existing paginated/incremental document read API or add explicit cursor pagination and a total count. Preserve the capability-aware support preview/review behavior.
- **Regression:** seed at least 21 documents and navigate to the oldest one through the support UI; verify stable ordering and no duplicates across pages.

### FE-05 — P2: granted-patient Professional Tools never observes asynchronous job completion

- **Primary location:** `app/routes/dashboard/support.patients.$patientId/professional-tools.tsx:122-140`.
- **Corroboration:** the route reads initial job status and schedules queued jobs but mounts only the static `ProfessionalToolsPanel`; it has no job polling/revalidation. `HisExportCard` disables its button while the loader job is active (`his-export-card.tsx:101-103`). `PatientEducationCard` does the same and calls only PDF polling, which does not start for queued/processing reports: `use-report-pdf-polling.ts:50-53`, `report-pdf/state.ts:33-37`. Neither parent layout polls professional execution. The proxy Explore route does include pro jobs in its polling, so the two promised shared experiences diverge.
- **Trigger:** launch HIS/EMR draft or patient education in the granted-patient Professional Tools page, with no unrelated attention issue driving a revalidation.
- **Consequence:** after the post-action loader sees `queued` or `processing`, the page remains disabled in Processing even when the Worker completes or fails. Only a manual reload/navigation exposes the result or failure.
- **Spec:** `docs/product/user-journeys.md`: verified professionals can produce these reports, and “The same Professional Tools module is used in granted-patient and proxy-managed workspaces.”
- **Solution:** put patient-scoped job polling and terminal-signature revalidation inside the shared professional panel, or wire the support page to the existing Explore polling endpoint with the correct audience. Stop at terminal status and retain PDF polling as a separate stage.
- **Regression:** start from no job, submit and return queued, advance the mocked Worker job to completed/failed, and assert the result/failure becomes visible without navigation. Do not rely on unrelated workspace attention polling.

### FE-06 — P2: completed professional reports have no replacement action and can show the wrong source date

- **Primary location:** `app/components/explore/his-export-card.tsx:147-148` and `:205-211`; same branch at `app/components/explore/patient-education-card.tsx:109` and `:143-148`.
- **Trigger:** a professional report already completed, then records/snapshot change (or a newer guideline analysis completes).
- **Consequence:** any existing result removes the generation form entirely. Neither card shows stale provenance or an explicit replacement action, so the authorized user cannot refresh the old professional artifact through the UI. HIS also labels the existing old result using `latestGuideline.completedAt` (`his-export-card.tsx:135-143`), which can now be a different, newer guideline than the one used to produce that result.
- **Spec:** `docs/product/user-journeys.md`: changed snapshots retain readable artifacts with a stale warning, generated date and provenance; “Deep Search and professional reports expose an explicit replacement action instead of rerunning automatically.” `docs/architecture/case-refresh.md` repeats that professional reports remain stale until their explicit replacement action is used.
- **Solution:** return the report's captured snapshot/source-guideline provenance and compare it with the current source. Render its own source date, stale state and a deliberate replacement control alongside the historical result. Keep the prior report readable while the replacement executes.
- **Regression:** show an old HIS result, then supply a newer latest guideline/snapshot; assert the old source date remains accurate, stale state is visible, replacement is available, and no work runs until clicked.

### FE-07 — P2: v5 trial evidence review controls always fail their backend contract

- **Primary location:** `app/routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.evidence-reviews.ts:125-129`.
- **Corroboration:** `buildPresentation` includes governed patient evidence/actions for eligible reviewers regardless of v5; `clinical-trial-results-experience.tsx:2203-2211` offers Confirm/Reject/Correct when a source digest and review action exist. The endpoint accepts only assessment versions 3 and 4 and returns 409 before inspecting any v5 evidence.
- **Trigger:** on staging's configured v5 assessment, an authorized reviewer opens source evidence and confirms, rejects or corrects a fact.
- **Consequence:** every valid submission fails with `governed_assessment_required`; users cannot complete the review the UI offers. This affects the explicitly enabled v5 staging workflow, not disabled production v5.
- **Spec:** `docs/trial-candidate-assessment.md` identifies v5 as the checked-in staging contract; `docs/architecture/patient-workspace-access.md` states trial evidence/criterion APIs use the workspace review capability and preserve reviewer authority. The frontend's visible review controls form an additional concrete contract.
- **Solution:** extend the governed-evidence review boundary to v5 with the appropriate manifest/source checks and reassessment generation. If v5 review is deliberately unavailable, remove its controls and clearly communicate that boundary instead of inviting requests the API universally rejects.
- **Regression:** load a genuine published v5 package and submit verify/reject/correct using its source digest under each relevant authority. Assert governed accepted events or an intentionally disabled UI, rather than the unconditional 409.

### FE-08 — P2: terminal trial pages reuse an old cursor indefinitely

- **Primary location:** `app/components/dashboard/trials/clinical-trial-results-experience.tsx:1475-1477`; button uses the same expression at lines 2025–2026.
- **Trigger:** finish paging a v5 assessment whose first page had a non-null next cursor, or apply a filter that returns a single terminal page.
- **Consequence:** `serverPage?.nextCursor ?? presentation.candidatePage.nextCursor` treats the API's authoritative terminal `null` as if no server page had been loaded. Load more remains visible and resends the initial cursor indefinitely. With a new filtered result, it can reuse an unfiltered cursor and get 400 `invalid_candidate_cursor` instead of ending the list.
- **Evidence:** UI reproduction loaded the final second candidate with `nextCursor:null`; Load more still existed and a second click requested the original cursor again. The test passed in 125 ms.
- **Spec:** `docs/clinical-trial-results-experience.md` promises one complete ranked list and filtering over the complete retained recruiting set. The candidate API expressly models terminal pages with a nullable cursor.
- **Solution:** distinguish `serverPage === null` (not fetched) from `serverPage.nextCursor === null` (finished), e.g. `serverPage ? serverPage.nextCursor : presentation.candidatePage.nextCursor`. Use that selected cursor consistently for button visibility and fetching; invalidate in-flight page requests when assessment/filter context changes.
- **Regression:** final page hides Load more; a filtered result with no next page does not resurrect the initial cursor; changing filters while a page is in flight does not append stale-context results.

## Verification and preserved reproductions

The review created disposable `.test.tsx` probes, ran them with `pnpm --config.verifyDepsBeforeRun=false exec vitest run <probe>`, then renamed them to `.repro.tsx` so deliberately bug-asserting probes do not enter the normal suite. Source is preserved here:

- `cross-patient-upload-probe.repro.tsx` — 1 passed; verifies wrong-patient request body after target change.
- `support-documents-loop-probe.repro.tsx` — 1 passed; verifies repeated resource loaders following a single mutation. An initial test-harness import hit required environment validation; mocking the unused server access service removed that harness issue, and the real client/React Router reproduction passed.
- `frontend-pagination-probe.repro.tsx` — 1 passed; verifies repeated initial cursor after a terminal page.

To rerun the archived probes, use `pnpm --config.verifyDepsBeforeRun=false exec vitest run --config .scratch/codebase-review-2026-10-14/vitest.audit.config.ts`. Add a probe filename to select just that file. These tests intentionally assert the observed defects; production regression tests should invert those assertions after remediation. The dedicated configuration keeps them outside the normal suite.

The root reviewer independently reports baseline lint, build and the existing suite (456 files / 3040 tests) passing. Those checks do not cover the three UI races above.

## Coverage and boundaries

Read current product user journeys; patient-workspace capability policy; Case Refresh; Needs attention; Reports/Queue read-model docs; Clinical Trial Results Experience; relevant Trial Candidate Assessment sections; the repository review skill and AGENTS guidance. Traced:

- regular/recovered uploads, queued/concurrent/HEIC client behavior, patient target resolution, managed and support document routes, preview actions, document list/status polling and existing document tests;
- patient-action JSON route, resolution panel state/idempotency/source fingerprints and workspace polling; no additional confirmed finding promoted there;
- Explore/run-all and guideline/trial/document/PDF polling boundaries; Case Refresh scheduling/reconciliation findings are owned by the root reviewer;
- trial API generation, patient evidence/criterion review, candidate read/pagination, assessment permissions/presentation, job polling and v5 staging boundary;
- professional report schedule/status/result services and both shared cards/routes;
- caregiver queue SSE state/cursor boundary by inspection (no additional confirmed finding promoted).

This was targeted review of the assigned frontend/backend seams, not an exhaustive audit of every localization string, clinical inference rule or worker implementation. Root and the other review agents cover the remaining runtime/security/standards areas. No live production/staging data, remote mutations or deployments were used.
