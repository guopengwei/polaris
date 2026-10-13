# Web/API behavior and authorization review

Reviewed current source at `c35382d92e77fffc61125c3afe25f086067aaa9b` on 2026-10-12 (America/Los_Angeles). This is the Spec/behavior axis, applied to the entire current codebase per the user's request rather than to a commit diff. No product source was modified.

Current behavioral sources: `docs/README.md`, `docs/product/overview.md`, `docs/product/user-journeys.md`, `docs/architecture/patient-workspace-access.md`, `docs/architecture/data-and-storage.md`, applicable current feature docs, executable routes/configuration, and user-visible account promises. Historical delivery plans were not treated as current requirements.

## Verified findings

### WEB-01 — P1: Mutable avatar metadata permits deletion of another patient's medical object

**Primary location:** `app/lib/auth/auth.server.ts:252-265`; callers `app/routes/settings/account.tsx:66-77` and the auth `afterDelete` hook at `app/lib/auth/auth.server.ts:192-195`.

**Requirement:** `docs/product/user-journeys.md:68-69`: View caregivers must “Remain unable to mutate records ... correct clinical evidence, run analyses, or spend credits for that patient.”

**Behavior and impact:** The publicly routed Better Auth `POST /api/auth/update-user` accepts a caller-controlled `image`. The installed implementation in `node_modules/better-auth/dist/api/routes/update-user.mjs` directly persists this field. `deleteUserImageFromR2` accepts every non-HTTP(S) string as an R2 key, strips its query, and deletes it without requiring an avatar namespace or ownership. An accepted View caregiver can obtain `storageKey` from the authorized document list (`patient-dashboard/documents.server.ts:187`), set their own `image` to that key, then submit `intent=delete-avatar` to `/settings/account`. The patient's document binary is permanently deleted even though `document.write` is false. Any known R2 key is susceptible. The account-deletion avatar cleanup has the same trust problem; its limited `user-avatar/` prefix check still permits another user's avatar.

**Reproduction:** The isolated probe creates a patient document and accepted View relationship, verifies read=true/write=false, reads the exposed storage key, calls real Better Auth HTTP update-user, then invokes the real settings action. The target R2 object disappears.

**Solution:** Bind avatar storage to the authenticated immutable user ID. Require an exact owned avatar key pattern (including supported extension) in both reading and deletion; do not authorize via the mutable `user.image` value. Validate/restrict raw Better Auth image updates with an update hook or dedicated server API. Pass owner ID into deletion and use the same checked helper in every account/avatar cleanup path.

**Regression test:** Raw HTTP update-user plus settings delete-avatar/account deletion must never delete a foreign document, report, or avatar. Assert an accepted View caregiver cannot convert any readable object key into delete authority; legitimate own-avatar replacement/deletion still works.

### WEB-02 — P1: Account deletion destroys R2 files before a predictable foreign-key failure

**Primary location:** `app/lib/auth/auth.server.ts:186-190`. Related constraints: `drizzle/0072_patient_self_service_resolution.sql:27-28,49-55`; `app/lib/database/schema.ts:40-42`; `app/routes/settings/account.tsx:55-62`; `app/lib/services/proxy-patient.server.ts:279-291`.

**Requirement:** `docs/architecture/data-and-storage.md:68`: “Every workflow must tolerate stopping between statements.” The account screen promises “Permanently delete your account” (`app/lib/i18n/locales/en.ts:7795`).

**Behavior and impact:** `beforeDelete` physically removes the account's clinical R2 objects, then Better Auth attempts to delete the D1 user. Any saved Needs attention resolution command references the patient/actor with `ON DELETE NO ACTION`, and append-only triggers also prevent simply deleting those commands. The delete returns HTTP 500 with the user and document rows retained but their binaries already gone. Independently, every proxy owner's deletion fails because soft-banning owned proxies retains their restrictive `proxy_owner_id` reference. Admin caregiver deletion uses the same soft-ban then hard-delete ordering and is affected too. This is irreversible data loss on a routine account action, not merely an error message.

**Reproduction:** A real HTTP `/api/auth/delete-user` request with a fresh credential session, one document, and one saved resolution command returns 500/FOREIGN KEY constraint failed. The user and document rows remain; R2 `head` returns null. Another probe shows soft-banning a proxy still prevents deleting its owner.

**Solution:** Introduce a durable account-erasure workflow before invoking storage deletion: inventory keys into a source-independent deletion manifest; define and implement disposition of immutable audit/clinical records and proxy ownership; disable/cancel further writes; complete or explicitly reject the relational transition before processing irreversible object deletion. Use a documented tombstone/de-identification strategy for retained immutable audit references or compatible schema migration. Do not delete active-account binaries on a failed attempt. Avoid revoking the current session concurrently with an operation that authenticates using it.

