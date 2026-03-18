# Professional Caregiver Membership Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Professional membership tier to caregivers with two exclusive AI-powered features (HIS/EMR Export and Patient Education Report) on the Explore Tools page.

**Architecture:** Boolean `isProfessional` flag on the user table, admin-only toggle, single shared worker (`pro-reports`) handling both report types via queue messages, guideline analysis as primary input for HIS/EMR export, PDF generation for patient education via existing PDF worker pipeline.

**Tech Stack:** React Router 7 SSR, Drizzle ORM (D1/SQLite), Cloudflare Workers/Queues/R2/KV, Gemini AI, @react-pdf/pdfkit, Vitest, Conform/Zod, Tailwind CSS 4, shadcn/ui

**Spec:** `docs/superpowers/specs/2026-03-18-professional-caregiver-membership-design.md`

---

## File Structure

### New Files
| File | Responsibility |
|------|---------------|
| `workers/pro-reports/index.ts` | Pro reports worker: queue handler, HIS export + patient education processing |
| `workers/pro-reports/his-export.ts` | HIS/EMR export LLM prompt and result parsing |
| `workers/pro-reports/patient-education.ts` | Patient education LLM prompt and result parsing |
| `wrangler.pro-reports.jsonc` | Worker config: queue, bindings, env |
| `app/lib/services/pro-reports.server.ts` | Schedule functions, prerequisite checks, result fetching |
| `app/components/explore/his-export-card.tsx` | HIS/EMR export UI card with copy-to-clipboard |
| `app/components/explore/patient-education-card.tsx` | Patient education UI card with PDF download |
| `workers/pdf/templates/patient-education.tsx` | PDF template for patient education report |
| `tests/services/pro-reports.test.ts` | Unit tests for schedule functions and Pro gate |
| `tests/workers/pro-reports.test.ts` | Worker tests for both report types |
| `tests/routes/explore-pro-features.test.ts` | Route tests for Pro card visibility and actions |

### Modified Files
| File | Changes |
|------|---------|
| `app/lib/database/schema.ts` | Add `isProfessional`, `professionalGrantedBy`, `professionalGrantedAt` to user table; add to `SERVICE_TYPE_VALUES` |
| `workers/shared/llm-jobs/types.ts` | Add `"pro-reports"` to `LLM_JOB_WORKERS` |
| `app/lib/constants/credits.ts` | Add `HIS_EXPORT_CREDITS`, `PATIENT_EDUCATION_CREDITS` |
| `app/lib/services/admin-caregivers.server.ts` | Handle `isProfessional` in `updateAdminCaregiver` |
| `app/lib/validations/admin-caregivers.ts` | Add `isProfessional` to update schema |
| `app/components/admin/caregivers/caregivers-table-columns.tsx` | Add Pro badge column |
| `app/components/admin/caregivers/caregivers-table-toolbar.tsx` | Add Pro filter |
| `app/components/admin/caregivers/edit-caregiver-dialog.tsx` | Add Professional toggle |
| `app/routes/admin/caregivers.$caregiverId.tsx` | Show Pro status with grant metadata |
| `app/routes/dashboard/proxy.$proxyPatientId/explore.tsx` | Add Pro cards, loader checks, actions |
| `app/routes/api/poll.explore-jobs.ts` | Include `his_export` and `patient_education` in poll signature |
| `app/lib/i18n/locales/en.ts` | Add translation keys for Pro features |
| `workers/shared/report-pdf.ts` | Add `"patient-education"` to `reportType` union |
| `workers/pdf/index.ts` | Register patient-education template |

---

## Chunk 1: Data Model & Foundation

### Task 1: Schema Changes

**Files:**
- Modify: `app/lib/database/schema.ts` (lines 18-46 for user table, lines 2127-2135 for SERVICE_TYPE_VALUES)
- Modify: `workers/shared/llm-jobs/types.ts` (lines 3-9 for LLM_JOB_WORKERS)
- Modify: `app/lib/constants/credits.ts` (lines 1-3)

- [ ] **Step 1: Add isProfessional columns to user table**

In `app/lib/database/schema.ts`, add after the `isProxy` column (line 29):

```typescript
isProfessional: integer("is_professional", { mode: "boolean" })
  .notNull()
  .default(false),
professionalGrantedBy: text("professional_granted_by"),
professionalGrantedAt: integer("professional_granted_at", { mode: "timestamp" }),
```

- [ ] **Step 2: Add new service types to SERVICE_TYPE_VALUES**

In `app/lib/database/schema.ts`, find `SERVICE_TYPE_VALUES` (line 2127) and add:

```typescript
// Before (line 2127-2135):
export const SERVICE_TYPE_VALUES = [
  "document_ingestion",
  "guideline_analysis",
  "guideline_recommendation",
  "second_opinion",
  "deep_search",
  "trial_matcher",
  "molecular_tumor_board",
] as const;

// After:
export const SERVICE_TYPE_VALUES = [
  "document_ingestion",
  "guideline_analysis",
  "guideline_recommendation",
  "second_opinion",
  "deep_search",
  "trial_matcher",
  "molecular_tumor_board",
  "his_export",
  "patient_education",
] as const;
```

- [ ] **Step 3: Add pro-reports to LLM_JOB_WORKERS**

In `workers/shared/llm-jobs/types.ts`, find `LLM_JOB_WORKERS` (line 3) and add:

```typescript
export const LLM_JOB_WORKERS = [
  "ai",
  "molecular-tumor-board",
  "guideline",
  "second-opinion",
  "trial-matcher",
  "pro-reports",
] as const;
```

- [ ] **Step 4: Add credit constants**

In `app/lib/constants/credits.ts`, add after existing constants:

```typescript
export const HIS_EXPORT_CREDITS = 9;
export const PATIENT_EDUCATION_CREDITS = 9;
```

- [ ] **Step 5: Generate and apply migration**

Run:
```bash
pnpm db:generate
pnpm db:apply
```
Expected: Migration created with three `ALTER TABLE ADD COLUMN` statements for user table.

- [ ] **Step 6: Regenerate worker types**

Run:
```bash
pnpm typegen
```
Expected: Updated type definitions reflecting new schema.

- [ ] **Step 7: Verify typecheck passes**

Run:
```bash
pnpm typecheck
```
Expected: No errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add professional caregiver schema, service types, and credit constants"
```

---

### Task 2: Admin Caregivers — Validation & Service Layer

**Files:**
- Modify: `app/lib/validations/admin-caregivers.ts` (lines 58-64 for update schema)
- Modify: `app/lib/services/admin-caregivers.server.ts` (lines 103-108 for input type, lines 242-290 for update function)
- Test: `tests/services/pro-reports.test.ts` (new)

- [ ] **Step 1: Write failing test for Pro flag toggle**

Create `tests/services/pro-reports.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { createTestContext } from "../utils/test-env";

