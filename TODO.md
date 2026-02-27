# Proxy Patients Implementation TODO

Status legend: `[ ]` not started, `[x]` done, `[!]` blocked

## Phase 0 - Preflight Alignment (must finish first)
- [x] P0.1 Confirm canonical proxy route naming for tasks: `/tasks` selected and implemented (`/dashboard/proxy/:proxyPatientId/tasks`).
- [x] P0.2 Confirm scope for "full patient dashboard" in v1: core dashboard routes included, plus proxy-native document and trial detail route parity.
- [x] P0.3 Confirm proxy assistant supports full chat: yes, implemented via `/api/chat` proxy mode with ownership checks.
- [x] P0.4 Record decisions in this file.

## Phase 1 - Schema + Session Type Surface
- [x] P1.1 Create migration `drizzle/0014_add_proxy_patient_columns.sql` with `is_proxy`, `proxy_owner_id`, and `user_proxy_owner_idx`.
- [x] P1.2 Update `app/lib/database/schema.ts` user table with:
  - `isProxy: integer("is_proxy", { mode: "boolean" }).notNull().default(false)`
  - `proxyOwnerId: text("proxy_owner_id").references(() => user.id)`
- [x] P1.3 Add Drizzle index entry `index("user_proxy_owner_idx").on(table.proxyOwnerId)` in user table indexes.
- [x] P1.4 Update auth session field mapping in `app/lib/auth/auth.server.ts` so `session.user` exposes `isProxy` + `proxyOwnerId`.
- [x] P1.5 Run `pnpm db:apply`.
- [x] P1.6 Run `pnpm typegen`.
- [x] P1.7 Run `pnpm typecheck`.
- [x] P1.note `pnpm db:apply` failed on existing local D1 state; migration verified with clean local state via `wrangler d1 migrations apply DB --local --persist-to /tmp/proxy-patients-db-check`.

## Phase 2 - Core Proxy Service + Unit Tests
- [x] P2.1 Create `app/lib/services/proxy-patient.server.ts`.
- [x] P2.2 Implement `resolveProxyContext(caregiverId, proxyPatientId)` with 404/400/403 error semantics.
- [x] P2.3 Implement `resolveBillingUserId(patientId)`.
- [x] P2.4 Implement `getProxyPatients(caregiverId)`.
- [x] P2.5 Implement `getProxyPatientsWithProfiles(caregiverId)` (join `user` + `patient_profiles`).
- [x] P2.6 Add `createProxyPatientSchema` (name, DOB regex, diagnosis/stage/language bounds).
- [x] P2.7 Implement `createProxyPatient(...)` with one atomic write unit for user+profile creation.
- [x] P2.8 Enforce max 20 proxies per caregiver; throw 429 on limit.
- [x] P2.9 Use synthetic email format `proxy-{uuid}@proxy.polaris.internal`.
- [x] P2.10 Implement `deleteProxyPatient(...)` soft-delete (`banned=true`, `banReason="proxy_deleted"`).
- [x] P2.11 Add tests in `tests/proxy-patient.server.test.ts` for happy paths + all error paths.
- [x] P2.12 Add explicit test for rate limit (20 max).
- [x] P2.13 Run `pnpm vitest run tests/proxy-patient.server.test.ts`.

## Phase 3 - Auth Guard Safety Net
- [x] P3.1 Add proxy block in `requireUser()` in `app/middlewares/auth-guard.ts`.
- [x] P3.2 Return `403` with message "Proxy users cannot authenticate".
- [x] P3.3 Add auth-guard test for proxy-session rejection.

## Phase 4 - Route Plumbing + Proxy Layout Shell
- [x] P4.1 Add proxy routes to `app/routes.ts` under dashboard layout:
  - `/dashboard/proxy/:proxyPatientId` (layout)
  - all child feature routes
