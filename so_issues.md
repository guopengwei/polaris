# Second Opinion Feature – Code Review Issues

## 1. Custom focus question disables default coverage
- **Location:** workers/second-opinion/index.ts:241-250, workers/second-opinion/index.ts:678-683, app/routes/dashboard/second-opinion.tsx:398-416
- **Impact:** High – When a patient adds a custom question, the backend only submits that custom list to Gemini and drops the standard 10-question framework. The UI explicitly promises the custom focus is addressed *in addition* to the default clinical questions, so reports become incomplete and misaligned with UX expectations.
- **Details:** `buildQuestionSet` returns the provided array unchanged whenever `source.length > 0`, so the default prompts are never appended. Both the synchronous endpoint and the job scheduler pass `questionSet` directly downstream, meaning patients lose the baseline diagnostic/treatment prompts whenever they enter a free-text focus.
- **Fix:** Always include the default question set (e.g., append the defaults and dedupe) so the prompt the model receives matches the UX contract.
- **Status:** Fixed in worker UI flow – custom focus questions are deduped onto the default set, hashed per language, and the dashboard forwards the locale so every run keeps the baseline prompts.

## 2. Language parameter ignored in caching/uniqueness
- **Location:** workers/second-opinion/index.ts:71-123, workers/second-opinion/shared.ts:204-220
- **Impact:** High – Requests for the same context/questions but a different language always reuse the last stored record. Multi-language output is impossible: the synchronous API serves the cached English report, and background jobs overwrite the single record regardless of language, so a Spanish rerun replaces everyone’s English copy.
- **Details:** Cache lookups and the unique constraint only key on patient/guideline/context/questionHash. `language` never participates, yet the prompt and queue accept it. As soon as localization rolls out, users either get the wrong language or clobber existing results.
- **Fix:** Add `language` to the storage key (DB unique index, cache lookup, question hash derivation) so each locale has its own report.
- **Status:** Fixed – question hashes now include the locale, reports/jobs store a `language` column, and lookups require a matching language so cached opinions stay scoped per locale.

## 3. UI never forwards the user’s locale to the worker
- **Location:** app/routes/dashboard/second-opinion.tsx:133-173
- **Impact:** Medium – Even if the worker supported localization, the dashboard action always calls `scheduleSecondOpinionJob` without a `language`. All patient requests execute with the default English prompt, ignoring the active translation context.
- **Fix:** Pull the user’s preferred language from the session/translation context and forward it through the action and queue payload so localization settings have any effect.
- **Status:** Fixed – the dashboard action resolves the request language, reuses Cloudflare’s env bindings, and includes the locale when scheduling jobs so the worker prompt matches the UI.

## 4. Queue latency cap guarantees premature failures
- **Location:** workers/second-opinion/shared.ts:137-143, workers/second-opinion/index.ts:400-418, workers/second-opinion/index.ts:456-469
- **Impact:** High – `MAX_JOB_LATENCY_MS` is hard-coded to 120 s, but the UI tells patients jobs “typically take 2–5 minutes.” Any job that waits in the queue for >2 minutes throws `Second opinion job exceeded max latency window`, retries are disabled once the age exceeds that cap, and the request lands in dead-letter. Realistic queue backlogs or Gemini delays therefore result in guaranteed failures.
- **Fix:** Raise the latency window to match the SLA (e.g., 10 min) and/or base the timeout on `startedAt` rather than `queuedAt`. Update `determineRetryPlan` to respect the new ceiling so jobs aren’t abandoned prematurely.
- **Status:** Fixed – `MAX_JOB_LATENCY_MS` now allows 10 minutes so requests can sit in the queue without being dead-lettered immediately.

## 5. Remix action ignores request-scoped Cloudflare bindings
- **Location:** app/routes/dashboard/second-opinion.tsx:120-174
- **Impact:** Medium – The action refuses to use the request’s `context.cloudflare.env` (it only logs when missing) and instead calls `getRuntimeEnv()`, which requires the `cloudflare:workers` module to exist globally. Local dev servers, Vitest, or any Node execution path lacking that module will throw “Cloudflare runtime bindings are unavailable,” even though the correct bindings were already provided. Per-request overrides can’t be honored either.
- **Fix:** Replace `const env = getRuntimeEnv()` with the provided `context.cloudflare.env` (falling back only if absent) so the action works in tests and honors the runtime environment Cloudflare passes in.
- **Status:** Fixed – the action prefers the per-request Cloudflare env and only falls back to `getRuntimeEnv()` when necessary, returning a friendly error when bindings are missing.

## 6. Diagnostic tab crashes on unexpected assessment values
- **Location:** app/components/second-opinion/DiagnosticReviewTab.tsx:24-43
- **Impact:** Medium – The component assumes the model will always emit `high`, `moderate`, or `needs_verification`. If Gemini returns anything else (a frequent reality with LLMs), `assessmentVariants[...]` is `undefined` and the render immediately throws when accessing `.className`, taking down the entire second-opinion view.
- **Fix:** Provide a defensive fallback (default colors/labels when `assessmentConfig` is undefined) or sanitize the payload before render so model drift can’t crash the UI.
- **Status:** Fixed – the diagnostic tab now uses a neutral fallback config whenever the worker sends an unknown assessment.

## 7. Job history leaks raw internal error strings to patients
- **Location:** app/routes/dashboard/second-opinion.tsx:658-705
- **Impact:** Medium – The table prints `job.lastError` verbatim. Worker errors often include detailed Gemini responses, stack snippets, or infrastructure hints that shouldn’t be exposed to patients and offer no friendly messaging.
- **Fix:** Map internal error codes/messages to human-safe text (or hide the column for patients) while keeping the raw value in admin tooling/logs.
- **Status:** Fixed – the patient job table now surfaces friendly retry/failure copy instead of raw worker errors.