describe("admin caregiver pro toggle", () => {
  it("should set isProfessional with grant metadata", async () => {
    const ctx = await createTestContext();
    // Create a caregiver user
    const caregiver = await ctx.createUser({
      role: "caregiver_oncologist",
    });
    const admin = await ctx.createUser({ role: "admin" });

    // Update to professional
    const result = await updateAdminCaregiver({
      caregiverId: caregiver.id,
      isProfessional: true,
      adminId: admin.id,
    });

    expect(result.isProfessional).toBe(true);
    expect(result.professionalGrantedBy).toBe(admin.id);
    expect(result.professionalGrantedAt).toBeTruthy();
  });

  it("should clear grant metadata on revoke", async () => {
    const ctx = await createTestContext();
    const caregiver = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });

    const result = await updateAdminCaregiver({
      caregiverId: caregiver.id,
      isProfessional: false,
      adminId: "admin-1",
    });

    expect(result.isProfessional).toBe(false);
    expect(result.professionalGrantedBy).toBeNull();
    expect(result.professionalGrantedAt).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/services/pro-reports.test.ts`
Expected: FAIL — `updateAdminCaregiver` does not handle `isProfessional` yet.

- [ ] **Step 3: Add isProfessional to validation schema**

In `app/lib/validations/admin-caregivers.ts`, find the update schema (around line 58-64) and add:

```typescript
isProfessional: z.boolean().optional(),
```

- [ ] **Step 4: Update service layer to handle isProfessional**

In `app/lib/services/admin-caregivers.server.ts`, modify `updateAdminCaregiver` (around line 242):

Add to the `UpdateAdminCaregiverInput` type:
```typescript
isProfessional?: boolean;
adminId: string; // current admin user ID
```

In the update logic, add before the `db.update()` call:
```typescript
const professionalFields = (() => {
  if (input.isProfessional === undefined) return {};
  if (input.isProfessional) {
    return {
      isProfessional: true,
      professionalGrantedBy: input.adminId,
      professionalGrantedAt: new Date(),
    };
  }
  return {
    isProfessional: false,
    professionalGrantedBy: null,
    professionalGrantedAt: null,
  };
})();
```

Spread `...professionalFields` into the `.set()` call.

- [ ] **Step 5: Run test to verify it passes**

Run: `pnpm vitest run tests/services/pro-reports.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add professional toggle to admin caregiver service and validation"
```

---

### Task 3: Admin Dashboard UI — Pro Badge, Filter, Toggle

**Files:**
- Modify: `app/components/admin/caregivers/caregivers-table-columns.tsx`
- Modify: `app/components/admin/caregivers/caregivers-table-toolbar.tsx`
- Modify: `app/components/admin/caregivers/edit-caregiver-dialog.tsx`
- Modify: `app/routes/admin/caregivers.$caregiverId.tsx`
- Modify: `app/lib/i18n/locales/en.ts`

- [ ] **Step 1: Add i18n keys for Pro features**

In `app/lib/i18n/locales/en.ts`, add under the `admin.caregivers` section:

```typescript
professional: "Professional",
professionalBadge: "Pro",
professionalGrantedBy: "Granted by {name} on {date}",
notProfessional: "Not Professional",
setProfessional: "Professional Membership",
setProfessionalDescription: "Grant access to exclusive professional tools (HIS/EMR Export, Patient Education Reports)",
```

And under the `dashboard.explore` section:

```typescript
hisExport: "Clinical Input for EMR",
hisExportDescription: "Generate structured clinical data and narrative notes for HIS/EMR systems",
hisExportRequiresGuideline: "Run guideline analysis first to enable this feature",
hisExportGuidelineDate: "Based on guideline analysis from {date}",
patientEducation: "Patient Education Report",
patientEducationDescription: "Generate a plain-language report for patients to take home",
proFeatureCost: "{credits} credits",
copyToClipboard: "Copy to clipboard",
copiedToClipboard: "Copied!",
downloadPdf: "Download PDF",
```

- [ ] **Step 2: Add Pro badge column to caregivers table**

In `app/components/admin/caregivers/caregivers-table-columns.tsx`, add a new column after the role column:

```tsx
{
  accessorKey: "isProfessional",
  header: ({ column }) => (
    <DataTableColumnHeader column={column} title={t("admin.caregivers.professional")} />
  ),
  cell: ({ row }) => (
    row.original.isProfessional ? (
      <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
        {t("admin.caregivers.professionalBadge")}
      </Badge>
    ) : null
  ),
  filterFn: (row, id, value) => value.includes(String(row.getValue(id))),
},
```

- [ ] **Step 3: Add Pro filter to toolbar**

In `app/components/admin/caregivers/caregivers-table-toolbar.tsx`, add a filter for the `isProfessional` column following the existing filter pattern:

```tsx
{table.getColumn("isProfessional") && (
  <DataTableFacetedFilter
    column={table.getColumn("isProfessional")}
    title={t("admin.caregivers.professional")}
    options={[
      { label: t("admin.caregivers.professionalBadge"), value: "true" },
      { label: t("admin.caregivers.notProfessional"), value: "false" },
    ]}
  />
)}
```

- [ ] **Step 4: Add Professional toggle to edit caregiver dialog**

In `app/components/admin/caregivers/edit-caregiver-dialog.tsx`, add a toggle switch field after existing fields:

```tsx
<div className="flex items-center justify-between rounded-lg border p-4">
  <div className="space-y-0.5">
    <Label htmlFor="isProfessional">
      {t("admin.caregivers.setProfessional")}
    </Label>
    <p className="text-sm text-muted-foreground">
      {t("admin.caregivers.setProfessionalDescription")}
    </p>
  </div>
  <Switch
    id="isProfessional"
    name="isProfessional"
    defaultChecked={caregiver.isProfessional}
  />
</div>
```

- [ ] **Step 5: Show Pro status on caregiver detail page**

In `app/routes/admin/caregivers.$caregiverId.tsx`, add Pro status display in the detail section:

```tsx
<div className="flex items-center gap-2">
  <span className="text-sm font-medium">{t("admin.caregivers.professional")}:</span>
  {caregiver.isProfessional ? (
    <div className="flex items-center gap-2">
      <Badge variant="secondary" className="bg-amber-100 text-amber-800">
        {t("admin.caregivers.professionalBadge")}
      </Badge>
      <span className="text-sm text-muted-foreground">
        {formatTranslation(t("admin.caregivers.professionalGrantedBy"), {
          name: caregiver.professionalGrantedByName,
          date: formatDate(caregiver.professionalGrantedAt, language),
        })}
      </span>
    </div>
  ) : (
    <span className="text-sm text-muted-foreground">
      {t("admin.caregivers.notProfessional")}
    </span>
  )}
</div>
```

- [ ] **Step 6: Update admin caregiver detail loader to include grant metadata**

In `app/lib/services/admin-caregivers.server.ts`, update `getAdminCaregiver` to join the granting admin's name:

```typescript
// Add to the query: left join user table for professionalGrantedBy name
professionalGrantedByName: grantingAdmin.name,
```

- [ ] **Step 7: Verify typecheck and lint pass**

Run:
```bash
pnpm check && pnpm typecheck
```
Expected: No errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add professional badge, filter, and toggle to admin caregiver dashboard"
```

---

## Chunk 2: Pro Reports Worker & Service Layer

### Task 4: Pro Reports Service Layer (Schedule Functions)

**Files:**
- Create: `app/lib/services/pro-reports.server.ts`
- Test: `tests/services/pro-reports.test.ts` (append)

- [ ] **Step 1: Write failing tests for schedule functions and Pro gate**

Append to `tests/services/pro-reports.test.ts`:

```typescript
import {
  scheduleHisExportJob,
  schedulePatientEducationJob,
} from "~/lib/services/pro-reports.server";

describe("scheduleHisExportJob", () => {
  it("should reject non-professional caregivers", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: false,
    });

    await expect(
      scheduleHisExportJob(ctx.env, {
        patientId: "patient-1",
        userId: user.id,
        userRole: user.role,
        language: "en",
        guidelineJobId: "gj-1",
      })
    ).rejects.toThrow("PROFESSIONAL_REQUIRED");
  });

  it("should reject when no completed guideline exists", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });

    await expect(
      scheduleHisExportJob(ctx.env, {
        patientId: "patient-1",
        userId: user.id,
        userRole: user.role,
        language: "en",
        guidelineJobId: "nonexistent",
      })
    ).rejects.toThrow("GUIDELINE_NOT_FOUND");
  });

  it("should schedule job for professional caregiver with valid guideline", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });
    const guidelineJob = await ctx.createGuidelineJob({
      patientId: "patient-1",
      type: "analysis",
      status: "completed",
    });

    const jobId = await scheduleHisExportJob(ctx.env, {
      patientId: "patient-1",
      userId: user.id,
      userRole: user.role,
      language: "en",
      guidelineJobId: guidelineJob.id,
    });

    expect(jobId).toBeTruthy();
  });
});

describe("schedulePatientEducationJob", () => {
  it("should reject non-professional caregivers", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: false,
    });

    await expect(
      schedulePatientEducationJob(ctx.env, {
        patientId: "patient-1",
        userId: user.id,
        userRole: user.role,
        language: "en",
      })
    ).rejects.toThrow("PROFESSIONAL_REQUIRED");
  });

  it("should schedule job for professional caregiver", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });

    const jobId = await schedulePatientEducationJob(ctx.env, {
      patientId: "patient-1",
      userId: user.id,
      userRole: user.role,
      language: "en",
    });

    expect(jobId).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run tests/services/pro-reports.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement pro-reports service**

Create `app/lib/services/pro-reports.server.ts`:

```typescript
import { eq, and, desc } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  user as userTable,
  guidelineJobs,
  llmJobs,
} from "~/lib/database/schema";
import { processJobPayment } from "~/lib/services/payment-gate.server";
import {
  HIS_EXPORT_CREDITS,
  PATIENT_EDUCATION_CREDITS,
} from "~/lib/constants/credits";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { getQueueBinding } from "@workers/shared/bindings";
import { nanoid } from "nanoid";

interface HisExportInput {
  patientId: string;
  userId: string;
  userRole: string;
  language: string;
  guidelineJobId: string;
}

interface PatientEducationInput {
  patientId: string;
  userId: string;
  userRole: string;
  language: string;
}

async function requireProfessional(userId: string): Promise<void> {
  const [u] = await db
    .select({ isProfessional: userTable.isProfessional })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1);

  if (!u?.isProfessional) {
    throw new Error("PROFESSIONAL_REQUIRED");
  }
}