- [x] P4.2 Add API route registration for `/api/proxy-patients` in `app/routes.ts`.
- [x] P4.3 Create `app/routes/dashboard/proxy.$proxyPatientId/_layout.tsx`.
- [x] P4.4 Layout loader: `requireUser` + caregiver-role check + `resolveProxyContext` + profile load.
- [x] P4.5 Add proxy banner: "Managing on behalf of {patientName}" + back link to caregiver overview.
- [x] P4.6 Create and export `ProxyContext` with `{ isProxy, proxyPatientId, caregiverId, billingUserId }`.
- [x] P4.7 Pass outlet context containing `{ patientId, billingUserId }`.
- [x] P4.8 Add index redirect route for `/dashboard/proxy/:proxyPatientId` -> `/documents`.

## Phase 5 - Proxy Creation API + UI Entry Point
- [x] P5.1 Create `app/routes/api/proxy-patients.ts` action.
- [x] P5.2 Validate form with `createProxyPatientSchema`.
- [x] P5.3 Restrict action to caregiver roles (`requireUser` + role guard).
- [x] P5.4 Handle 429 max-proxy response and return user-facing form error.
- [x] P5.5 Redirect success to `/dashboard/proxy/{newId}/documents`.
- [x] P5.6 Create `app/components/caregiver/proxy/create-proxy-patient-dialog.tsx` with ResponsiveDialog + Conform.
- [x] P5.7 Ensure mobile controls meet 44px touch target requirement.
- [x] P5.8 Wire dialog into `app/routes/dashboard/caregiver-overview.tsx`.

## Phase 6 - Caregiver Overview + Sidebar Integration
- [x] P6.1 Update caregiver overview loader to fetch proxy patients (`getProxyPatientsWithProfiles`).
- [x] P6.2 Extend loader data typing for `proxyPatients`.
- [x] P6.3 Add "Proxy Patients" section/cards/empty state to caregiver overview UI.
- [x] P6.4 Add create button in section header using `CreateProxyPatientDialog`.
- [x] P6.5 Update caregiver branch of `app/routes/dashboard/layout.tsx` loader to include `proxyCount`.
- [x] P6.6 Update `app/components/caregiver/layout/sidebar.tsx` to display proxy patient count/link.

## Phase 7 - Proxy Feature Routes (Non-AI)
- [x] P7.1 Create `app/routes/dashboard/proxy.$proxyPatientId/documents.tsx`.
- [x] P7.2 Create `app/routes/dashboard/proxy.$proxyPatientId/biomarkers.tsx`.
- [x] P7.3 Create `app/routes/dashboard/proxy.$proxyPatientId/timeline.tsx`.
- [x] P7.4 Create `app/routes/dashboard/proxy.$proxyPatientId/tasks.tsx` (or `/todos` equivalent per P0 decision).
- [x] P7.5 Create `app/routes/dashboard/proxy.$proxyPatientId/self-reports.tsx`.
- [x] P7.6 Create `app/routes/dashboard/proxy.$proxyPatientId/assistant.tsx`.
- [x] P7.7 Create `app/routes/dashboard/proxy.$proxyPatientId/settings.tsx`.
- [x] P7.8 Ensure each loader/action resolves patient via `resolveProxyContext` and never trusts session user id as patient id (all proxy feature routes now resolve ownership directly; settings is proxy-native with delete action).

## Phase 8 - Proxy Feature Routes (AI + Billing Swap)
- [x] P8.1 Create `app/routes/dashboard/proxy.$proxyPatientId/guidelines.tsx` with `billingUserId` on job scheduling (now proxy-native patient dashboard UI + proxy-safe guideline polling/query routing).
- [x] P8.2 Create `app/routes/dashboard/proxy.$proxyPatientId/trials.tsx` with `requestedBy: billingUserId` (now proxy-native patient dashboard UI + proxy-safe polling/breadcrumb links).
- [x] P8.3 Create `app/routes/dashboard/proxy.$proxyPatientId/deep-search.tsx` with `requestedBy: billingUserId` (now proxy-native patient dashboard UI + proxy-safe deep-search routing).
- [x] P8.4 Create `app/routes/dashboard/proxy.$proxyPatientId/second-opinion.tsx` with `userId: billingUserId` (now proxy-native patient dashboard UI + proxy-safe second-opinion polling/query routing).
- [x] P8.5 Create `app/routes/dashboard/proxy.$proxyPatientId/molecular-tumor-board.tsx` with caregiver billing override (now proxy-native patient dashboard UI + caregiver billing override on start action).
- [x] P8.6 Ensure all proxy AI routes preserve existing language resolution behavior (inherited from caregiver workspace language resolution).