**Regression test:** Exercise deletion after drafts, confirmed clinical decisions, caregiver-authored decisions, proxy ownership, and injected failures between every phase. A failed/rejected request must leave active-account records usable; accepted erasure must be durable and resumable. Check both self-service and admin paths.

### WEB-03 — P1: Successful account deletion leaves identifiable report artifacts in R2

**Primary location:** `app/lib/services/account-data-deletion.server.ts:45-117,125-138`.

**Requirement:** Published account policy (`app/lib/i18n/legal-documents/en.ts:141`) says: “When you delete your account, we will delete or de-identify your data within a reasonable time, except where we must retain it for legal, security, or audit purposes.” This finding concerns ordinary generated clinical reports, not retained audit records.

**Behavior and impact:** The purge inventories source documents, insights, attachments, exports, and trial-assessment packages/candidates, but not generated report keys. Examples include `deep_search_reports.pdf_key`, `guideline_analysis_runs.pdf_key`, `second_opinion_reports.pdf_key`, `llm_jobs.pdf_key`, Molecular Tumor Board PDFs and AI output artifacts. Cascading D1 deletion removes the lookup rows while leaving the clinical binary in R2; no durable deletion item is created. The cleanup worker's scheduled tasks do not reclaim these report PDF families.

**Reproduction:** Seed a patient with a completed Deep Search PDF and no other objects. `deleteAccountR2Artifacts` reports `{deletedObjectCount: 0}`. Deleting the user removes the report row, but R2 still contains the PDF. This is separate from WEB-02: it occurs when D1 deletion succeeds.

**Solution:** Centralize a complete patient artifact inventory covering every persisted object-pointer family, including report and job artifacts and owned proxy scope according to the erasure policy. Persist the inventory before deleting rows and process it with the existing durable artifact-deletion infrastructure. Account deletion should leave no untracked identifiable artifact.

**Regression test:** One object from every artifact-producing workflow, populated DB pointers, account erasure, and failures/retries. Assert either removal/de-identification or an explicit durable permitted-retention record; verify a second run is idempotent.

### WEB-04 — P2: Inviting a new caregiver prevents normal credential signup

**Primary location:** `app/lib/services/caregiver-access.server.ts:110-125`; signup adapter `app/lib/auth/email-sign-up.server.ts:11-22` and `app/routes/auth/sign-up.tsx:79-94`.

**Requirement:** The supported View caregiver journey starts with “Accept a patient's invitation” (`docs/product/user-journeys.md:64`), and credential authentication is explicitly supported (`docs/product/overview.md`).

**Behavior and impact:** `inviteCaregiver` pre-creates a Better Auth user without a credential account. When that recipient follows the signup flow, Better Auth recognizes the existing email, returns its generic successful duplicate response, and does not create a password account or send the expected signup verification. Polaris redirects to check-email anyway. Credential sign-in returns 401. This affects normal first-time invited users; Google login or an unrelated password-reset workaround does not make the promised signup flow work. It also lets invitations reserve arbitrary email identities.

**Reproduction:** Invite a previously unregistered email as a patient; POST actual Better Auth signup; observe HTTP 200 but no `account` row for the invited user; attempted credential sign-in returns 401.

**Solution:** Store invitations separately from authenticated identities, linked to normalized email until verified signup connects them, or provide a secure one-time invitation acceptance/credential provisioning flow for existing placeholder users. Do not let the duplicate-signup response masquerade as successful onboarding for a placeholder.

**Regression test:** Patient invitation → fresh recipient credential signup → actual verification email → sign-in → invite acceptance; include existing users, OAuth users, duplicate/expired invites, and ensure invitation cannot let someone claim an email without verification.

### WEB-05 — P2: Redirect sanitizer accepts an external URL encoded with a backslash

**Primary location:** `app/lib/auth/redirects.ts:16-20`; affected consumers include `app/routes/auth/post-sign-in.tsx:37-39` and complete-profile.

**Requirement:** The helper and existing `tests/auth-redirects.test.ts` establish the explicit same-origin redirect contract (external targets must fall back to `/dashboard`).

**Behavior and impact:** The string `/\\evil.example/steal` (one slash followed by one backslash) passes the leading `/` and `//` checks. Standard HTTP URL parsing normalizes the backslash and resolves it to another origin. An encoded `next=%2F%5Cevil.example%2Fsteal` therefore produces an external post-login/profile redirect, enabling a trusted-domain phishing handoff.

**Reproduction:** The actual sanitizer returns the string unchanged; `new URL(result, "http://localhost:5173").origin` equals `http://evil.example`.

**Solution:** Reject backslashes/control characters and validate the parsed target against a fixed/current allowed origin, returning only a normalized pathname/search/hash. Apply one shared helper at every redirect entry point.

**Regression test:** Slash-backslash, mixed separators, control characters, protocol-relative URLs, encoded variations at the query decoding boundary, and legitimate local paths/query/hash.