export async function getLatestCompletedGuideline(patientId: string) {
  const [job] = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.type, "analysis"),
        eq(guidelineJobs.status, "completed")
      )
    )
    .orderBy(desc(guidelineJobs.completedAt))
    .limit(1);

  return job ?? null;
}

export async function scheduleHisExportJob(
  env: Env,
  input: HisExportInput
): Promise<string> {
  await requireProfessional(input.userId);

  // Validate guideline exists and belongs to patient
  const [guideline] = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.id, input.guidelineJobId),
        eq(guidelineJobs.patientId, input.patientId),
        eq(guidelineJobs.type, "analysis"),
        eq(guidelineJobs.status, "completed")
      )
    )
    .limit(1);

  if (!guideline) {
    throw new Error("GUIDELINE_NOT_FOUND");
  }

  const jobId = nanoid();
  const idempotencyKey = `his_export:${input.patientId}:${input.guidelineJobId}`;

  await processJobPayment(
    input.userId,
    input.userRole,
    jobId,
    "his_export",
    HIS_EXPORT_CREDITS
  );

  // Use createLlmJob from runtime (handles defaults for availableAt, createdAt,
  // updatedAt, phase, attempt, maxAttempts, sweepAttempts, mirror hooks, metrics)
  await createLlmJob(db, {
    id: jobId,
    worker: "pro-reports",
    jobType: "his_export",
    patientId: input.patientId,
    status: "queued",
    priority: "interactive",
    payload: JSON.stringify({
      patientId: input.patientId,
      userId: input.userId,
      language: input.language,
      guidelineJobId: input.guidelineJobId,
    }),
    idempotencyKey,
  });

  const queue = getQueueBinding(env, "proReports");
  await queue.send({
    type: "his_export",
    jobId,
  });

  return jobId;
}

