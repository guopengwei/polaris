# Document Hot Read Path And Polling Implementation Plan

> **Implementation status (2026-06-12):** Implemented and merged locally on
> `main` through commits `fad489a` and `a6f911f`, with trial polling interval
> changes from the foundation slice in `6a3c68e`. The document detail route now
> lazy-loads full text and reduces poll-triggered full revalidation.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stop poll-triggered page revalidation from repeatedly fetching full extracted text and unrendered document data.

**Architecture:** Slim the document detail loader to metadata, summary, latest jobs, and annotations. Fetch full text only when the full-text tab is opened, let the document polling endpoint return enough job state for local UI updates, and revalidate the route only when a pending job reaches a terminal state.

**Tech Stack:** React Router loaders/actions, React hooks, Drizzle ORM, Vitest, Testing Library.

---

## File Structure

- Modify `app/lib/services/patient-dashboard/documents.server.ts`: remove `extractedText`, `markdown`, audit trail, entities, and unbounded jobs from the default detail payload; add `getPatientDocumentText`.
- Modify `app/lib/services/patient-dashboard/types.ts`: add `DocumentTextPayload`, `DocumentPollingJob`, and merged document list response types.
- Modify `app/routes/api/documents.$documentId.markdown.ts`: add a GET loader for lazy full-text reads while keeping PATCH edits.
- Modify `app/routes/api/poll.document-jobs.ts`: return `documentStatus`, `jobs`, and a `hasTerminalChange`-friendly signature.
- Modify `app/lib/hooks/use-polling-signature-revalidation.ts`: support terminal-only revalidation.
- Modify `app/routes/dashboard/documents.$documentId.tsx`: lazy-load full text on tab activation and merge poll payload into local job state.
- Modify `app/routes/api/patients.$patientId.documents.ts`: optionally include status summary in the list response.
- Modify `app/lib/hooks/use-documents.ts`: collapse document list and status summary into one request when requested.
- Modify `app/lib/services/guidelines-page.server.ts`: move the conditional snapshot lookup into the existing parallel block.
- Create or modify tests:
  - `tests/patient-dashboard.documents.test.ts`
  - `tests/api.documents.markdown.test.ts`
  - `tests/api.poll-jobs.test.ts`
  - `tests/use-targeted-polling.test.tsx`
  - `tests/documents-routes-query-provider.test.tsx`

## Task 1: Slim Document Detail Loader

**Files:**
- Modify: `app/lib/services/patient-dashboard/documents.server.ts`
- Modify: `app/lib/services/patient-dashboard/types.ts`
- Create: `tests/patient-dashboard.documents.test.ts`

- [ ] **Step 1: Add a test for the detail payload shape**

Create `tests/patient-dashboard.documents.test.ts`:

```ts
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  documentInsights,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import {
  getPatientDocumentDetail,
  getPatientDocumentText,
} from "~/lib/services/patient-dashboard/documents.server";

import { createTestContext } from "./utils/test-env";

describe("patient dashboard document detail", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext();
    (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }).__CLOUDFLARE_ENV__ =
      context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    await context.db.delete(user).run();
  });

  it("does not include full extracted text in the default detail payload", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      name: "Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Report",
      documentType: "pathology",
      sourceType: "upload",
      storageKey: "documents/report.pdf",
      checksum: "checksum",
      contentType: "application/pdf",
      sizeBytes: 100,
      language: "en",
      status: "ready",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      currentStage: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      traceId: null,
      lastError: null,
      payload: null,
      result: null,
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId,
      documentId,
      patientId,
      summary: "Short summary",
      clinicalImplications: "Clinical note",
      highlights: JSON.stringify(["highlight"]),
      extractedText: "x".repeat(100_000),
      markdown: "# Full markdown",
      extractionMethod: "gemini_pdf",
      extractionMetadata: null,
      insightMetadata: null,
      tokenCount: 25,
      reviewedAt: null,
      reviewedBy: null,
      createdAt: now,
      updatedAt: now,
    });

    const detail = await getPatientDocumentDetail(patientId, documentId);
    expect(JSON.stringify(detail)).not.toContain("Full markdown");
    expect(JSON.stringify(detail)).not.toContain("x".repeat(200));

    const text = await getPatientDocumentText(patientId, documentId);
    expect(text?.markdown).toBe("# Full markdown");
  });
});
```