## Phase 9 - Cross-Cutting Compatibility (required for real reuse)
- [x] P9.1 Extend caregiver access checks (used by `assertPatientAccess`) to allow proxy-owner access checks.
- [x] P9.2 Update polling endpoints in `app/routes/api/poll.*.ts` to support proxy patient id context (`document-jobs`, `guideline-jobs`, `trial-jobs`, and `second-opinion-jobs` now accept `patientId` and enforce access checks).
- [x] P9.3 Add proxy-compatible document upload/update/delete/detail paths (POST/PATCH/DELETE now support proxy-owner flows; proxy document detail route now available at `/dashboard/proxy/:proxyPatientId/documents/:documentId`).
- [x] P9.4 Parameterize primary document links/actions in `app/components/documents/*` for proxy base paths.
- [x] P9.5 Add proxy-compatible chat action path (`/api/chat` now accepts caregiver proxy requests with `patientId`, verifies ownership, and persists assistant state against proxy patient context).
- [x] P9.6 Audit hardcoded `/dashboard/...` links in reused patient pages and patch to proxy-aware route builders (proxy breadcrumbs now resolve to proxy paths; timeline document links and MTB document CTA are proxy-aware).
- [x] P9.7 Confirm document-upload credit billing bills caregiver for proxy patients (API route test coverage verifies caregiver `billingUserId` is passed for proxy uploads).
- [x] P9.8 Confirm molecular tumor board billing path supports caregiver billing (`startMolecularTumorBoardTask` now supports `billingUserId`; service test verifies caregiver is charged when provided).
- [x] P9.9 Add proxy clinical-trial detail route parity (`/dashboard/proxy/:proxyPatientId/trials/:nctId`) with caregiver-billed single-trial assessment actions and proxy-aware list CTA links.

## Phase 10 - i18n + Admin Visibility
- [x] P10.1 Add `dashboard.caregiver.proxy.*` translation keys in `app/lib/i18n/locales/en.ts`.
- [x] P10.2 Add any new sidebar/admin key strings in `en.ts`.
- [x] P10.3 Update admin users loader in `app/routes/admin/users/index.tsx` to include proxy fields + owner info.
- [x] P10.4 Add proxy badge in users table and mobile card (`app/components/admin/users/*`).
- [x] P10.5 Add proxy-status filter in users table toolbar/filter UI.

## Phase 11 - Notifications + Caregiver Deletion Cascade
- [x] P11.1 Add `resolveNotificationRecipient(patientId)` helper in `app/lib/services/email-notifications.server.ts`.
- [x] P11.2 Route proxy-patient notifications to caregiver email (todos/todo reminders/message notifications now resolve recipient + preferences through proxy owner).
- [x] P11.3 Add caregiver deletion cascade for owned proxies (`banReason="owner_deleted"`).
- [x] P11.4 Apply cascade in both admin caregiver delete flow and self-delete flow.

## Phase 12 - Integration Tests + Final Verification
- [x] P12.1 Create `tests/proxy-patients.integration.test.ts`.
- [x] P12.2 Test: create proxy -> user + profile rows created.
- [x] P12.3 Test: proxy dashboard access by owner succeeds.
- [x] P12.4 Test: non-owner caregiver gets 403.
- [x] P12.5 Test: proxy user auth attempt blocked (403).
- [x] P12.6 Test: AI trigger charges caregiver credits, not proxy user.
- [x] P12.7 Test: delete proxy performs soft delete.
- [x] P12.8 Test: 429 after 20 proxies.
- [x] P12.9 Run `pnpm test`.
- [x] P12.10 Run `pnpm check`.
- [x] P12.11 Run `pnpm typecheck`.
- [x] P12.12 Run `pnpm i18n:scan`.
- [x] P12.13 Add proxy settings route tests for loader/action ownership + delete behavior.
- [x] P12.14 Run `pnpm vitest run tests/proxy-settings-route.test.ts`.

