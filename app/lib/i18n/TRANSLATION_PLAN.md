# Translation plan

## Goals

- Make `app/lib/i18n/locales/en.ts` the single source of truth for keys.
- Keep non-English locale files as `TranslationDictionaryOverride` (deep-partial),
  relying on merge+fallback for missing keys.
- Keep all PHI out of translation strings, examples, and screenshots.

## Workflow (repeat per release)

1. Freeze keys
   - Land UI copy changes in `en.ts` first.
   - Avoid churn: batch key additions/renames into a single PR when possible.
2. Audit keys
   - For each locale, identify:
     - missing keys (not present in the override)
     - stale keys (present in override but removed/renamed in `en.ts`)
     - unsafe translations (medical terms translated when they should stay English)
   - Run tooling:
     - Shape + placeholder safety: `pnpm test tests/i18n-locales-audit.test.ts`
     - Coverage vs `en.ts` (strings only): `node scripts/i18n/audit-locale-coverage.mjs --lang sw`
3. Translate by product surface (highest impact first)
   - Auth / onboarding
   - Navigation + global actions
   - Upload + document viewing
    - Reports + disclaimers
   - Messaging + notifications
   - Support workspace (tasks, audit log, team management)
   - Emails (verification, password reset, reminders)
   - Legal documents
4. QA pass
   - Spot-check each surface in the UI in that language.
   - Verify placeholder tokens are preserved (e.g. `{name}`, `{maxSize}`).
   - Verify RTL layout only for RTL languages (currently `ar`).
5. Lock it in
   - Run `pnpm typecheck` and `pnpm check` before merging.

## Translation rules

- Keep medical/clinical terms in English (drug names, biomarkers, diagnoses).
- Keep placeholder tokens verbatim: `{name}`, `{date}`, `{maxFiles}`, etc.
- Prefer concise UI labels; avoid full sentences for buttons.
- Use consistent terminology across the app (glossary per language).

## Locale status checklist

For each locale file in `app/lib/i18n/locales/`:

- [ ] `languageName` is correct and native.
- [ ] `common.actions` is complete for core navigation flows.
- [ ] `common.messages` covers common errors (auth, validation, network).
- [ ] `common.reports` disclaimer strings are translated accurately.
- [ ] `legal.documents` points to the correct `legalDocuments.<lang>`.
- [ ] No unused keys; no keys outside the `en.ts` dictionary shape.

## Current status (sw)

- Coverage (strings present vs `en.ts`): run `node scripts/i18n/audit-locale-coverage.mjs --lang sw`
- Next translation targets (based on missing-key list):
  - `supportWorkspace.biomarkers.*`
  - `supportWorkspace.deepSearch.*`
  - Continue iterating down the coverage report until missing count is ~0.
