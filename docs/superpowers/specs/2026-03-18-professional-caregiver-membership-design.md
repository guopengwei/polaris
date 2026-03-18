# Professional Caregiver Membership — Design Spec

**Date**: 2026-03-18
**Status**: Approved (brainstorm)
**Approach**: Boolean flag + single shared worker (Approach A)

---

## Overview

Add a "Professional" membership tier to the caregiver role. Only admins can grant/revoke the Pro label via the admin dashboard. Professional caregivers gain exclusive access to two new AI-powered features on the Explore Tools page, each costing 9 credits per generation.

## Features

### 1. HIS/EMR Clinical Input Generator
Generates structured clinical data + narrative clinical note for oncologists to copy directly into Hospital Information Systems or Electronic Medical Record systems.

- **Input**: Uses the completed guideline analysis report as primary clinical source, supplemented by patient context snapshot (demographics, biomarkers)
- **Prerequisite**: A completed guideline analysis must exist for the patient
- **Output**: On-screen display with per-section copy-to-clipboard
  - Structured fields: diagnosis, staging, biomarkers, medications, treatment plan
  - Narrative clinical note (consultation/progress note style)
- **Cost**: 9 credits
- **No PDF** — copy-to-clipboard only

### 2. Patient Education Report
Generates a plain-language (6th–8th grade reading level) actionable report for patients to take home.

- **Output**: On-screen preview + downloadable PDF
- **Content**: Diagnosis explained simply, treatment steps, side effects to watch, lifestyle tips
- **Cost**: 9 credits
- **PDF**: Generated via existing PDF worker pipeline

---

## Data Model

### Schema Changes (`app/lib/database/schema.ts`)

**`user` table** — three new columns:
| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `isProfessional` | `integer("is_professional", { mode: "boolean" })` | `false` | Pro membership flag (matches `isProxy` pattern) |
| `professionalGrantedBy` | `text` (nullable) | `null` | FK to `user.id` — which admin granted Pro |
| `professionalGrantedAt` | `integer` (nullable) | `null` | Timestamp when Pro was granted |

When Pro is revoked, `professionalGrantedBy` and `professionalGrantedAt` are set to `null`.

### Migration

Run `pnpm db:generate` to create the migration, then `pnpm db:apply` / `pnpm db:apply-prod`. All three columns are nullable or have defaults, so the migration is backward-compatible (`ALTER TABLE ADD COLUMN`).

### LLM Job Service Types

Two new `serviceType` values for `llmJobs`:
- `his_export`
- `patient_education`

These must be added to `SERVICE_TYPE_VALUES` in `schema.ts` (used by `creditTransactions` and `jobPaymentRecords`).

### LLM Job Worker Registration

Add `"pro-reports"` to `LLM_JOB_WORKERS` in `workers/shared/llm-jobs/types.ts`. This registers the worker with the runtime and enables automatic stuck-job sweeper coverage.

### Credit Constants (`app/lib/constants/credits.ts`)

```typescript
export const HIS_EXPORT_CREDITS = 9;
export const PATIENT_EDUCATION_CREDITS = 9;
```

### Storage

- **HIS/EMR export**: Result stored as JSON in R2, with `llmJobs.resultRef` pointing to the R2 key. No PDF generation.
- **Patient education**: Markdown result stored in R2 via `resultRef`. PDF also stored in R2 via existing PDF worker pipeline.

This follows the existing `llmJobs` pattern — `resultRef` is the output pointer, not an inline `result` column.

---

## Admin Dashboard Changes

### Caregivers List Table (`caregivers-table-columns.tsx`)
- New "Pro" badge column with visual indicator
- Filterable in toolbar

### Edit Caregiver Dialog (`edit-caregiver-dialog.tsx`)
- "Professional" toggle switch
- On toggle-on: records `professionalGrantedBy` (current admin ID) and `professionalGrantedAt` (now)
- On toggle-off: nulls both grant fields

### Caregiver Detail Page (`caregivers.$caregiverId.tsx`)
- Displays Pro status with grant metadata: "Granted by [admin name] on [date]" or "Not Professional"

### Service Layer (`admin-caregivers.server.ts`)
- `updateAdminCaregiver` input gains `isProfessional` field
- Sets/clears grant metadata atomically

### Validation (`admin-caregivers.ts`)
- Add `isProfessional: z.boolean().optional()` to update schema

---

## Explore Tools UI

### Location
Existing Explore Tools page: `/dashboard/proxy/:id/explore`

### Visibility
- Route loader checks `user.isProfessional`
- If `false`: Pro cards are not rendered (no teaser/upgrade prompt)
- If `true`: Two new cards appear alongside existing tools (Guidelines, Second Opinion, Trials, MTB)
- Pro cards appear only on the proxy explore route (`/dashboard/proxy/:id/explore`). The patient explore route (`/dashboard/explore`) is unchanged.
- Pro tools are excluded from the "Run All" action. They are triggered individually.

### HIS/EMR Input Card
- Title: "Clinical Input for EMR"
- Cost badge: "9 credits"
- **Prerequisite**: Requires a completed guideline analysis report for the patient. If none exists, the card shows a disabled state with a message prompting the caregiver to run guideline analysis first.
- Button triggers `scheduleHisExportJob`
- Polling via `useTargetedPolling`
- On completion: structured fields in table/grid + narrative in text block, each with "Copy to clipboard" button