export async function schedulePatientEducationJob(
  env: Env,
  input: PatientEducationInput
): Promise<string> {
  await requireProfessional(input.userId);

  const jobId = nanoid();
  const idempotencyKey = `patient_education:${input.patientId}`;

  await processJobPayment(
    input.userId,
    input.userRole,
    jobId,
    "patient_education",
    PATIENT_EDUCATION_CREDITS
  );

  await createLlmJob(db, {
    id: jobId,
    worker: "pro-reports",
    jobType: "patient_education",
    patientId: input.patientId,
    status: "queued",
    priority: "interactive",
    payload: JSON.stringify({
      patientId: input.patientId,
      userId: input.userId,
      language: input.language,
    }),
    idempotencyKey,
  });

  const queue = getQueueBinding(env, "proReports");
  await queue.send({
    type: "patient_education",
    jobId,
  });

  return jobId;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm vitest run tests/services/pro-reports.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add pro-reports service layer with schedule functions and pro gate"
```

---

### Task 5: Pro Reports Worker — HIS/EMR Export

**Files:**
- Create: `wrangler.pro-reports.jsonc`
- Create: `workers/pro-reports/index.ts`
- Create: `workers/pro-reports/his-export.ts`
- Test: `tests/workers/pro-reports.test.ts` (new)

- [ ] **Step 1: Write failing tests for HIS export worker**

Create `tests/workers/pro-reports.test.ts`:

```typescript
import { describe, it, expect, vi } from "vitest";
import { processHisExport } from "@workers/pro-reports/his-export";

describe("processHisExport", () => {
  it("should fetch guideline analysis and generate structured + narrative output", async () => {
    const mockGuidelineAnalysis = {
      analysis: "Patient diagnosed with Stage IIIA NSCLC...",
    };
    const mockPatientContext = {
      demographics: { dateOfBirth: "1960-01-01" },
      biomarkers: [{ name: "EGFR", value: "Positive" }],
    };
    const mockGeminiResponse = JSON.stringify({
      structured: {
        diagnosis: "Non-Small Cell Lung Cancer",
        staging: "Stage IIIA (T3N1M0)",
        biomarkers: [{ name: "EGFR", value: "Positive", unit: "" }],
        medications: ["Osimertinib 80mg daily"],
        treatmentPlan: "First-line targeted therapy with osimertinib",
      },
      narrative: "This patient presents with Stage IIIA NSCLC...",
    });

    const result = await processHisExport({
      guidelineAnalysis: mockGuidelineAnalysis.analysis,
      patientContext: mockPatientContext,
      language: "en",
      generateContent: vi.fn().mockResolvedValue(mockGeminiResponse),
    });

    expect(result.structured).toBeDefined();
    expect(result.structured.diagnosis).toBe("Non-Small Cell Lung Cancer");
    expect(result.narrative).toContain("Stage IIIA NSCLC");
  });

  it("should reject when guidelineJobs.patientId does not match", async () => {
    // This test validates the cross-patient guard in the worker.
    // We test processHisExport at the integration level by calling
    // the exported processHisExportJob function with mismatched patientIds.
    const ctx = await createTestContext();
    const guidelineJob = await ctx.createGuidelineJob({
      patientId: "patient-A",
      type: "analysis",
      status: "completed",
    });

    // Import the worker's internal function (exported for testing)
    const { processHisExportJob } = await import(
      "@workers/pro-reports/index"
    );

    await expect(
      processHisExportJob(ctx.db, ctx.r2, ctx.env, { id: "job-1", payload: "{}" }, {
        patientId: "patient-B", // mismatch!
        userId: "user-1",
        language: "en",
        guidelineJobId: guidelineJob.id,
      })
    ).rejects.toThrow("CROSS_PATIENT_MISMATCH");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run tests/workers/pro-reports.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Create worker config**

Create `wrangler.pro-reports.jsonc`:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "polaris-pro-reports",
  "main": "workers/pro-reports/index.ts",
  "compatibility_date": "2025-04-04",
  "compatibility_flags": ["nodejs_compat", "nodejs_compat_populate_process_env"],
  "observability": { "enabled": true },
  "consumers": [
    {
      "queue": "polaris-pro-reports-queue",
      "max_batch_size": 1,
      "max_retries": 3,
      "dead_letter_queue": "polaris-pro-reports-dlq"
    }
  ],
  "d1_databases": [
    { "binding": "DB", "database_name": "polaris", "database_id": "" }
  ],
  "kv_namespaces": [
    { "binding": "APP_KV", "id": "" }
  ],
  "r2_buckets": [
    { "binding": "R2", "bucket_name": "polaris-storage" }
  ],
  "analytics_engine_datasets": [
    { "binding": "METRICS", "dataset": "polaris_metrics" }
  ],
  "queues": {
    "producers": [
      { "binding": "PDF_QUEUE", "queue": "polaris-pdf-queue" }
    ]
  },
  "vars": {
    "ENVIRONMENT": "development",
    "GEMINI_MODEL": "gemini-3-flash-preview"
  }
}
```

Copy exact `database_id`, `kv.id`, `bucket_name`, and `analytics_engine` values from `wrangler.second-opinion.jsonc` or `wrangler.ai.jsonc`.

- [ ] **Step 4: Implement HIS export processor**

Create `workers/pro-reports/his-export.ts`:

```typescript
import { eq, and } from "drizzle-orm";
import {
  guidelineJobs,
  guidelineAnalysisRuns,
} from "~/lib/database/schema";

interface HisExportInput {
  guidelineAnalysis: string;
  patientContext: unknown;
  language: string;
  generateContent: (prompt: string) => Promise<string>;
}

interface HisExportResult {
  structured: {
    diagnosis: string;
    staging: string;
    biomarkers: Array<{ name: string; value: string; unit: string }>;
    medications: string[];
    treatmentPlan: string;
  };
  narrative: string;
}

export async function processHisExport(
  input: HisExportInput
): Promise<HisExportResult> {
  const prompt = buildHisExportPrompt(
    input.guidelineAnalysis,
    input.patientContext,
    input.language
  );

  const raw = await input.generateContent(prompt);
  const parsed = JSON.parse(raw);

  return {
    structured: parsed.structured,
    narrative: parsed.narrative,
  };
}

function buildHisExportPrompt(
  guidelineAnalysis: string,
  patientContext: unknown,
  language: string
): string {
  return `You are a clinical documentation assistant. Generate a professional clinical input document suitable for direct entry into a Hospital Information System (HIS) or Electronic Medical Record (EMR).

## Source: Guideline Analysis Report
${guidelineAnalysis}

## Supplementary Patient Context
${JSON.stringify(patientContext, null, 2)}

## Output Requirements
Respond in ${language} language. Return valid JSON with exactly this structure:
{
  "structured": {
    "diagnosis": "Primary diagnosis with ICD code if determinable",
    "staging": "TNM staging with clinical/pathological designation",
    "biomarkers": [{"name": "...", "value": "...", "unit": "..."}],
    "medications": ["medication with dosage"],
    "treatmentPlan": "Concise treatment plan summary"
  },
  "narrative": "A consultation-style clinical note (2-3 paragraphs) summarizing the patient's presentation, workup findings, guideline-concordant assessment, and recommended management plan. Written in professional medical language suitable for physician-to-physician communication."
}

Preserve clinical accuracy. Include all relevant clinical details from the guideline analysis.`;
}
```

- [ ] **Step 5: Implement worker queue handler**

Create `workers/pro-reports/index.ts`:

```typescript
import { claimLlmJob, completeLlmJob, failLlmJob } from "@workers/shared/llm-jobs/runtime";
import { getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { processHisExport } from "./his-export";
import { processPatientEducation } from "./patient-education";
import { eq, and } from "drizzle-orm";
import {
  guidelineJobs,
  guidelineAnalysisRuns,
} from "~/lib/database/schema";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { GoogleGenAI } from "@google/genai";

export default {
  async queue(
    batch: MessageBatch,
    env: Env
  ): Promise<void> {
    for (const message of batch.messages) {
      const { type, jobId } = message.body as {
        type: "his_export" | "patient_education";
        jobId: string;
      };

      const db = getWorkerDb(env);
      const r2 = getR2Binding(env);
      const traceId = crypto.randomUUID();

      try {
        const claimed = await claimLlmJob(db, {
          jobId,
          worker: "pro-reports",
          traceId,
          leaseMs: 10 * 60_000,
        });

        if (!claimed) {
          message.ack();
          continue;
        }

        const { job } = claimed;
        const payload = JSON.parse(job.payload);

        if (type === "his_export") {
          await processHisExportJob(db, r2, env, job, payload);
        } else if (type === "patient_education") {
          await processPatientEducationJob(db, r2, env, job, payload);
        }

        message.ack();
      } catch (error) {
        try {
          await failLlmJob(db, {
            jobId,
            attempt: 1,
            traceId,
            error: String(error),
          });
        } catch {
          // failLlmJob itself failed - let the queue retry
        }
        message.retry();
      }
    }
  },
};

export async function processHisExportJob(
  db: ReturnType<typeof getWorkerDb>,
  r2: R2Bucket,
  env: Env,
  job: { id: string; payload: string; attempt: number; traceId: string },
  payload: {
    patientId: string;
    userId: string;
    language: string;
    guidelineJobId: string;
  }
) {
  // Cross-patient guard
  const [guidelineJob] = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.id, payload.guidelineJobId),
        eq(guidelineJobs.patientId, payload.patientId),
        eq(guidelineJobs.status, "completed")
      )
    )
    .limit(1);

  if (!guidelineJob) {
    throw new Error("CROSS_PATIENT_MISMATCH");
  }

  // Fetch guideline analysis content
  const [analysisRun] = await db
    .select({ analysis: guidelineAnalysisRuns.analysis })
    .from(guidelineAnalysisRuns)
    .where(eq(guidelineAnalysisRuns.id, guidelineJob.resultId!))
    .limit(1);

  if (!analysisRun) {
    throw new Error("GUIDELINE_ANALYSIS_NOT_FOUND");
  }

  // Build patient context using existing snapshot utility
  const snapshot = await ensureLatestSnapshot(db, payload.patientId);
  if (!snapshot) {
    throw new Error("PATIENT_CONTEXT_NOT_FOUND");
  }

  // Generate HIS/EMR content
  const result = await processHisExport({
    guidelineAnalysis: analysisRun.analysis,
    patientContext: snapshot,
    language: payload.language,
    generateContent: (prompt) => callGemini(env, prompt),
  });

  // Store result in R2
  const resultKey = `pro-reports/his-export/${job.id}.json`;
  await r2.put(resultKey, JSON.stringify(result));

  // Complete job with resultRef pointing to R2 key
  await completeLlmJob(db, {
    jobId: job.id,
    attempt: job.attempt,
    traceId: job.traceId,
    resultRef: resultKey,
  });
}

async function processPatientEducationJob(
  db: ReturnType<typeof getWorkerDb>,
  r2: R2Bucket,
  env: Env,
  job: { id: string; payload: string; attempt: number; traceId: string },
  payload: {
    patientId: string;
    userId: string;
    language: string;
  }
) {
  // Implemented in Task 6
  throw new Error("NOT_IMPLEMENTED");
}

async function callGemini(env: Env, prompt: string): Promise<string> {
  // Use @google/genai SDK - the package used throughout the codebase.
  // Do NOT use @google/generative-ai (different package, not in package.json).
  const genAI = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const response = await genAI.models.generateContent({
    model: env.GEMINI_MODEL ?? "gemini-3-flash-preview",
    contents: prompt,
  });
  return response.text ?? "";
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `pnpm vitest run tests/workers/pro-reports.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add pro-reports worker with his/emr export processing"
```

---

### Task 6: Pro Reports Worker — Patient Education

**Files:**
- Create: `workers/pro-reports/patient-education.ts`
- Modify: `workers/pro-reports/index.ts` (wire up patient education)
- Test: `tests/workers/pro-reports.test.ts` (append)

- [ ] **Step 1: Write failing tests for patient education processor**

Append to `tests/workers/pro-reports.test.ts`:

```typescript
import { processPatientEducation } from "@workers/pro-reports/patient-education";

describe("processPatientEducation", () => {
  it("should generate plain-language patient education content", async () => {
    const mockPatientContext = {
      demographics: { dateOfBirth: "1960-01-01", diagnosis: "NSCLC" },
      biomarkers: [{ name: "EGFR", value: "Positive" }],
    };
    const mockGeminiResponse = "# Understanding Your Diagnosis\n\nYou have been diagnosed with...";

    const result = await processPatientEducation({
      patientContext: mockPatientContext,
      language: "en",
      generateContent: vi.fn().mockResolvedValue(mockGeminiResponse),
    });

    expect(result.markdown).toContain("Understanding Your Diagnosis");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/workers/pro-reports.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement patient education processor**

Create `workers/pro-reports/patient-education.ts`:

```typescript
interface PatientEducationInput {
  patientContext: unknown;
  language: string;
  generateContent: (prompt: string) => Promise<string>;
}

interface PatientEducationResult {
  markdown: string;
}

export async function processPatientEducation(
  input: PatientEducationInput
): Promise<PatientEducationResult> {
  const prompt = buildPatientEducationPrompt(
    input.patientContext,
    input.language
  );

  const markdown = await input.generateContent(prompt);

  return { markdown };
}

function buildPatientEducationPrompt(
  patientContext: unknown,
  language: string
): string {
  return `You are a patient education specialist. Create a clear, compassionate take-home report for a cancer patient. Write at a 6th-8th grade reading level.

## Patient Information
${JSON.stringify(patientContext, null, 2)}

## Output Requirements
Respond in ${language} language. Write in markdown format with these sections:

1. **Understanding Your Diagnosis** — What the diagnosis means in simple terms
2. **Your Treatment Plan** — What treatments are planned and what to expect
3. **Medications** — Current medications, what they do, how to take them
4. **Side Effects to Watch For** — Common side effects and when to call your doctor
5. **Daily Life Tips** — Nutrition, activity, rest, and emotional well-being
6. **Important Contacts & Next Steps** — When to seek help, upcoming appointments

Guidelines:
- Use short sentences and simple words
- Avoid medical jargon; when medical terms are necessary, explain them in parentheses
- Be warm, reassuring, and honest
- Use bullet points for lists
- Include actionable advice the patient can follow today
- Preserve clinical accuracy while simplifying language`;
}
```

- [ ] **Step 4: Wire up patient education in worker index**

In `workers/pro-reports/index.ts`, replace the `processPatientEducationJob` stub:

```typescript
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { getQueueBinding } from "@workers/shared/bindings";
import { createLogger } from "@workers/shared/logger";

async function processPatientEducationJob(
  db: ReturnType<typeof getWorkerDb>,
  r2: R2Bucket,
  env: Env,
  job: { id: string; payload: string; attempt: number; traceId: string },
  payload: {
    patientId: string;
    userId: string;
    language: string;
  }
) {
  const snapshot = await ensureLatestSnapshot(db, payload.patientId);
  if (!snapshot) {
    throw new Error("PATIENT_CONTEXT_NOT_FOUND");
  }

  const result = await processPatientEducation({
    patientContext: snapshot,
    language: payload.language,
    generateContent: (prompt) => callGemini(env, prompt),
  });

  // Store markdown in R2
  const resultKey = `pro-reports/patient-education/${job.id}.md`;
  await r2.put(resultKey, result.markdown);

  // Complete job with resultRef
  await completeLlmJob(db, {
    jobId: job.id,
    attempt: job.attempt,
    traceId: job.traceId,
    resultRef: resultKey,
  });

  // Enqueue PDF generation
  // NOTE: "patient-education" must be added to reportType union in workers/shared/report-pdf.ts (Task 8 Step 0)
  const pdfQueue = getQueueBinding(env, "pdf");
  await enqueueReportPdfJob({
    queue: pdfQueue,
    logger: createLogger("pro-reports", { jobId: job.id }),
    reportType: "patient-education",
    reportId: job.id,
    patientId: payload.patientId,
    language: payload.language,
  });
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `pnpm vitest run tests/workers/pro-reports.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add patient education processor and pdf enqueue to pro-reports worker"
```

---

## Chunk 3: Explore Tools UI & Polling

### Task 6: Explore Tools Route — Pro Cards & Actions

**Files:**
- Modify: `app/routes/dashboard/proxy.$proxyPatientId/explore.tsx` (loader, action, component)
- Create: `app/components/explore/his-export-card.tsx`
- Create: `app/components/explore/patient-education-card.tsx`
- Test: `tests/routes/explore-pro-features.test.ts` (new)

- [ ] **Step 1: Write failing route tests**

Create `tests/routes/explore-pro-features.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { createTestContext } from "../utils/test-env";

describe("explore pro features", () => {
  it("should include pro tools in loader when user is professional", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });
    const proxyPatient = await ctx.createProxyPatient(user.id);

    const data = await ctx.callLoader({
      route: "dashboard/proxy.$proxyPatientId/explore",
      params: { proxyPatientId: proxyPatient.id },
      user,
    });

    expect(data.isProfessional).toBe(true);
    expect(data.latestGuideline).toBeDefined();
  });

  it("should not include pro tools when user is not professional", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: false,
    });
    const proxyPatient = await ctx.createProxyPatient(user.id);

    const data = await ctx.callLoader({
      route: "dashboard/proxy.$proxyPatientId/explore",
      params: { proxyPatientId: proxyPatient.id },
      user,
    });

    expect(data.isProfessional).toBe(false);
  });

  it("should show disabled HIS export when no guideline exists", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });
    const proxyPatient = await ctx.createProxyPatient(user.id);

    const data = await ctx.callLoader({
      route: "dashboard/proxy.$proxyPatientId/explore",
      params: { proxyPatientId: proxyPatient.id },
      user,
    });

    expect(data.latestGuideline).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run tests/routes/explore-pro-features.test.ts`
Expected: FAIL

- [ ] **Step 3: Update explore route loader**

In `app/routes/dashboard/proxy.$proxyPatientId/explore.tsx`, modify the loader to add Pro data:

```typescript
// Add imports
import {
  getLatestCompletedGuideline,
  getHisExportStatus,
  getPatientEducationStatus,
} from "~/lib/services/pro-reports.server";

// Inside loader, after existing data fetches:
const isProfessional = user.isProfessional ?? false;

// Only fetch Pro data if user is professional
const [latestGuideline, hisExportJob, patientEducationJob] = isProfessional
  ? await Promise.all([
      getLatestCompletedGuideline(proxyPatientId),
      getHisExportStatus(proxyPatientId),
      getPatientEducationStatus(proxyPatientId),
    ])
  : [null, null, null];

// Add to return object:
return {
  ...existingData,
  isProfessional,
  latestGuideline,
  hisExportJob,
  patientEducationJob,
};
```

- [ ] **Step 4: Add Pro actions to explore route**

In the same file, add action intents for the two Pro features:

```typescript
// Inside action switch/if chain, add:
case "scheduleHisExport": {
  const guidelineJobId = formData.get("guidelineJobId") as string;
  await scheduleHisExportJob(env, {
    patientId: proxyPatientId,
    userId: billingUserId,
    userRole: user.role,
    language,
    guidelineJobId,
  });
  return { success: true, intent: "scheduleHisExport" };
}

case "schedulePatientEducation": {
  await schedulePatientEducationJob(env, {
    patientId: proxyPatientId,
    userId: billingUserId,
    userRole: user.role,
    language,
  });
  return { success: true, intent: "schedulePatientEducation" };
}
```

- [ ] **Step 5: Create HIS Export Card component**

Create `app/components/explore/his-export-card.tsx`:

```tsx
import { useFetcher } from "react-router";
import { useTranslations } from "~/lib/i18n/use-translations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { ClipboardCopy, Check, FileText } from "lucide-react";
import { useState } from "react";
import { formatDate } from "~/lib/i18n/format-date";
import { HIS_EXPORT_CREDITS } from "~/lib/constants/credits";

interface HisExportCardProps {
  latestGuideline: {
    id: string;
    completedAt: string | null;
  } | null;
  job: {
    id: string;
    status: string;
    resultRef: string | null;
  } | null;
  result: {
    structured: Record<string, string>;
    narrative: string;
  } | null;
  language: string;
}

export function HisExportCard({
  latestGuideline,
  job,
  result,
  language,
}: HisExportCardProps) {
  const t = useTranslations();
  const fetcher = useFetcher();
  const isSubmitting = fetcher.state !== "idle";
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const isDisabled = !latestGuideline;
  const isProcessing = job?.status === "queued" || job?.status === "processing";

  return (
    <Card className={isDisabled ? "opacity-60" : ""}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {t("dashboard.explore.hisExport")}
          </CardTitle>
          <Badge variant="outline">
            {t("dashboard.explore.proFeatureCost", {
              credits: HIS_EXPORT_CREDITS,
            })}
          </Badge>
        </div>
        <CardDescription>
          {t("dashboard.explore.hisExportDescription")}
        </CardDescription>
        {isDisabled && (
          <p className="text-sm text-muted-foreground">
            {t("dashboard.explore.hisExportRequiresGuideline")}
          </p>
        )}
        {latestGuideline?.completedAt && (
          <p className="text-xs text-muted-foreground">
            {t("dashboard.explore.hisExportGuidelineDate", {
              date: formatDate(latestGuideline.completedAt, language),
            })}
          </p>
        )}
      </CardHeader>
      <CardContent>
        {!result && (
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="scheduleHisExport" />
            <input
              type="hidden"
              name="guidelineJobId"
              value={latestGuideline?.id ?? ""}
            />
            <Button
              type="submit"
              disabled={isDisabled || isSubmitting || isProcessing}
              className="w-full"
            >
              {isProcessing
                ? t("common.processing")
                : t("dashboard.explore.hisExport")}
            </Button>
          </fetcher.Form>
        )}
        {result && (
          <div className="space-y-4">
            {/* Structured fields */}
            <div className="space-y-2">
              {Object.entries(result.structured).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-start justify-between gap-2 rounded-md border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{key}</p>
                    <p className="text-sm text-muted-foreground">{value}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(value, key)}
                  >
                    {copiedField === key ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <ClipboardCopy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
            {/* Narrative */}
            <div className="rounded-md border p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="whitespace-pre-wrap text-sm">{result.narrative}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopy(result.narrative, "narrative")}
                >
                  {copiedField === "narrative" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <ClipboardCopy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 6: Create Patient Education Card component**

Create `app/components/explore/patient-education-card.tsx`:

```tsx
import { useFetcher } from "react-router";
import { useTranslations } from "~/lib/i18n/use-translations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { BookOpen, Download } from "lucide-react";
import { PATIENT_EDUCATION_CREDITS } from "~/lib/constants/credits";

interface PatientEducationCardProps {
  job: {
    id: string;
    status: string;
    resultRef: string | null;
    pdfKey: string | null;
  } | null;
  result: string | null; // markdown content
}

export function PatientEducationCard({ job, result }: PatientEducationCardProps) {
  const t = useTranslations();
  const fetcher = useFetcher();
  const isSubmitting = fetcher.state !== "idle";
  const isProcessing = job?.status === "queued" || job?.status === "processing";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            {t("dashboard.explore.patientEducation")}
          </CardTitle>
          <Badge variant="outline">
            {t("dashboard.explore.proFeatureCost", {
              credits: PATIENT_EDUCATION_CREDITS,
            })}
          </Badge>
        </div>
        <CardDescription>
          {t("dashboard.explore.patientEducationDescription")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!result && (
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="schedulePatientEducation" />
            <Button
              type="submit"
              disabled={isSubmitting || isProcessing}
              className="w-full"
            >
              {isProcessing
                ? t("common.processing")
                : t("dashboard.explore.patientEducation")}
            </Button>
          </fetcher.Form>
        )}
        {result && (
          <div className="space-y-4">
            <div className="prose prose-sm max-w-none rounded-md border p-4">
              {/* Render markdown content */}
              <div dangerouslySetInnerHTML={{ __html: result }} />
            </div>
            {job?.pdfKey && (
              <Button variant="outline" className="w-full" asChild>
                <a
                  href={`/api/reports/${job.id}/pdf`}
                  download
                >
                  <Download className="mr-2 h-4 w-4" />
                  {t("dashboard.explore.downloadPdf")}
                </a>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 7: Wire Pro cards into explore page component**

In the explore route's default export component, add after existing tool cards:

```tsx
{/* Pro Features — only visible to professional caregivers */}
{loaderData.isProfessional && (
  <>
    <HisExportCard
      latestGuideline={loaderData.latestGuideline}
      job={loaderData.hisExportJob}
      result={loaderData.hisExportResult}
      language={loaderData.language}
    />
    <PatientEducationCard
      job={loaderData.patientEducationJob}
      result={loaderData.patientEducationResult}
    />
  </>
)}
```

- [ ] **Step 8: Run tests to verify they pass**

Run: `pnpm vitest run tests/routes/explore-pro-features.test.ts`
Expected: PASS

- [ ] **Step 9: Run typecheck**

Run: `pnpm typecheck`
Expected: No errors.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: add pro feature cards to explore tools page"
```

---

### Task 7: Polling Endpoint Update

**Files:**
- Modify: `app/routes/api/poll.explore-jobs.ts`

- [ ] **Step 1: Update poll endpoint to include Pro job statuses**

In `app/routes/api/poll.explore-jobs.ts`, add to the status signature computation:

```typescript
// Add imports
import {
  getHisExportStatus,
  getPatientEducationStatus,
} from "~/lib/services/pro-reports.server";

// Inside the loader, after existing status fetches:
// Only include Pro statuses if user is professional
const proSignature = user.isProfessional
  ? await Promise.all([
      getHisExportStatus(patientId),
      getPatientEducationStatus(patientId),
    ]).then(
      ([his, edu]) =>
        `his:${his?.status ?? "none"}|edu:${edu?.status ?? "none"}`
    )
  : "";

// Append to the existing signature string:
const signature = `${existingSignature}|${proSignature}`;
```

- [ ] **Step 2: Run typecheck**

Run: `pnpm typecheck`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: include pro report statuses in explore polling endpoint"
```

---

## Chunk 4: PDF Template & Worker Config

### Task 8: Patient Education PDF Template

**Files:**
- Create: `workers/pdf/templates/patient-education.tsx`
- Modify: `workers/pdf/index.ts` (register template)
- Modify: `workers/shared/report-pdf.ts` (add `"patient-education"` to reportType union)

- [ ] **Step 0: Add patient-education to reportType union**

In `workers/shared/report-pdf.ts`, find the `reportType` union (e.g., `"guideline" | "second-opinion" | "deep-search" | "mtb" | "trial-search"`) and add `"patient-education"`:

```typescript
type ReportType =
  | "guideline"
  | "second-opinion"
  | "deep-search"
  | "mtb"
  | "trial-search"
  | "patient-education";
```

- [ ] **Step 1: Create patient education PDF template**

Create `workers/pdf/templates/patient-education.tsx`:

```tsx
import PDFDocument from "@react-pdf/pdfkit";
import { parseMarkdownToPdf } from "../utils/markdown-parser";

interface PatientEducationData {
  patientName?: string;
  language: string;
  content: string; // markdown
  generatedAt: string;
}

export function renderPatientEducationPdf(
  doc: InstanceType<typeof PDFDocument>,
  data: PatientEducationData
): void {
  // Title
  doc.fontSize(24).font("Helvetica-Bold");
  doc.text("Patient Education Report", { align: "center" });
  doc.moveDown(0.5);

  // Date
  doc.fontSize(10).font("Helvetica").fillColor("#666666");
  doc.text(`Generated: ${data.generatedAt}`, { align: "center" });
  doc.moveDown(1.5);

  // Content — large font for readability
  doc.fillColor("#000000");
  parseMarkdownToPdf(doc, data.content, {
    baseFontSize: 14,
    headingFontSize: 18,
    lineGap: 6,
    paragraphGap: 12,
  });

  // Footer
  doc.moveDown(2);
  doc.fontSize(9).fillColor("#999999");
  doc.text(
    "This report is generated by AI for educational purposes. Always consult your healthcare provider for medical decisions.",
    { align: "center" }
  );
}
```

Follow the existing template pattern in `workers/pdf/templates/` — check other templates for exact `parseMarkdownToPdf` import path and options interface.

- [ ] **Step 2: Register template in PDF worker**

In `workers/pdf/index.ts`, add the template registration:

```typescript
import { renderPatientEducationPdf } from "./templates/patient-education";

// In the template registry/switch:
case "patient_education":
  renderPatientEducationPdf(doc, data);
  break;
```

Follow the existing pattern for how other templates (e.g., guideline, second-opinion) are registered.

- [ ] **Step 3: Verify typecheck passes**

Run: `pnpm typecheck`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add patient education pdf template"
```

---

### Task 9: Pro Reports Worker Configuration

**Files:**
- Create: `wrangler.pro-reports.jsonc`
- Modify: `wrangler.jsonc` (add queue producer binding)
- Modify: `workers/shared/bindings.ts` (register queue accessor)

- [ ] **Step 1: Create worker config**

The wrangler config was already defined in Task 5 Step 3. If not yet created, create `wrangler.pro-reports.jsonc` with the config from Task 5 Step 3 (includes `compatibility_date: "2025-04-04"`, `nodejs_compat_populate_process_env`, `observability`, `analytics_engine_datasets`, `GEMINI_MODEL` var). Copy exact `database_id`, `kv.id`, and `bucket_name` values from `wrangler.second-opinion.jsonc`.

- [ ] **Step 2: Add queue binding to main app worker**

In `wrangler.jsonc` (main app worker), add the queue producer binding:

```jsonc
// Under queues.producers:
{
  "binding": "PRO_REPORTS_QUEUE",
  "queue": "polaris-pro-reports-queue"
}
```

- [ ] **Step 3: Regenerate types**

Run: `pnpm typegen`
Expected: New `PRO_REPORTS_QUEUE` binding available in Env type.

- [ ] **Step 4: Register queue binding accessor**

In `workers/shared/bindings.ts`, add to the `QueueRegistry` object (around line 54) and `resolveQueueBinding` function:

```typescript
// Add to QueueRegistry type and mapping:
proReports: "PRO_REPORTS_QUEUE",
```

This maps the key `"proReports"` used in `getQueueBinding(env, "proReports")` to the `PRO_REPORTS_QUEUE` env binding name. Follow the existing pattern for `document`, `ai`, `notification`, etc.

- [ ] **Step 5: Verify typecheck passes**

Run: `pnpm typecheck`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add pro-reports worker configuration and queue bindings"
```

- [ ] **Step 7: Update deploy scripts**

Add the pro-reports worker to the deploy-all scripts in `package.json` or `scripts/deploy`:

```bash
# Add to deploy:all, deploy:all:staging, deploy:all:production:
wrangler deploy -c wrangler.pro-reports.jsonc
```

Follow the existing pattern for how other workers are included in the deploy scripts.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: add pro-reports worker to deploy scripts"
```

---

### ~~Task 10: Polling Endpoint Update~~ (Merged into Task 7)

---

## Chunk 5: Integration Testing & Final Verification

### Task 11: Integration Tests

**Files:**
- Test: `tests/routes/explore-pro-features.test.ts` (append)

- [ ] **Step 1: Add integration test — full Pro workflow**

Append to `tests/routes/explore-pro-features.test.ts`:

```typescript
describe("pro features integration", () => {
  it("should schedule HIS export with valid guideline and deduct credits", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });
    const proxyPatient = await ctx.createProxyPatient(user.id);
    await ctx.addCredits(user.id, 20);
    const guidelineJob = await ctx.createGuidelineJob({
      patientId: proxyPatient.id,
      type: "analysis",
      status: "completed",
    });

    const result = await ctx.callAction({
      route: "dashboard/proxy.$proxyPatientId/explore",
      params: { proxyPatientId: proxyPatient.id },
      user,
      formData: {
        intent: "scheduleHisExport",
        guidelineJobId: guidelineJob.id,
      },
    });

    expect(result.success).toBe(true);
    const balance = await ctx.getCreditBalance(user.id);
    expect(balance).toBe(11); // 20 - 9
  });

  it("should schedule patient education and deduct credits", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });
    const proxyPatient = await ctx.createProxyPatient(user.id);
    await ctx.addCredits(user.id, 20);

    const result = await ctx.callAction({
      route: "dashboard/proxy.$proxyPatientId/explore",
      params: { proxyPatientId: proxyPatient.id },
      user,
      formData: {
        intent: "schedulePatientEducation",
      },
    });

    expect(result.success).toBe(true);
    const balance = await ctx.getCreditBalance(user.id);
    expect(balance).toBe(11); // 20 - 9
  });

  it("should reject HIS export for non-pro caregiver via action", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: false,
    });
    const proxyPatient = await ctx.createProxyPatient(user.id);

    const result = await ctx.callAction({
      route: "dashboard/proxy.$proxyPatientId/explore",
      params: { proxyPatientId: proxyPatient.id },
      user,
      formData: {
        intent: "scheduleHisExport",
        guidelineJobId: "gj-1",
      },
    });

    expect(result.error).toBeTruthy();
  });

  it("should show existing reports after Pro revocation", async () => {
    const ctx = await createTestContext();
    const user = await ctx.createUser({
      role: "caregiver_oncologist",
      isProfessional: true,
    });
    const proxyPatient = await ctx.createProxyPatient(user.id);
    await ctx.addCredits(user.id, 20);

    // Generate a report while Pro
    await ctx.callAction({
      route: "dashboard/proxy.$proxyPatientId/explore",
      params: { proxyPatientId: proxyPatient.id },
      user,
      formData: { intent: "schedulePatientEducation" },
    });

    // Revoke Pro
    await updateAdminCaregiver({
      caregiverId: user.id,
      isProfessional: false,
      adminId: "admin-1",
    });

    // Loader should not show Pro cards
    const data = await ctx.callLoader({
      route: "dashboard/proxy.$proxyPatientId/explore",
      params: { proxyPatientId: proxyPatient.id },
      user: { ...user, isProfessional: false },
    });

    expect(data.isProfessional).toBe(false);
    // But the job still exists in DB (not deleted)
  });
});
```

- [ ] **Step 2: Run all tests**

Run: `pnpm vitest run tests/services/pro-reports.test.ts tests/workers/pro-reports.test.ts tests/routes/explore-pro-features.test.ts`
Expected: ALL PASS

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "test: add integration tests for pro caregiver features"
```

