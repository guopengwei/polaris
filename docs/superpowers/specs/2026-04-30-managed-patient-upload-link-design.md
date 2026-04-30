# Managed Patient Upload Link Design

## Context

Caregivers can currently upload documents for managed patients from the
authenticated managed-patient document workspace. Polaris already routes those
uploads through `/api/documents`, validates PDF/JPEG/PNG files, bills the proxy
patient owner, stores the document, and queues AI ingestion.

This feature adds a reusable public upload link for a caregiver-owned managed
patient. Anyone with the URL can upload documents without signing in. The page
does not reveal existing documents, patient records, or caregiver workspace
data. Caregivers can revoke the link at any time.

## Goals

- Let caregivers create a durable document upload link for each managed patient.
- Let patients or helpers use the link later without an account.
- Require legal agreement before the first upload through a link.
- Persist the agreement once per link so future uploads through that same link
  do not require re-acceptance.
- Use the managed patient's preferred UI/AI language when available.
- Reuse the existing document ingestion, billing, validation, and queueing path.
- Give caregivers a simple way to copy, view status, and revoke the link.

## Non-Goals

- No patient identity verification for link visitors.
- No listing, previewing, downloading, editing, or deleting uploaded documents on
  the public page.
- No expiring links unless the caregiver revokes them.
- No account creation or patient invite flow.

## Data Model

Add a `patient_document_upload_links` table.

Fields:

- `id`: primary key UUID.
- `patient_id`: managed patient user id.
- `caregiver_id`: caregiver who owns the managed patient and created the link.
- `token_hash`: SHA-256 hash of the bearer token, unique.
- `token_ciphertext`: encrypted token value so the caregiver can copy the same
  durable URL later without storing the bearer token in plaintext.
- `token_hint`: short non-secret suffix for support/debug display.
- `status`: `active` or `revoked`.
- `agreement_version`: version string for the legal text accepted on this link.
- `agreement_accepted_at`: nullable timestamp.
- `agreement_accepted_ip`: nullable text.
- `agreement_accepted_user_agent`: nullable text.
- `last_used_at`: nullable timestamp.
- `revoked_at`: nullable timestamp.
- `revoked_by`: nullable user id.
- `created_at` / `updated_at`.

Route loaders and actions hash the URL token and only compare hashes during
validation. The caregiver API decrypts `token_ciphertext` only when rendering or
copying the caregiver-owned link.

## Caregiver Experience

On `/dashboard/managed-patients/:proxyPatientId/documents`, add a compact
"Patient upload link" control near the upload panel/page header.

States:

- No link: show "Create upload link".
- Active link: show copyable URL, last-used status, and revoke action.
- Revoked link: show revoked status and option to create a new link.

Only caregiver users who own the proxy patient can create or revoke links. The
existing `resolveProxyContext` ownership check remains the source of truth.
Creating a link for a patient with an active link returns that active link
instead of creating multiple live bearer URLs.

## Public Patient Upload Experience

Add a public route:

`/upload/managed-patient/:token`

The page:

- Uses the managed patient's preferred language when set, otherwise request
  language fallback.
- Shows Polaris branding and a clear title such as "Upload health records".
- Shows only a drag-and-drop zone with browse-file support, file limits, and
  upload status.
- Requires agreement acceptance before uploads if the link has not been
  accepted before.
- Shows a concise accepted-state notice on later visits.
- Shows a clean unavailable state for missing or revoked links.

The upload UI should reuse the current `DocumentUploadPanel` behavior where
practical, but allow a custom endpoint and public-link mode so the public page
does not include document detail links or caregiver-only feature claims.

## Agreement

The first upload through a link requires a checkbox that confirms:

- The uploader is authorized to submit the documents for this patient.
- Polaris may store and analyze the uploaded documents to power the patient care
  workspace.
- Polaris may use de-identified information from the uploaded documents for
  research, analytics, safety, quality, and model-improvement purposes.
- De-identification is intended to remove information that directly identifies
  the patient before secondary use.
- The agreement applies to later uploads through the same link unless the link is
  revoked.

The copy must stay in the i18n dictionary. The English text is the fallback for
languages without local overrides.

Legal references for review:

- HHS de-identification guidance:
  https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification
- HHS authorization guidance:
  https://www.hhs.gov/hipaa/for-professionals/faq/authorizations/index.html
- FTC mobile health app guidance:
  https://www.ftc.gov/business-guidance/resources/mobile-health-apps-interactive-tool

This product copy is not final legal advice and should be reviewed by counsel
before production release.

## API And Data Flow

New authenticated caregiver API:

- `POST /api/managed-patient-upload-links`
  - Intent `create`: validates caregiver ownership, creates or returns an active
    link, and returns the full URL.
  - Intent `revoke`: validates caregiver ownership and marks the link revoked.

New public upload API:

- `POST /api/managed-patient-upload-links/:token/documents`
  - Validates token hash and active status.
  - If agreement is not accepted, requires `agreementAccepted=true`.
  - On first acceptance, stores agreement version, accepted timestamp, IP, and
    user agent.
  - Calls `uploadPatientDocument` with:
    - `patientId` from the link.
    - `billingUserId` from the caregiver owner.
    - `actorId` as the caregiver owner, since the proxy patient is owned by that
      caregiver account and the current documents table references real users.
    - `userRole` as caregiver for billing behavior.
    - AI language from the managed patient preference.
    - UI language from the patient page language.
  - Adds link metadata to the document record/audit trail, including
    `sourceType: "patient_upload_link"`, link id, agreement version, and
    agreement acceptance timestamp.

The existing upload service should be extended with optional `sourceType` and
metadata fields instead of duplicating storage and queue logic.

## Error Handling

- Invalid or revoked token: render a generic unavailable page and return 404 or
  410 for API requests.
- Missing agreement on first upload: return 400 with localized agreement-required
  message.
- Unsupported type, oversized file, duplicate file, and queue failures reuse
  existing upload responses and localized copy.
- Payment-required responses use patient-safe copy that asks the uploader to
  contact the caregiver; the public page does not show purchase actions.
- Public upload responses never reveal existing document ids or private document
  routes, including duplicate-file responses.

## Security And Privacy

- The URL token is a bearer secret. Generate at least 32 random bytes and encode
  it URL-safely.
- Store token hashes for validation and encrypted token ciphertext for caregiver
  copy/recovery.
- Do not put patient diagnosis, date of birth, existing document names, or
  caregiver account details on the public page.
- Use no document detail links in upload rows for the public page.
- Keep the route outside the authenticated dashboard layout.
- Revocation immediately blocks further token validation.
- Rate limiting can be added later, but the first implementation should avoid
  exposing patient data and rely on file validation, billing checks, and
  revocation for the core risk.

## Testing

Focused tests should cover:

- Creating a link requires caregiver ownership of the managed patient.
- Revoking a link blocks future public uploads.
- Public upload without agreement fails before first acceptance.
- Public upload with agreement stores acceptance and uploads the document.
- Later public upload through the same link does not require resubmitting the
  agreement.
- Public uploads do not return document detail links.
- The public route chooses the managed patient's preferred language when present.