### Patient Education Report Card
- Title: "Patient Education Report"
- Cost badge: "9 credits"
- Button triggers `schedulePatientEducationJob`
- Polling via `useTargetedPolling`
- On completion: on-screen preview + "Download PDF" button

### Polling
Extend the existing `/api/poll/explore` endpoint to include `his_export` and `patient_education` job status in its signature, gated behind `isProfessional`.

### Idempotency
Use `idempotencyKey: \`{serviceType}:{patientId}\`` to prevent duplicate concurrent generations for the same patient, consistent with existing worker patterns.

### Credit Check
- Before dispatch: verify sufficient balance
- Insufficient credits: show message with link to `/pricing`

### Language
- Both reports respect `user.preferredLanguage`

---

## Worker Architecture

### New Worker: `wrangler.pro-reports.jsonc`

Single worker handling both report types via distinct queue message types.

**Queue**: `PRO_REPORTS_QUEUE`
**Message types**: `his_export`, `patient_education`
**Runtime**: Shared `llm-jobs/runtime.ts` (claim → process → complete/fail)
**Sweeper**: Automatically covered by stuck-job sweeper

### HIS/EMR Export Flow
1. Route action validates a completed guideline analysis exists for the patient; rejects if none found
2. Route action → `scheduleHisExportJob(env, { patientId, userId, userRole, language, guidelineJobId })`
3. Worker claims job, fetches the guideline analysis result from R2 (via `guidelineJobId`'s `resultRef`)
4. Worker also builds patient context snapshot (`buildPatientContext`) for supplementary demographics/biomarkers
5. Gemini prompt: uses guideline report as primary clinical input + patient context for structured JSON fields and narrative clinical note
6. Store JSON result in R2, set `resultRef` to R2 key
7. Mark complete → frontend polls and renders

### Patient Education Flow
1. Route action → `schedulePatientEducationJob(env, { patientId, userId, userRole, language })`
2. Worker claims job, builds patient context snapshot (`buildPatientContext`)
3. Gemini prompt: request plain-language (6th–8th grade) patient education content
4. Store markdown result in R2, set `resultRef` to R2 key
5. Enqueue PDF via `enqueueReportPdf()` to existing PDF worker
6. Mark complete → frontend polls and renders preview + download

### PDF Template
New `patient-education.tsx` in `workers/pdf/templates/`:
- Clean, large-font layout for printing
- Uses `@react-pdf/pdfkit` with CJK support

### Bindings
D1, KV (caching), R2 (PDF storage), Gemini API, `PDF_QUEUE`

---

## Security & Access Control

### Server-Side Pro Gate
Both `scheduleHisExportJob` and `schedulePatientEducationJob` verify `user.isProfessional === true` before accepting. UI hiding is cosmetic; server check is authoritative.

### Admin-Only Toggle
`updateAdminCaregiver` action verifies admin role via `requireUser(headers)` before accepting `isProfessional` changes.

### Credit Billing
- Follows `processJobPayment` pattern
- Credits are charged to the caregiver who owns the proxy patient (`proxyOwnerId`), consistent with existing billing behavior
- 9 credits reserved on dispatch, committed on completion, refunded on failure

### PHI Handling
- HIS/EMR export includes full clinical detail (intended for treating oncologist)
- Patient education report contains patient-specific clinical info in plain language (patient-facing, not redacted)
- Both prompts instruct Gemini to preserve clinical accuracy

### Audit Trail
- `creditTransactions` with `serviceType: "his_export"` or `"patient_education"`
- `llmJobs` tracks generation history

### Revocation Behavior
When admin sets `isProfessional = false`:
- Existing completed jobs remain in `llmJobs` and are viewable
- Server-side gate blocks new generation only
- In-flight jobs (`queued`/`processing`) at the time of revocation are allowed to complete. The Pro gate only applies at dispatch time.

---

## Testing Strategy

### Unit Tests
- Pro flag toggle in `admin-caregivers.server.ts` — grant/revoke sets metadata correctly
- Credit deduction for both service types — 9 credits reserved/committed/refunded
- Server-side Pro gate — non-Pro caregivers rejected from schedule functions

### Worker Tests
- HIS export: mock Gemini, verify structured + narrative JSON stored in R2 with `resultRef` set
- Patient education: mock Gemini, verify markdown result in R2 + PDF enqueue call
- Failure/retry: verify credits refunded on job failure

### Route Tests
- Explore Tools loader: Pro cards present when `isProfessional = true`, absent when `false`
- Action handlers: credit check, Pro gate, job scheduling

### Integration Tests
- Admin toggles Pro on → caregiver sees cards → generates both reports → credits deducted
- Admin toggles Pro off → cards disappear → existing reports still viewable

All tests use `createTestContext()` from `tests/utils/test-env.ts`.

---

## Eligibility
- All caregiver roles (`caregiver_support`, `caregiver_family_doctor`, `caregiver_oncologist`) can be marked Professional
- Pro is a per-user flag, not per-relationship
