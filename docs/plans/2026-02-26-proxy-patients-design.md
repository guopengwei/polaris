# Proxy Patients Feature Design

**Date:** 2026-02-26
**Status:** Approved

## Problem

Some patients are reluctant or unable to learn how to use Polaris. They prefer to send their medical records to a caregiver and have the caregiver explain everything in person or by phone. Currently, the platform requires a patient to create their own account before a caregiver can be connected. This blocks adoption for this user segment.

## Solution

Allow caregivers to create **proxy patient** accounts directly from their dashboard. The caregiver manages the proxy patient's entire health record using the full patient dashboard experience. Proxy patients never log in — all platform interaction happens through the caregiver.

## Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Account claiming | No — proxy patients stay caregiver-managed forever | Simplifies the model; no upgrade path needed |
| Multi-caregiver access | Single caregiver only (the creator) | v1 simplicity; no invitation flow for proxies |
| Dashboard experience | Full patient dashboard, identical to real patients | Maximum feature reuse; caregiver can do everything a patient can |
| One-Click Analysis | Comprehensive "Run All" feature | Allows triggering all relevant AI reports (MTB, Trials, etc.) in a single action. Automatically persists recommended guideline selections and uses targeted polling for progress tracking. |
| Routing | Namespaced proxy routes (`/dashboard/proxy/:id/*`) | Clean separation from real patient and caregiver workspace routes |
| Data model | Real user record with `isProxy` flag | All existing features work without modification — they query by `patientId` |
| Credit billing | Caregiver pays from their own credits | Proxy patients have no account/credits of their own |
| Messaging | Disabled — communication happens offline | Core premise of the feature; patient isn't on the platform |

## Data Model

### Schema Changes

**`users` table — 2 new columns:**

```sql
isProxy    INTEGER NOT NULL DEFAULT 0   -- 1 = caregiver-managed proxy patient
proxyOwnerId  TEXT REFERENCES users(id)  -- caregiver who created this proxy
```

**Constraints:**
- `isProxy=1` → `proxyOwnerId` must be non-null
- `isProxy=0` → `proxyOwnerId` must be null
- Proxy users have no email, no password hash, no OAuth connections
- Proxy users get a `patientProfiles` row (name, DOB, diagnosis, stage)
- No `patientCaregivers` row — relationship is implicit via `proxyOwnerId`

### What Stays the Same

All existing tables keyed by `patientId` work unchanged:
- `documents`, `document_insights`, `document_entities`
- `biomarker_results`, `timeline_events`
- `patient_context_snapshots`
- `guideline_analyses`, `trial_matches`
- `deep_search_sessions`, `second_opinion_reports`
- `molecular_tumor_board_reports`
- `todos` (tasks)
- `self_reports`
- `ai_assistant_sessions`, `ai_assistant_messages`

## Routes & Navigation

### New Routes

```
/dashboard/proxy/:proxyPatientId/           → Redirect to /documents
/dashboard/proxy/:proxyPatientId/documents
/dashboard/proxy/:proxyPatientId/biomarkers
/dashboard/proxy/:proxyPatientId/timeline
/dashboard/proxy/:proxyPatientId/tasks
/dashboard/proxy/:proxyPatientId/guidelines
/dashboard/proxy/:proxyPatientId/trials
/dashboard/proxy/:proxyPatientId/deep-search
/dashboard/proxy/:proxyPatientId/second-opinion
/dashboard/proxy/:proxyPatientId/molecular-tumor-board
/dashboard/proxy/:proxyPatientId/self-reports
/dashboard/proxy/:proxyPatientId/assistant
/dashboard/proxy/:proxyPatientId/settings
```

### Excluded

- Messaging (offline communication)
- Connections/Access (no caregiver invitations for proxies)
- Account settings (no auth credentials)

### Layout

- `app/routes/dashboard/proxy.$proxyPatientId/_layout.tsx`
- Renders the patient dashboard layout with a banner: "Managing on behalf of [Patient Name]"
- Layout loader verifies ownership: authenticated user must be `proxyOwnerId`
- Provides `ProxyContext` to child routes

### Reuse Strategy

- Proxy route loaders/actions resolve `patientId` from URL params (not session)
- Shared utility `resolveProxyContext(request, params)` handles auth + ownership + returns `{ proxyPatient, caregiver, billingUserId }`
- Child routes import the same components used by real patient dashboard routes

### Caregiver Overview Changes

- New "My Proxy Patients" section on `/dashboard/caregiver-overview`
- "Create Proxy Patient" button with creation form
- Proxy patients displayed in card grid alongside "Connected Patients"

## Proxy Patient Creation Flow

**Entry point:** "Create Proxy Patient" button on caregiver overview

**Form fields:**
- Preferred name (required)
- Date of birth (optional)
- Primary diagnosis (optional)
- Diagnosis stage (optional)
- Preferred language (defaults to caregiver's language)

**On submit:**
1. Insert `users` row: `{ id: uuid, name, role: "patient", isProxy: 1, proxyOwnerId: caregiverId, preferredLanguage }`
2. Insert `patientProfiles` row: `{ patientId, preferredName, dateOfBirth, primaryDiagnosis, diagnosisStage }`
3. Redirect to `/dashboard/proxy/{newId}/documents`

**Deletion:**
- Soft delete via `deletedAt` timestamp on user record
- Associated data retained for audit purposes but becomes inaccessible

## Credit Billing & AI Workers

### Billing Resolution

```typescript
async function resolveBillingUserId(patientId: string): Promise<string> {
  const user = await db.query.users.findFirst({ where: eq(users.id, patientId) });
  return user?.isProxy ? user.proxyOwnerId! : patientId;
}
```

### Integration Points

- Workers call `resolveBillingUserId(patientId)` at the moment of credit deduction
- Queue messages still carry `patientId` (proxy user's ID) — workers process data identically
- Credit deductions show `userId=caregiverId` with metadata `{ onBehalfOf: proxyPatientId }`
- No changes to AI prompts, extraction, or structured data persistence

## Security & Guards

### Authentication

- Proxy users blocked from all auth flows (sign-in, sign-up, password reset, OAuth)
- Defensive check: if `isProxy=1`, reject authentication
- Proxy users have no credentials, so this is mostly a safety net

### Route Authorization

`resolveProxyContext(request, params)`:
1. `requireUser(request.headers)` — ensures authenticated real user
2. Verify authenticated user's ID === `proxyOwnerId` on proxy patient
3. Return 403 if ownership mismatch
4. Return 404 if proxy patient doesn't exist or is soft-deleted

### Admin Visibility

- `/admin/users` displays proxy patients with a visual badge
- Shows owning caregiver for each proxy patient
- No "log in as" capability for proxy users

### Edge Cases

- **Caregiver deletion:** Soft-delete orphaned proxy patients when owner is deleted
- **Caregiver role change:** Flag proxy patients for admin review
- **Rate limiting:** Max 20 proxy patients per caregiver
- **Notifications:** Proxy patient events (doc processing complete, etc.) email the caregiver