- [ ] **Step 2: Add types for slim detail and lazy text**

In `app/lib/services/patient-dashboard/types.ts`, add:

```ts
export type DocumentTextPayload = {
  documentId: string;
  markdown: string | null;
  extractedText: string | null;
  updatedAt: string | null;
};

export type DocumentPollingJob = {
  id: string;
  status: DocumentJobStatus;
  currentStage: string | null;
  updatedAt: string | null;
  completedAt: string | null;
  lastError: string | null;
};

export type DocumentsListResponse = {
  documents: PatientDocumentSummary[];
  statusSummary?: DocumentStatusSummary;
};
```

- [ ] **Step 3: Slim the detail query**

In `getPatientDocumentDetail`, change the jobs query to select only the latest 10 rows:

```ts
.orderBy(desc(documentProcessingJobs.queuedAt))
.limit(10)
```

Remove `extractedText` and `markdown` from the insight select and returned `insight` object. Remove `auditTrail` and `entities` from the default `Promise.all` unless the route starts rendering them again.

- [ ] **Step 4: Add lazy full-text selector**

In `app/lib/services/patient-dashboard/documents.server.ts`, add:

```ts
export async function getPatientDocumentText(
  patientId: string,
  documentId: string,
): Promise<DocumentTextPayload | null> {
  const [row] = await db
    .select({
      documentId: documentInsights.documentId,
      markdown: documentInsights.markdown,
      extractedText: documentInsights.extractedText,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .innerJoin(documents, eq(documents.id, documentInsights.documentId))
    .where(
      and(
        eq(documentInsights.documentId, documentId),
        eq(documents.patientId, patientId),
      ),
    )
    .orderBy(desc(documentInsights.updatedAt))
    .limit(1);

  if (!row) return null;
  return {
    documentId: row.documentId,
    markdown: row.markdown,
    extractedText: row.extractedText,
    updatedAt: toIsoString(row.updatedAt),
  };
}
```

- [ ] **Step 5: Run detail tests**

Run:

```bash
pnpm exec vitest run tests/patient-dashboard.documents.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add app/lib/services/patient-dashboard/documents.server.ts app/lib/services/patient-dashboard/types.ts tests/patient-dashboard.documents.test.ts
git commit -m "fix: slim document detail payload"
```

## Task 2: Lazy Full-Text API And UI

**Files:**
- Modify: `app/routes/api/documents.$documentId.markdown.ts`
- Modify: `app/routes/dashboard/documents.$documentId.tsx`
- Create: `tests/api.documents.markdown.test.ts`

- [ ] **Step 1: Add GET loader for document text**

In `app/routes/api/documents.$documentId.markdown.ts`, add imports:

```ts
import { getPatientDocumentText } from "~/lib/services/patient-dashboard.server";
```

Add a loader:

```ts
export async function loader({ request, params }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    return data({ error: "forbidden" }, { status: 403 });
  }
  if (!params.documentId) {
    return data({ error: "document_id_required" }, { status: 400 });
  }
  const text = await getPatientDocumentText(user.id, params.documentId);
  if (!text) {
    return data({ error: "document_not_found" }, { status: 404 });
  }
  return data(text);
}
```

Keep the existing PATCH action.

- [ ] **Step 2: Lazy-load full text when the tab opens**

In `app/routes/dashboard/documents.$documentId.tsx`, add:

```ts
const fullTextFetcher = useFetcher<DocumentTextPayload>();
const [tabValue, setTabValue] = useState("summary");
const fullTextUrl = `/api/documents/${document.id}/markdown`;

useEffect(() => {
  if (
    tabValue === "full-text" &&
    fullTextFetcher.state === "idle" &&
    !fullTextFetcher.data
  ) {
    fullTextFetcher.load(fullTextUrl);
  }
}, [fullTextFetcher, fullTextUrl, tabValue]);
```

Replace the full-text tab body with:

```tsx
const fullText =
  fullTextFetcher.data?.markdown ??
  fullTextFetcher.data?.extractedText ??
  null;
```