### WEB-06 — P2: Public upload tokens remain usable after deleting the proxy patient

**Primary location:** `app/lib/services/managed-patient-upload-link.server.ts:183-207` and claim predicates at `285-304`; deletion at `app/lib/services/proxy-patient.server.ts:225-233`.

**Requirement:** External upload authority is “a scoped, expiring token” (`docs/product/user-journeys.md:130`); normal patient-workspace policy denies banned/deleted patients (`patient-workspace-access.server.ts:185`).

**Behavior and impact:** Proxy deletion only sets `user.banned=true`. Token resolution checks link expiry/use limits and that the caregiver row exists, but never verifies patient/owner banned state, current proxy ownership, or that the patient is still a proxy. Atomic claim has the same omission. An outstanding link therefore continues to accept new records and potentially charge the owner after the proxy is removed; ordinary authenticated workspace access is already denied. `uploadPatientDocument` trusts this prevalidated scope and does not restore the missing check.

**Reproduction:** Create proxy and link; call `deleteProxyPatient`; resolve token yields the banned patient; claim succeeds.

**Solution:** Revoke active links when deleting/banning the proxy or its owner, and enforce current patient/owner/ownership validity again in both resolution and atomic claim so an in-flight or missed revocation cannot bypass the boundary.

**Regression test:** Public regular/recovered uploads following proxy deletion, owner deletion/ban, transfer, and concurrent delete/claim must reject without records, charges, or queue dispatch.

### WEB-07 — P2: Confirmed Manage caregivers cannot actually use Assistant

**Primary location:** `app/routes/api/chat.ts:165-174`; related UI `app/routes/dashboard/support.patients.$patientId/assistant.tsx:52-116,269-272`.

**Requirement:** `docs/product/user-journeys.md:87-88`: “Once confirmed and released, Manage adds document write/review, message and task write, standard and approved advanced analyses, and Assistant.” The capability matrix grants `assistant.use`.

**Behavior and impact:** The central resolver correctly grants `assistant.use` to confirmed Manage. The only chat-generation API nevertheless routes every caregiver through `resolveProxyContext`, which rejects an ordinary granted patient with 400 `proxy_patient_invalid_target`. The granted-patient Assistant page additionally provides only a read-only viewer and no thread creation/composer. This makes the documented capability unusable for the primary non-proxy collaboration journey.

**Reproduction:** Seed confirmed Manage with both flags enabled; assert `assistant.use=true`; submit a valid chat request for that regular patient; route rejects 400 before loading the session/provider.

**Solution:** Resolve the requested patient through `assistant.use` capability policy for both granted and proxy workspaces, preserve actor-scoped/care-team thread isolation, and reuse the interactive Assistant workspace/thread actions in the granted-patient route. Keep View/pending Manage denied.

**Regression test:** Confirmed Manage can create a scoped thread and generate through the granted workspace; View/pending/revoked/flag-disabled actors cannot; caregiver never accesses patient-private threads or another caregiver's private thread.

### WEB-08 — P2: Every newly uploaded avatar misses its owner lookup

**Primary location:** `app/routes/images.ts:26-32`; producer `app/routes/settings/account.tsx:86-95`; URL formatter `app/lib/utils.ts:189-191`.

**Requirement:** The current account UI exposes uploading and displaying a profile avatar. This is a concrete broken existing behavior, not an additional product requirement.

**Behavior and impact:** Upload writes `user.image = "user-avatar/<id>.png?v=<timestamp>"`; the browser requests `/images/user-avatar/<id>.png?v=...`. Route wildcard params contain the path only, so `eq(user.image, key)` compares the versioned DB string to the queryless key and never finds the owner. The binary exists but even its owner receives 404; all profile/care-circle avatars from this upload path fall back to placeholders.

**Reproduction:** Persist the exact upload-produced image value and object, call the real images loader with the corresponding wildcard/query, observe 404 while R2 head succeeds.

**Solution:** Persist a canonical avatar key separately from a display/cache version, or resolve ownership from a checked immutable avatar key and compare canonicalized metadata. Combine with WEB-01's ownership hardening rather than loosening lookup authorization.

**Regression test:** Upload → returned/formatted avatar URL → real loader returns the object; versions/format changes and authorized/unauthorized care-circle readers.

### WEB-09 — P2: Expired freshness cannot enter the intended account reauthentication flow

**Primary location:** `app/routes/settings/account.tsx:109-111`; complementary blocker `app/routes/auth/layout.tsx:24-34`.

**Requirement:** `ensureFreshSession` explicitly redirects stale sessions to `/auth/sign-in?reason=reauth&redirectTo=...` (`app/middlewares/auth-guard.ts:143-166`).

