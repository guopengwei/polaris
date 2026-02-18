# TDD: Language Preferences + AI Output Language

| Status        | Implemented |
| :---          | :--- |
| **Author(s)** | Codex |
| **Created**   | 2025-12-13 |
| **Updated**   | 2026-02-13 |

## 1. Introduction
Polaris has multiple AI features (assistant chat, document processing, deep
search, guideline analysis, trials matching, second opinion). Historically,
different entrypoints inferred language differently (browser headers vs cookie
vs patient profile), and not every workflow propagated language consistently.

This design (updated in Feb 2026) formalizes a single account-level source of
truth for the "effective AI language" across all roles.

### 1.1 Goals
* Define one canonical "effective AI language" rule using the `user` table.
* Ensure every AI trigger passes the effective language to its underlying
  worker/service call.
* Keep UI language and AI output language aligned across sessions and devices
  via automatic session syncing.
* Provide a unified service layer (`user-language.server.ts`) for all roles.

### 1.2 Non-Goals
* Separate UI language vs AI-output preference.
* Support per-feature language overrides (except for temporary URL overrides).

## 2. Proposed Solution
1. Move the `preferredLanguage` field from `patientProfiles` to the `user` table.
2. Update `resolveEffectiveAiLanguage` to prioritize the account-level stored
   preference for all roles.
3. Integrate language selection into the `Sign Up` and `Complete Profile` flows.
4. Implement automatic session language syncing in `root.tsx` to align the
   `__polaris_lang` cookie with the account preference.
5. Provide a legacy bootstrap mechanism to migrate existing patient preferences.
6. Implement **Language Mismatch Protection**: filter AI reports by the current
   account language and show alerts for mismatched legacy data.
7. Implement **On-the-fly Translation**: allow caregivers to translate AI reports
   into their own language within the support workspace.
8. Centralize resolution in `user-language.server.ts` and deprecate
   `patient-language.server.ts`.

## 3. Detailed Design

### 3.1 Effective AI Language Rule
Effective AI language is resolved by `resolveEffectiveAiLanguage({ request, user })`:
1. Use stored `user.preferredLanguage` if valid.
2. Else fall back to request-derived language (`URL` > `Cookie` > `Header` > `en`).

### 3.2 Session Syncing
The `root.tsx` loader performs the following on every authenticated request:
* If `user.preferredLanguage` exists, it forces the `__polaris_lang` cookie to
  match it.
* If missing (legacy), it initializes the field from the request language and
  then sets the cookie.

### 3.3 Mismatch Protection
* Loaders for Guideline and Second Opinion pages filter results by `coalesce(language, 'en') = aiLanguage`.
* If data exists in `ne(language, aiLanguage)`, a `hasLanguageMismatchData` flag is sent to the UI.
* The UI displays a warning alert if mismatching data exists but no current-language data is found.

### 3.4 Support Workspace Translation
* New API `/api/support/translate-ai-report` handles on-demand translation for caregivers.
* Uses `EncryptedLlmCache` with `ttlSeconds: null` to store canonical translations permanently.
* Caregivers can toggle between "Patient Language" and "My Language" in the report viewer.

### 3.5 Data Model Changes
* `user.preferredLanguage`: Added to the core user table (SQLite `TEXT`).
* `patientProfiles.preferredLanguage`: Deprecated (legacy fallback retained in
  service layer).

### 3.4 Onboarding
* `signUpSchema` and `completeProfileSchema` now include a required
  `preferredLanguage` field.
* Sign-up forms include a radio group for language selection, defaulting to the
  browser's language.

## 4. Considerations

### 4.1 Migration
A one-time bootstrap in `root.tsx` handles the migration from
`patientProfiles.preferredLanguage` to `user.preferredLanguage` when a user
first logs in after the update.

### 4.2 Role Awareness
While the source of truth is now unified, the resolution remains role-safe by
ensuring we only use the authenticated user's own preference. Caregivers
monitoring patients use their own UI language preference for AI features
triggered in the workspace.

## 5. Alternatives Considered
* Separate UI language vs AI preference (adds complexity, user confusion).
* Add `documents.outputLanguage` (migration/backfill required; deferred).
* Per-device overrides as primary semantics (harder cross-device consistency).