and render `fullText` instead of `insight.markdown` or `insight.extractedText`.

- [ ] **Step 3: Add API test**

Create `tests/api.documents.markdown.test.ts` with mocks for auth and patient access, then assert GET returns `markdown` and PATCH still calls `updateDocumentMarkdown`.

- [ ] **Step 4: Run route tests**

Run:

```bash
pnpm exec vitest run tests/api.documents.markdown.test.ts tests/documents-routes-query-provider.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/routes/api/documents.\$documentId.markdown.ts app/routes/dashboard/documents.\$documentId.tsx tests/api.documents.markdown.test.ts tests/documents-routes-query-provider.test.tsx
git commit -m "feat: lazy-load document full text"
```

## Task 3: Poll Without Full Revalidation During Processing

**Files:**
- Modify: `app/routes/api/poll.document-jobs.ts`
- Modify: `app/lib/hooks/use-polling-signature-revalidation.ts`
- Modify: `app/routes/dashboard/documents.$documentId.tsx`
- Modify: `tests/api.poll-jobs.test.ts`
- Modify: `tests/use-targeted-polling.test.tsx`

- [ ] **Step 1: Return job state from the poll endpoint**

In `app/routes/api/poll.document-jobs.ts`, change the returned payload to:

```ts
return data({
  signature,
  documentStatus: document.status,
  hasPendingJobs: jobs.some((job) => isPendingPollingStatus(job.status)),
  jobs: jobs.map((job) => ({
    id: job.id,
    status: job.status,
    currentStage: job.currentStage,
    updatedAt: toIsoString(job.updatedAt),
    completedAt: toIsoString(job.completedAt),
    lastError: job.lastError,
  })),
});
```

- [ ] **Step 2: Add terminal-only signature handling**

In `app/lib/hooks/use-polling-signature-revalidation.ts`, add:

```ts
type HandleSignatureOptions = {
  revalidateOnFirstSignature?: boolean;
  revalidateOnlyWhen?: () => boolean;
};
```

Before each `revalidate()` call, check:

```ts
if (options.revalidateOnlyWhen && !options.revalidateOnlyWhen()) {
  return;
}
```

- [ ] **Step 3: Merge poll jobs locally in the document detail route**

In `app/routes/dashboard/documents.$documentId.tsx`, initialize local jobs:

```ts
const [localJobs, setLocalJobs] = useState(jobs);
useEffect(() => setLocalJobs(jobs), [jobs]);
const pendingJobs = useMemo(
  () => localJobs.filter((job) => isActiveOrPendingLlmJobStatus(job.status)),
  [localJobs],
);
```

Change the polling type:

```ts
type DocumentJobsPollPayload = {
  signature: string;
  documentStatus: DocumentDetailData["document"]["status"];
  hasPendingJobs: boolean;
  jobs: Array<{
    id: string;
    status: DocumentDetailData["jobs"][number]["status"];
    currentStage: string | null;
    updatedAt: string | null;
    completedAt: string | null;
    lastError: string | null;
  }>;
};
```

Change `onData`:

```ts
onData: (payload) => {
  if (payload?.jobs) {
    setLocalJobs((previous) =>
      previous.map((job) => {
        const next = payload.jobs.find((item) => item.id === job.id);
        return next ? { ...job, ...next } : job;
      }),
    );
  }
  handlePollingSignature(payload?.signature, {
    revalidateOnlyWhen: () => !payload?.hasPendingJobs,
  });
},
```

Use `localJobs` everywhere the component displays job state.

- [ ] **Step 4: Test poll payload shape**

In `tests/api.poll-jobs.test.ts`, add a document poll test that seeds a document with one processing job and asserts the response includes:

```ts
expect(response.data).toMatchObject({
  documentStatus: "processing",
  hasPendingJobs: true,
  jobs: [
    {
      id: "job-1",
      status: "processing",
      currentStage: "gemini_extraction",
    },
  ],
});
```

- [ ] **Step 5: Run polling tests**

Run:

```bash
pnpm exec vitest run tests/api.poll-jobs.test.ts tests/use-targeted-polling.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add app/routes/api/poll.document-jobs.ts app/lib/hooks/use-polling-signature-revalidation.ts app/routes/dashboard/documents.\$documentId.tsx tests/api.poll-jobs.test.ts tests/use-targeted-polling.test.tsx
git commit -m "fix: avoid document revalidation while jobs are pending"
```