**Behavior and impact:** Account deletion invokes the freshness guard inside a catch-all. Its redirect Response is caught and replaced with a generic error toast, so normal sessions older than the configured five-minute window cannot proceed. Even manually following the generated reauth URL is rejected by the auth layout, which redirects every already-authenticated complete-profile user away from sign-in without allowing `reason=reauth`. Users must discover an unrelated sign-out workaround.

**Reproduction:** Age a real DB session ten minutes; the account action returns error data instead of a redirect. Call the auth layout with the reauth URL and same cookie; it redirects away from sign-in.

**Solution:** Rethrow redirect Responses from the settings catch and explicitly support authenticated reauthentication in auth layout/sign-in, validating the return path and ensuring successful proof refreshes the intended session. Reuse this path for other sensitive actions.

**Regression test:** Old but valid session → delete request → sign-in/reverify flow → fresh session → confirmed action; retain protection against stale sessions and open redirects.

### WEB-10 — P2: Password changes discard the new session cookie and unexpectedly sign the user out

**Primary location:** `app/routes/settings/password.tsx:45-56`.

**Requirement:** The current settings flow requests `revokeOtherSessions: true`, meaning the initiating session should continue while other sessions are revoked. Better Auth's installed implementation replaces all DB sessions and issues a new cookie for the initiating browser.

**Behavior and impact:** `changePassword` is invoked with `asResponse:false` and its response headers are not requested/forwarded. The returned app response claims success but carries no replacement session cookie. The browser retains a revoked token and its next authenticated operation fails or redirects to sign-in. This also abandons the newly created valid server session until expiry.

**Reproduction:** A real signed-in user's password action succeeds; returned headers have no Set-Cookie; `getSession` with the browser's existing cookie returns null.

**Solution:** Request Better Auth response headers and forward every Set-Cookie value on the successful route response, preserving the replacement session. If intentionally requiring a fresh sign-in instead, make that explicit and revoke the unissued replacement session.

**Regression test:** After password change the browser retains one valid session via the returned cookie, all previously issued cookies fail, and the old password no longer authenticates.

### WEB-11 — P3: Recovered public-upload receipts omit the submission reference and time

**Primary location:** `app/routes/api/managed-patient-upload-links.$token.recovered-reports.ts:169-175`.

**Requirement:** `docs/product/user-journeys.md:134-136` promises a receipt showing “filename, localized submission time, opaque submission reference, processing state, and close guidance.”

**Behavior and impact:** The ordinary public upload returns `submissionReference` and `submittedAt`. The recovered multi-page report endpoint returns internal document/batch IDs instead and omits both receipt fields. The shared `toDocumentUploadReceipt` copies only the omitted fields, and the public completion page displays a dash in place of the reference/time. Users cannot provide the promised submission reference for recovery/support. The UI does suppress detail links, so this is not claimed as an access-control bypass.

**Solution:** Return the same external receipt schema from both upload endpoints using `submission.id` and the accepted/submitted timestamp; omit internal document/batch IDs from the public response where not needed.

**Regression test:** Successful recovered upload produces the same opaque receipt fields as regular upload; rendered completion shows reference/localized time and no patient/document links.

## Validation and limits

- Eleven isolated execution probes reproduce WEB-01 through WEB-10 (two probes cover WEB-02). They deliberately assert current defective behavior, so a passing probe is reproduction evidence, not a product health pass. Reproductions live at `.scratch/code-review-2026-10-12/probes/web.test.ts.txt`; output is `.scratch/code-review-2026-10-12/web-probes.log`.
- Command: `node .scratch/code-review-2026-10-12/run-probes.mjs` (the archived suite is one part of this combined run). The installed runner is used because `pnpm exec` attempted an automatic modules-directory purge/install and aborted without TTY; dependencies were not changed.
- Probes use the repository's migrated sql.js/D1 test adapter and memory R2/queues. Real Better Auth HTTP handlers and real route/service code are exercised for the principal security/session findings. There were no deployed-service writes or provider calls.
- WEB-11 is verified by tracing the endpoint response → shared receipt mapper → public UI, not by a browser run.
- Reviewed authentication/session plumbing, central capability resolver/adapters, caregiver/proxy lifecycle, public upload lifecycle, document read/mutation/download/export paths, messaging authorization, report distribution, clinical-review API boundaries, and representative admin/settings/granted/proxy routes. Other review agents own runtime/job/financial/UI coverage. Not every branch of all 178 routes and 142 top-level services was executed; this report is not a proof of absence of further defects.

Finding count: **11** (3 P1, 7 P2, 1 P3).

## Reproduction archive

The probe sources were archived as text after execution so they cannot enter ordinary Vitest discovery. The earlier command above records the original execution; to rerun all retained evidence use `node .scratch/code-review-2026-10-12/run-probes.mjs`. The runner materializes temporary tests, executes them, and removes them. See `reproductions.log` for the final combined run.
