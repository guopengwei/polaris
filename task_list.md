# Internationalization Catch-up — Task List

## Document Center Localization
- [ ] introduce the English translation blocks for `dashboard.documents.upload` and `dashboard.documents.list` (notifications, filters, tables, row actions) into every locale file under `app/lib/i18n/locales/` so the schema stays consistent.
- [ ] Provide vetted translations for each locale (ar, de, es, fr, id, ja, ko, ms, th, vi, zh, zh-Hant), preserving placeholders like `{size}`, `{count}`, `{distance}` exactly as defined in `app/lib/i18n/types.ts`.
- [ ] Verify `document-upload-panel`, `documents-client`, and row-action components consume only localized strings (falling back to English via the dictionary helper rather than hard-coded text).
- [ ] Run `pnpm typecheck` after updating small batches of locales and spot-check the UI per language to ensure no keys are missing.

## Guideline Selection & Analysis Localization
- [ ] Insert localized `selection` and `analysis` blocks under `dashboard.guidelines` for every locale, covering wizard headings, CTAs, toast text, dialog copy, tab labels, queue statuses, and template strings.
- [ ] Confirm placeholders `{guideline}`, `{time}`, and other tokens are mirrored in each translation and that right-to-left languages render them correctly.
- [ ] Smoke test the guidelines route in multiple locales (e.g., es, fr, ar, ja) to confirm the UI pulls localized copy end-to-end.

## Second-Opinion Dashboard Localization
- [ ] Add the `dashboard.secondOpinionPage` dictionary block to all locales, translating page intros, default-question lists, optional-question helpers, submission buttons, queued helper text, job-table headers, and time fallbacks.
- [ ] Ensure `app/routes/dashboard/second-opinion.tsx` references only the dictionary entries and that every translation contains the required placeholders for formatting.
- [ ] After populating all locales, run `pnpm typecheck` and do a quick manual verification in at least two non-English locales.

## Quality Gates
- [ ] Keep locale changes isolated—avoid reformatting or touching unrelated sections to make reviews manageable.
- [ ] Commit translations in logical batches (3–4 locales per commit) and include brief notes about source/verification.
- [ ] Update localization documentation or CHANGELOG with a summary of the newly translated surfaces and any pending professional review items.
