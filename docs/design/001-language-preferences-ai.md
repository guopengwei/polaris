# TDD: Language Preferences + AI Output Language

| Status        | Implemented |
| :---          | :--- |
| **Author(s)** | Codex |
| **Created**   | 2025-12-13 |
| **Updated**   | 2025-12-13 |

## 1. Introduction
Polaris has multiple patient-facing AI features (assistant chat, document
processing, deep search, guideline analysis, trials matching, second opinion).
Historically, different entrypoints inferred language differently (browser
headers vs cookie vs stored preference), and not every workflow propagated
language consistently into worker jobs. This could lead to AI output in the
wrong language, especially across sessions/devices.

This design formalizes a single rule for the "effective AI language" and
documents how UI language, account preference, and worker jobs stay aligned.

### 1.1 Goals
* Define one canonical, role-aware "effective AI language" rule.
* Ensure every patient-facing AI trigger passes the effective language to its
  underlying worker/service call.
* Keep patient UI language and AI output language aligned across sessions and
  devices (cookie + stored preference).
* Ensure jobs never carry unsupported/unknown locale codes (normalize at queue
  boundaries).
* Support document reprocessing in the current effective language.

### 1.2 Non-Goals
* Separate UI language vs AI-output preference (we intentionally keep them
  inseparable for patients).
* Introduce a new `documents.outputLanguage` column (we reuse `documents.language`
  for "latest AI output language" semantics).
* Provide perfect output-language enforcement in the model layer (optional
  Phase 6 guardrails can be added if needed).

## 2. Proposed Solution
1. Normalize request language consistently from: `?lang=` → `__polaris_lang`
   cookie → `Accept-Language` → `en`, and surface provenance (`source`) for
   observability.
2. Resolve **effective AI language** server-side:
   * Patients: explicit UI override (URL/cookie) wins; otherwise stored
     preference; otherwise request language.
   * Non-patient roles (caregivers/support/admin): always use requester UI
     language; never implicitly use the patient’s stored preference.
3. Sync patient language preference:
   * Navbar toggle sets cookie and best-effort persists for patients.
   * Patient language settings persist preference and set cookie.
   * Patient dashboard seeds stored preference from browser language on first
     load and sets cookie from stored preference on new devices.
4. Propagate language to all LLM entrypoints and queue messages.
5. Normalize language in workers at queue boundaries and before use.
6. Document reprocess uses current effective language and updates
   `documents.language`.

## 3. Detailed Design

### 3.1 Language Sources (Request)
Request language is resolved by `resolveRequestLanguage(request)`:
* URL: `?lang=<supported>` (also sets cookie)
* Cookie: `__polaris_lang`
* Header: supported `Accept-Language`
* Default: `en`

The resolver returns `{ language, source, setCookie? }` where `source` is one of
`"url" | "cookie" | "header" | "default"`.

### 3.2 Effective AI Language (Role-Aware)
Effective AI language is resolved by `resolveEffectiveAiLanguage({ request, user })`:
* If the requester is **not** a patient: use request language.
* If the requester **is** a patient:
  * If request language source is `"url"` or `"cookie"`, use it (explicit UI
    override).
  * Else use stored `patientProfiles.preferredLanguage` when valid.
  * Else fall back to request language (`Accept-Language`/default).

Rationale:
* Patients expect "their language" consistently across AI features.
* Support roles must retain their own UI language; patient preference should not
  override caregiver language in caregiver workspace workflows unless explicitly
  requested by the caregiver.

### 3.3 Data Model Semantics
* `patientProfiles.preferredLanguage`: Patient’s preferred language used for AI
  output and patient UI.
* `__polaris_lang` cookie: per-request UI override, also used for AI language
  when explicitly set.
* `documents.language`: the language of the **latest AI-derived outputs** for a
  document. Reprocessing in a new language updates this field.

### 3.4 Sync & Seeding
* Language toggle endpoint sets the cookie always and persists patient preference
  best-effort when authenticated.
* Patient language settings persist preference and set cookie so UI updates
  immediately.
* Patient dashboard loader:
  * Seeds stored preference from `Accept-Language`/default when the patient has
    no stored preference yet.
  * Sets cookie from stored preference when no explicit UI override is present
    (new-device alignment).

### 3.5 Worker Boundaries (Normalization)
All `create*QueueMessage` helpers normalize `language` so queue payloads never
contain unsupported locale codes (aliases are accepted, unknowns fall back to
`en`). Workers normalize before use as well.

This prevents:
* cache fragmentation (`en-US` vs `en`)
* schema drift
* inconsistent model prompting by locale variants

### 3.6 Document Reprocessing
Document reprocess calls compute effective AI language and pass it as
`languageOverride` to the retry enqueue function. When provided, the enqueue
updates `documents.language` and enqueues the new job with the override.

## 4. Considerations

### 4.1 Security
* Language preference is non-PHI, but avoid logging identifiers or patient
  content alongside language diagnostics.
* Keep worker payload metadata limited and scrubbed.

### 4.2 Performance
* Dashboard seeding/sync is limited to authenticated patient dashboard requests
  to avoid unnecessary DB writes on public pages.
* Queue normalization is lightweight and centralized.

### 4.3 Cost
* Correct language propagation reduces retries and patient support burden.
* Optional Phase 6 guardrails (language verification / translation) should be
  gated and measured due to additional token usage.

## 5. Migration Strategy
No DB migration required:
* Reuse `documents.language` (updated on reprocess).
* Stored patient preference already exists in `patientProfiles`.

## 6. Alternatives Considered
* Separate UI language vs AI preference (adds complexity, user confusion).
* Add `documents.outputLanguage` (migration/backfill required; deferred).
* Per-device overrides as primary semantics (harder cross-device consistency).

