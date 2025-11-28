# Deep Search Review Findings

## 1. Worker is not idempotent
- **Details:** `processDeepSearchTask` always marks the report as `processing` and re-runs the full workflow regardless of the current status (`workers/deep-search/index.ts:98-135`). Cloudflare Queues guarantee at-least-once delivery, so duplicate deliveries (or manual retries) will overwrite completed reports, create duplicate billing, and confuse patients whose “finished” report suddenly restarts.
- **Fix:** Short-circuit when `existing.status` is already `completed` (or `failed` with no retry intent) and simply `ack` the message. Consider storing a run token/idempotency key in `metadata` to detect stale retries.

## 2. No incremental persistence of rounds
- **Details:** Round outputs are accumulated in memory and only persisted after *all* rounds succeed (`workers/deep-search/index.ts:210-244`). If the run fails mid-way (network error, quota, crash), all prior work for that report is discarded and must be recomputed, while the UI still shows progress advancing via `currentRound`.
- **Impact:** Patients pay the cost (time and tokens) for already-finished rounds yet lose the insights; retries redo everything.
- **Fix:** Persist each round (and its citations) as soon as it completes successfully, or at least checkpoint after every round to allow resume/inspection.

## 3. Citation counts become inaccurate after failure
- **Details:** When the job succeeds, `citationCount` is synchronized with the inserted citations (`workers/deep-search/index.ts:293-308`). In the failure path (`lines 320-333`) only `status`/`metadata` are updated; the `citationCount` field is left untouched even though citations may already have been inserted just beforehand. Patients and analytics therefore see `0` citations for a failed run that actually produced sources.
- **Fix:** Update `citationCount` (and possibly `currentRound`) in the failure branch based on what was persisted, so records stay consistent.

## 4. Localized output is dead code
- **Details:** The service layer accepts a `language` parameter and passes it to the worker (`app/lib/services/deep-search-worker.server.ts:189-240`), and the worker’s prompts honor it, yet the only caller (`app/routes/dashboard/deep-search.tsx:211-263`) never supplies a language. Every request therefore defaults to English regardless of the user’s locale, making the multilingual prompt scaffolding ineffective.
- **Fix:** Capture the current UI locale/user preference and pass it through `triggerDeepSearch`. Without this wiring the feature cannot be exercised.

## 5. History cards show bogus round progress
- **Details:** `DeepSearchReportCard` always renders `Round progress {done} / {total}` with `{done}` hard-coded to `Math.min(report.totalRounds, 3)` and `{total}` forced to `"3"` (`app/components/patient/deep-search/ReportCard.tsx:71-79`). Pending or failed searches therefore claim “Round progress 3 / 3” even when zero rounds have executed.
- **Fix:** Use `report.currentRound` (or `Math.min(currentRound, totalRounds)`) for the numerator and `report.totalRounds` for the denominator, and treat queued jobs as `0`.

## 6. Round-level insights are never surfaced
- **Details:** The UI fetches `activeReport.rounds` but only feeds them into `DeepSearchProgressCard` for a count (`app/routes/dashboard/deep-search.tsx:498-507`). The dedicated `RoundBreakdown` component (`app/components/patient/deep-search/RoundBreakdown.tsx`) is never referenced anywhere in the app, so users cannot inspect per-round findings even though `deep_search_rounds` stores rich summaries.
- **Impact:** Large portions of the worker output are unreachable, so failures of the final markdown step leave patients with no usable data.
- **Fix:** Render the stored rounds (e.g., reuse `RoundBreakdown` inside the modal or progress card) so clinicians can see iterative findings and so failed jobs still provide value.

## 7. Failed jobs hide completed data
- **Details:** `DeepSearchReportViewer` only shows the final markdown when `report.status === "completed"` and `fullReport` exists; otherwise it displays a skeleton (`app/components/patient/deep-search/ReportViewer.tsx:44-82`). Because the “View” button is also gated on `status === "completed"` (`ReportCard.tsx:71-89`), patients cannot open a run that failed after citations or rounds were persisted—despite that data existing in the database.
- **Fix:** Allow modal access for failed runs and present the stored rounds/citations (with an error banner) instead of blocking the entire view.

## 8. Round intent map does not cover the configured max rounds
- **Details:** `MAX_DEEP_SEARCH_ROUNDS` is fixed at 3 (`app/lib/constants/deep-search.ts:1-4`), but the worker clamps queue requests up to 5 rounds (`workers/deep-search/index.ts:338-347`). Only three distinct round objectives are defined (`workers/deep-search/gemini-grounding.ts:13-44`), so rounds 4–5 would repeat the “validation” instructions and temperature, resulting in redundant work if higher values are ever passed through (e.g., by admin tooling).
- **Fix:** Align the worker clamp with the app-level maximum or author distinct objectives/prompts for rounds beyond 3 before raising the limit.