## Task 4: Merge Documents List And Status Summary

**Files:**
- Modify: `app/routes/api/patients.$patientId.documents.ts`
- Modify: `app/lib/hooks/use-documents.ts`
- Modify: `app/lib/services/patient-dashboard/types.ts`
- Modify: `tests/documents-routes-query-provider.test.tsx`

- [ ] **Step 1: Add optional summary to the documents API**

In `app/routes/api/patients.$patientId.documents.ts`, parse:

```ts
const includeSummary = url.searchParams.get("includeSummary") === "1";
```

Return:

```ts
if (includeSummary) {
  const [documents, statusSummary] = await Promise.all([
    getPatientDocuments(patientId, {
      status,
      limit: Number.isFinite(limit) ? limit : undefined,
    }),
    getDocumentStatusSummary(patientId),
  ]);
  return data({ documents, statusSummary });
}
return data(documents);
```

- [ ] **Step 2: Add combined hook**

In `app/lib/hooks/use-documents.ts`, add:

```ts
function buildDocumentsWithSummaryUrl(
  patientId: string,
  options?: DocumentsQueryOptions,
): string {
  const url = buildDocumentsUrl(patientId, options);
  return url.includes("?") ? `${url}&includeSummary=1` : `${url}?includeSummary=1`;
}

export function useDocumentsWithStatusSummary(
  patientId: string,
  status?: DocumentQueryInput,
) {
  const normalized = normalizeDocumentQuery(status);
  return useSmartQuery<DocumentsListResponse>({
    key: [
      "documents-with-status-summary",
      patientId,
      normalized?.status ?? null,
      normalized?.limit ?? null,
    ],
    fetcher: () =>
      fetchJson<DocumentsListResponse>(
        buildDocumentsWithSummaryUrl(patientId, normalized),
      ),
    staleTime: 2 * 60 * 1000,
    cacheTime: 5 * 60 * 1000,
    retry: 3,
  });
}
```

- [ ] **Step 3: Run hook tests**

Run:

```bash
pnpm exec vitest run tests/documents-routes-query-provider.test.tsx
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add app/routes/api/patients.\$patientId.documents.ts app/lib/hooks/use-documents.ts app/lib/services/patient-dashboard/types.ts tests/documents-routes-query-provider.test.tsx
git commit -m "feat: combine document list and status summary fetch"
```

## Task 5: Parallelize Guideline Snapshot Lookup

**Files:**
- Modify: `app/lib/services/guidelines-page.server.ts`
- Modify: `tests/guidelines-page-utils.test.ts`

- [ ] **Step 1: Move conditional snapshot lookup into the existing parallel block**

In `app/lib/services/guidelines-page.server.ts`, build a promise before `Promise.all`:

```ts
const analysisSnapshotPromise =
  currentAnalysis?.contextHash &&
  (!snapshot || snapshot.inputHash !== currentAnalysis.contextHash)
    ? db.query.patientContextSnapshots.findFirst({
        where: and(
          eq(patientContextSnapshots.patientId, user.id),
          eq(patientContextSnapshots.inputHash, currentAnalysis.contextHash),
        ),
      })
    : Promise.resolve(null);
```

Then include it in the parallel wait and use the result in the existing calculation.

- [ ] **Step 2: Run guideline tests**

Run:

```bash
pnpm exec vitest run tests/guidelines-page-utils.test.ts tests/guideline-jobs-query.test.ts
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add app/lib/services/guidelines-page.server.ts tests/guidelines-page-utils.test.ts tests/guideline-jobs-query.test.ts
git commit -m "fix: parallelize guideline snapshot lookup"
```

## Final Verification

- [ ] Run:

```bash
pnpm exec vitest run tests/patient-dashboard.documents.test.ts tests/api.documents.markdown.test.ts tests/api.poll-jobs.test.ts tests/use-targeted-polling.test.tsx tests/documents-routes-query-provider.test.tsx tests/guidelines-page-utils.test.ts
pnpm run typecheck
pnpm run check
```

Expected: all commands pass.