---

### Task 12: Final Verification

- [ ] **Step 1: Run full lint**

Run: `pnpm check`
Expected: PASS — no Biome issues.

- [ ] **Step 2: Run typecheck**

Run: `pnpm typecheck`
Expected: PASS — no TypeScript errors.

- [ ] **Step 3: Run full test suite**

Run: `pnpm test`
Expected: ALL PASS — no regressions.

- [ ] **Step 4: Run i18n scan**

Run: `pnpm i18n:scan`
Expected: PASS — no hardcoded strings in new code.

- [ ] **Step 5: Final commit if any remaining changes**

```bash
git add -A
git commit -m "chore: final cleanup for professional caregiver membership"
```

---

## Task Dependency Graph

```
Task 1 (Schema) ──┬── Task 2 (Service Layer) ── Task 3 (Admin UI)
                   │
                   ├── Task 4 (Pro Reports Service) ──┬── Task 5 (Worker)
                   │                                    │
                   │                                    ├── Task 6 (Explore UI)
                   │                                    │
                   │                                    └── Task 10 (Polling)
                   │
                   ├── Task 8 (PDF Template) ── Task 9 (Worker Config)
                   │
                   └── Task 7 (i18n) ── Task 3, Task 6
                        (included in Task 3 Step 1)

Task 11 (Integration Tests) depends on: Tasks 2-6, 8-10
Task 12 (Final Verification) depends on: All tasks
```

## Summary

| Chunk | Tasks | Focus |
|-------|-------|-------|
| 1 | 1-3 | Data model, admin service, admin UI |
| 2 | 4-5, 7 | Pro reports service, worker, i18n |
| 3 | 6 | Explore Tools UI with Pro cards |
| 4 | 8-10 | PDF template, worker config, polling |
| 5 | 11-12 | Integration tests, final verification |

**Total: 12 tasks across 5 chunks**