## Parallel Work Lanes (after Phase 3)
- [x] Lane A: Phase 5 + Phase 6 (creation flow + caregiver surfaces)
- [x] Lane B: Phase 7 + Phase 8 (proxy feature routes)
- [x] Lane C: Phase 10 + Phase 11 (admin/i18n/notifications/cascade)
- [x] Lane D: Phase 9 + Phase 12 (compatibility hardening + tests)

## Implementation Notes (2026-02-27, in progress)
- Proxy dashboard routes now exist and creation redirect target `/dashboard/proxy/:id/documents` is live.
- `documents` is implemented in proxy namespace; `timeline`, `biomarkers`, `tasks`, and `self-reports` now use proxy-native loader/action logic with patient dashboard UI reuse.
- Proxy documents now support proxy-aware uploads billed to the caregiver and proxy detail pages at `/dashboard/proxy/:proxyPatientId/documents/:documentId`.
- Proxy document list now supports proxy-owner metadata edits/deletes and detail navigation in proxy URL space.
- Proxy settings route now runs in proxy URL space as a proxy-native patient settings surface (profile summary + proxy deletion action).
- Proxy trials now run through patient-dashboard UI under proxy URLs, with caregiver billing (`billingUserId`) and proxy-safe trial polling/query routing.
- Proxy guidelines now run through patient-dashboard UI under proxy URLs, with caregiver billing (`billingUserId`) and proxy-safe guideline polling/query routing.
- Proxy deep-search now runs through patient-dashboard UI under proxy URLs, with caregiver billing (`billingUserId`) and proxy-safe deep-search history navigation.
- Proxy assistant now runs through patient-dashboard UI under proxy URLs, with caregiver-owned proxy context and full chat support via `/api/chat` `patientId`.
- Polling endpoints for AI/document jobs now support explicit `patientId` context with `assertPatientAccess`, enabling proxy-safe polling.
- `/api/chat` now supports caregiver proxy mode via `patientId` and enforces proxy ownership with `resolveProxyContext`.
- Reused patient/workspace links are now proxy-aware in key surfaces (timeline source links now point to proxy document details, proxy breadcrumbs, molecular tumor board "Documents" CTA).
- Proxy clinical-trial detail pages now have proxy-native URLs and caregiver-billed reassessment actions; proxy trial cards include detail CTAs.
- Document upload billing path is verified in API tests for both proxy caregiver billing and normal patient self-billing.
- Molecular Tumor Board billing now supports an explicit billing user override, with test coverage confirming caregiver-charged proxy scenarios.
- Admin users view now includes proxy indicators, proxy-owner details, and proxy status filtering.
- Notification routing now resolves proxy todo/reminder/message recipients to caregiver owners.
- Caregiver deletion flows now cascade soft-deletion to owned proxy patients (`banReason="owner_deleted"`).
- Added `tests/proxy-patients.integration.test.ts` covering end-to-end proxy creation/access/billing/ownership/deletion/rate-limit/auth-guard scenarios.
- Added `tests/proxy-settings-route.test.ts` covering proxy settings loader/action guards and delete redirect flow.
- Legal page meta fallbacks now use centralized `legalDocuments.en`, and `pnpm i18n:scan` is green.
- Proxy second-opinion now runs through patient-dashboard UI under proxy URLs, with caregiver billing (`billingUserId`) and proxy-safe polling/query routing.
- Proxy molecular tumor board now runs through patient-dashboard UI under proxy URLs, with caregiver billing (`billingUserId`) and proxy-aware source document navigation links.
