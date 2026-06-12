# Document Pipeline Foundation Implementation Plan

> **Implementation status (2026-06-12):** Implemented and merged locally on
> `main` through commits `69dceb5`, `ed75459`, `fc94afe`, `6a3c68e`, and
> `a0a7843`. This file is retained as the execution plan; current behavior is
> summarized in the main README, TDD, and operations runbook.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove low-risk duplication, make manual-review state explainable, fix the molecular tumor board latest-insight query, and slow trial polling before deeper pipeline changes.

**Architecture:** Keep the current queue and document insight model. Promote existing helpers into shared modules, make the molecular tumor board read only the latest insight for each selected document, and add the missing read-path indexes and uniqueness constraints with a narrow D1 migration.

**Tech Stack:** TypeScript, React Router, Drizzle ORM, Cloudflare Workers, D1 migrations, Vitest, Biome.

---

## File Structure

- Modify `app/lib/documents/chunking.ts`: keep it as the canonical SHA-256 and chunk-manifest helper.
- Create `tests/documents.chunking.test.ts`: checksum, normalization, and overlap tests for the shared helper.
- Modify `workers/doc/index.ts`: import `computeSha256Hex` and `createChunkManifest`; remove local copies.
- Modify `workers/doc/recovery.ts`: import `computeSha256Hex` and `createChunkManifest`; remove local copies.
- Modify `app/lib/services/document-storage.server.ts`: import `computeSha256Hex` as the upload checksum helper; remove local `hashSha256Hex`.
- Modify `workers/shared/patient-snapshot.ts`: expose DB-level snapshot helpers in addition to route-context helpers.
- Modify `workers/trial-matcher/index.ts`: delete local `loadSnapshotById` and `loadSnapshotByHash`; import shared DB helpers.
- Create `app/lib/documents/manual-review.ts`: canonical manual review reasons and metadata helpers.
- Modify `workers/doc/index.ts`: write a `manualReviewReason` value whenever `needsManualReview` is true.
- Modify `workers/doc/recovery.ts`: write the same reason field for recovery review cases.
- Create `tests/document-manual-review-reasons.test.ts`: verifies the canonical reason values and metadata shape.
- Modify `app/lib/database/schema.ts`: add `document_insights_document_updated_idx` and `document_entities_document_type_value_unique`.
- Create `drizzle/0029_document_pipeline_foundation_indexes.sql`: D1 migration for latest-insight and entity uniqueness.
- Update `drizzle/meta/_journal.json` and add the generated `drizzle/meta/0029_snapshot.json`.
- Modify `workers/molecular-tumor-board/sources.ts`: fetch only one latest insight row per selected document.
- Modify `tests/workers/molecular-tumor-board-helpers.test.ts` or `tests/molecular-tumor-board.worker.test.ts`: regression for historical insight rows.
- Modify `app/routes/dashboard/trials.tsx`, `app/routes/dashboard/managed-patients.$proxyPatientId/trials.tsx`, and `app/routes/dashboard/support.patients.$patientId/trials.tsx`: use 15-30 second trial polling intervals.

## Task 1: Shared Hashing, Chunking, And Snapshot Loading

**Files:**
- Modify: `app/lib/documents/chunking.ts`
- Create: `tests/documents.chunking.test.ts`
- Modify: `workers/doc/index.ts`
- Modify: `workers/doc/recovery.ts`
- Modify: `app/lib/services/document-storage.server.ts`
- Modify: `workers/shared/patient-snapshot.ts`
- Modify: `workers/trial-matcher/index.ts`

- [ ] **Step 1: Add focused tests for the existing chunking helper**

Create `tests/documents.chunking.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  computeSha256Hex,
  createChunkManifest,
  normaliseText,
} from "~/lib/documents/chunking";

describe("document chunking helpers", () => {
  it("normalises CRLF text before chunking", async () => {
    const manifest = await createChunkManifest("doc-1", "alpha\r\nbeta", 20, 5);

    expect(normaliseText("alpha\r\nbeta")).toBe("alpha\nbeta");
    expect(manifest).toEqual([
      {
        id: "doc-1::0",
        index: 0,
        checksum: await computeSha256Hex(new TextEncoder().encode("alpha\nbeta")),
        start: 0,
        end: 10,
        preview: "alpha\nbeta",
        tokenEstimate: 3,
      },
    ]);
  });

  it("creates overlapping chunks with stable ids", async () => {
    const manifest = await createChunkManifest("doc-2", "abcdefghij", 6, 2);

    expect(manifest.map((chunk) => [chunk.id, chunk.start, chunk.end])).toEqual([
      ["doc-2::0", 0, 6],
      ["doc-2::1", 4, 10],
    ]);
    expect(manifest[1]?.preview).toBe("efghij");
  });

  it("computes the same SHA-256 for ArrayBuffer and Uint8Array inputs", async () => {
    const bytes = new TextEncoder().encode("stable text");
    await expect(computeSha256Hex(bytes)).resolves.toBe(
      await computeSha256Hex(bytes.buffer.slice(0)),
    );
  });
});
```

- [ ] **Step 2: Run the focused helper test**

Run:

```bash
pnpm exec vitest run tests/documents.chunking.test.ts
```

Expected: PASS. This verifies the helper before replacing duplicate local copies.

- [ ] **Step 3: Replace document-worker local hash/chunk helpers**

In `workers/doc/index.ts`, change the import near the existing type-only import to:

```ts
import {
  computeSha256Hex,
  createChunkManifest,
  type ChunkManifestEntry,
} from "~/lib/documents/chunking";
```

Delete the local `computeSha256Hex` function and the local `createChunkManifest` function from `workers/doc/index.ts`. Leave all call sites unchanged because the imported names match the current local names.

- [ ] **Step 4: Replace recovery-worker local hash/chunk helpers**

In `workers/doc/recovery.ts`, change the import near the existing type-only import to:

```ts
import {
  computeSha256Hex,
  createChunkManifest,
  type ChunkManifestEntry,
} from "~/lib/documents/chunking";
```

Delete the local `computeSha256Hex`, `toArrayBuffer`, and `createChunkManifest` functions from `workers/doc/recovery.ts`. Leave call sites unchanged.

- [ ] **Step 5: Replace upload checksum helper**

In `app/lib/services/document-storage.server.ts`, add:

```ts
import { computeSha256Hex } from "~/lib/documents/chunking";
```

Replace:

```ts
const checksum = await hashSha256Hex(fileBuffer);
```

with:

```ts
const checksum = await computeSha256Hex(fileBuffer);
```

Delete the local `hashSha256Hex` function.

- [ ] **Step 6: Expose DB-level patient snapshot helpers**

In `workers/shared/patient-snapshot.ts`, add the DB import and helpers:

```ts
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "~/lib/database/schema";

type WorkerDb = DrizzleD1Database<typeof schema>;

export async function loadSnapshotByIdFromDb(
  db: WorkerDb,
  patientId: string,
  snapshotId: string,
): Promise<SnapshotRecord | null> {
  const records = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.id, snapshotId),
        eq(patientContextSnapshots.patientId, patientId),
      ),
    )
    .limit(1);

  return records[0] ?? null;
}

export async function loadSnapshotByHashFromDb(
  db: WorkerDb,
  patientId: string,
  contextHash: string,
): Promise<SnapshotRecord | null> {
  const records = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, contextHash),
      ),
    )
    .limit(1);

  return records[0] ?? null;
}
```

Then change the existing route-context `loadSnapshotByHash` implementation to call `loadSnapshotByHashFromDb(db, patientId, contextHash)`.

- [ ] **Step 7: Delete trial-matcher snapshot duplicates**

In `workers/trial-matcher/index.ts`, import:

```ts
import {
  loadSnapshotByHashFromDb,
  loadSnapshotByIdFromDb,
} from "@workers/shared/patient-snapshot";
```

Replace the two local call sites:

```ts
? await loadSnapshotById(db, message.patientId, message.snapshotId)
```

with:

```ts
? await loadSnapshotByIdFromDb(db, message.patientId, message.snapshotId)
```

Replace:

```ts
return loadSnapshotByHash(db, message.patientId, message.contextHash);
```

with:

```ts
return loadSnapshotByHashFromDb(db, message.patientId, message.contextHash);
```

Delete local `loadSnapshotById` and `loadSnapshotByHash` from `workers/trial-matcher/index.ts`.

- [ ] **Step 8: Run focused regression tests**

Run:

```bash
pnpm exec vitest run tests/documents.chunking.test.ts tests/documents.binary-ingest.test.ts tests/trial-matcher.worker.test.ts
```

Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add app/lib/documents/chunking.ts tests/documents.chunking.test.ts workers/doc/index.ts workers/doc/recovery.ts app/lib/services/document-storage.server.ts workers/shared/patient-snapshot.ts workers/trial-matcher/index.ts
git commit -m "refactor: share document chunking and snapshot helpers"
```

## Task 2: Canonical Manual Review Reasons

**Files:**
- Create: `app/lib/documents/manual-review.ts`
- Create: `tests/document-manual-review-reasons.test.ts`
- Modify: `workers/doc/index.ts`
- Modify: `workers/doc/recovery.ts`

- [ ] **Step 1: Add the manual-review reason contract**

Create `app/lib/documents/manual-review.ts`:

```ts
export const MANUAL_REVIEW_REASONS = [
  "extraction_error",
  "empty_structured_results_with_prior_data",
  "missing_extraction_api_key",
] as const;

export type ManualReviewReason = (typeof MANUAL_REVIEW_REASONS)[number];

export type ManualReviewMetadata = {
  schemaVersion: 1;
  needsManualReview: boolean;
  manualReviewReason: ManualReviewReason;
  manualReviewDetail?: string;
};

export function createManualReviewMetadata(
  manualReviewReason: ManualReviewReason,
  manualReviewDetail?: string,
): ManualReviewMetadata {
  return {
    schemaVersion: 1,
    needsManualReview: true,
    manualReviewReason,
    ...(manualReviewDetail?.trim()
      ? { manualReviewDetail: manualReviewDetail.trim().slice(0, 500) }
      : {}),
  };
}
```

- [ ] **Step 2: Test the contract**

Create `tests/document-manual-review-reasons.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  createManualReviewMetadata,
  MANUAL_REVIEW_REASONS,
} from "~/lib/documents/manual-review";

describe("manual review metadata", () => {
  it("keeps reason values stable for worker analytics", () => {
    expect(MANUAL_REVIEW_REASONS).toEqual([
      "extraction_error",
      "empty_structured_results_with_prior_data",
      "missing_extraction_api_key",
    ]);
  });

  it("records a bounded reason detail", () => {
    const metadata = createManualReviewMetadata(
      "extraction_error",
      " ".repeat(2) + "OCR failed" + "x".repeat(600),
    );

    expect(metadata.schemaVersion).toBe(1);
    expect(metadata.needsManualReview).toBe(true);
    expect(metadata.manualReviewReason).toBe("extraction_error");
    expect(metadata.manualReviewDetail?.length).toBe(500);
    expect(metadata.manualReviewDetail?.startsWith("OCR failed")).toBe(true);
  });
});
```

- [ ] **Step 3: Thread the reason through document ingestion**

In `workers/doc/index.ts`, extend `DocumentIngestionResult`:

```ts
manualReviewReason?: ManualReviewReason | null;
```

Import:

```ts
import {
  createManualReviewMetadata,
  type ManualReviewReason,
} from "~/lib/documents/manual-review";
```

When building `insightMetadata`, replace the single boolean-only write with:

```ts
needsManualReview: ingestion.needsManualReview,
...(ingestion.needsManualReview && ingestion.manualReviewReason
  ? createManualReviewMetadata(
      ingestion.manualReviewReason,
      ingestion.errorMessage,
    )
  : {}),
```

Set `manualReviewReason` at each current source of `needsManualReview`:

```ts
manualReviewReason: "extraction_error",
```

for extraction failures,

```ts
manualReviewReason: "empty_structured_results_with_prior_data",
```

when structured extraction returns no rows while prior patient data exists, and

```ts
manualReviewReason: "missing_extraction_api_key",
```

when the worker cannot call the configured extraction provider.

- [ ] **Step 4: Thread the same reason through recovery ingestion**

In `workers/doc/recovery.ts`, import the same types and helper. When recovery writes `insightMetadata`, include:

```ts
...(recovery.needsManualReview && recovery.manualReviewReason
  ? createManualReviewMetadata(
      recovery.manualReviewReason,
      recovery.warnings.join("; "),
    )
  : {}),
```

- [ ] **Step 5: Run focused tests**

Run:

```bash
pnpm exec vitest run tests/document-manual-review-reasons.test.ts tests/documents.binary-ingest.test.ts tests/document-recovery.worker.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add app/lib/documents/manual-review.ts tests/document-manual-review-reasons.test.ts workers/doc/index.ts workers/doc/recovery.ts
git commit -m "feat: record document manual review reasons"
```

## Task 3: Latest-Insight Query And Indexes

**Files:**
- Modify: `app/lib/database/schema.ts`
- Create: `drizzle/0029_document_pipeline_foundation_indexes.sql`
- Modify: `drizzle/meta/_journal.json`
- Create: `drizzle/meta/0029_snapshot.json`
- Modify: `workers/molecular-tumor-board/sources.ts`
- Modify: `tests/drizzle-meta.test.ts`
- Modify: `tests/molecular-tumor-board.worker.test.ts`

- [ ] **Step 1: Add schema indexes**

In `app/lib/database/schema.ts`, change the `documentInsights` indexes to:

```ts
(table) => [
  index("document_insights_patient_idx").on(table.patientId),
  index("document_insights_document_idx").on(table.documentId),
  index("document_insights_document_updated_idx").on(
    table.documentId,
    table.updatedAt,
  ),
],
```

Change the `documentEntities` indexes to:

```ts
(table) => [
  index("document_entities_job_idx").on(table.jobId),
  index("document_entities_patient_idx").on(table.patientId),
  index("document_entities_type_idx").on(table.entityType),
  uniqueIndex("document_entities_document_type_value_unique").on(
    table.documentId,
    table.entityType,
    table.value,
  ),
],
```

- [ ] **Step 2: Add the D1 migration**

Create `drizzle/0029_document_pipeline_foundation_indexes.sql`:

```sql
CREATE INDEX `document_insights_document_updated_idx`
  ON `document_insights` (`document_id`, `updated_at`);
--> statement-breakpoint
DELETE FROM `document_entities`
WHERE `id` NOT IN (
  SELECT MIN(`id`)
  FROM `document_entities`
  GROUP BY `document_id`, `entity_type`, `value`
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_entities_document_type_value_unique`
  ON `document_entities` (`document_id`, `entity_type`, `value`);
```

Run:

```bash
pnpm exec drizzle-kit generate
```

Expected: `drizzle/meta/_journal.json` includes `0029_document_pipeline_foundation_indexes`, and `drizzle/meta/0029_snapshot.json` exists.

- [ ] **Step 3: Make the migration test aware of the new migration**

In `tests/drizzle-meta.test.ts`, add:

```ts
it("adds document latest-insight and entity uniqueness indexes", () => {
  const migration = readFileSync(
    "drizzle/0029_document_pipeline_foundation_indexes.sql",
    "utf8",
  );

  expect(migration).toContain("document_insights_document_updated_idx");
  expect(migration).toContain("document_entities_document_type_value_unique");
});
```

- [ ] **Step 4: Replace the molecular tumor board historical-insight scan**

In `workers/molecular-tumor-board/sources.ts`, replace `loadLatestDocumentInsights` with one latest-row query per selected source document:

```ts
async function loadLatestDocumentInsights(
  db: ReturnType<typeof getWorkerDb>,
  documentIds: readonly string[],
): Promise<
  Map<
    string,
    {
      extractedText: string | null;
      markdown: string | null;
      updatedAt: number | Date | string | null;
    }
  >
> {
  const rows = (
    await Promise.all(
      documentIds.map(async (documentId) => {
        const [row] = await db
          .select({
            documentId: documentInsights.documentId,
            extractedText: documentInsights.extractedText,
            markdown: documentInsights.markdown,
            updatedAt: documentInsights.updatedAt,
          })
          .from(documentInsights)
          .where(eq(documentInsights.documentId, documentId))
          .orderBy(desc(documentInsights.updatedAt))
          .limit(1);
        return row ?? null;
      }),
    )
  ).filter((row): row is NonNullable<typeof row> => row !== null);

  return new Map(
    rows.map((row) => [
      row.documentId,
      {
        extractedText: row.extractedText,
        markdown: row.markdown,
        updatedAt: row.updatedAt,
      },
    ]),
  );
}
```

This keeps the query bounded to two latest insight rows for the two source documents.

- [ ] **Step 5: Add a regression with older and newer insight rows**

In `tests/molecular-tumor-board.worker.test.ts`, add a case using that file's current worker harness. Seed two `document_insights` rows for each source document:

```ts
await insertInsight({
  jobId: olderPathologyJobId,
  documentId: pathologyDocumentId,
  markdown: "OLDER PATHOLOGY TEXT",
  updatedAt: new Date("2026-06-01T00:00:00.000Z"),
});
await insertInsight({
  jobId: newerPathologyJobId,
  documentId: pathologyDocumentId,
  markdown: "NEWER PATHOLOGY TEXT",
  updatedAt: new Date("2026-06-02T00:00:00.000Z"),
});
await insertInsight({
  jobId: olderGenomicsJobId,
  documentId: genomicsDocumentId,
  markdown: "OLDER GENOMICS TEXT",
  updatedAt: new Date("2026-06-01T00:00:00.000Z"),
});
await insertInsight({
  jobId: newerGenomicsJobId,
  documentId: genomicsDocumentId,
  markdown: "NEWER GENOMICS TEXT",
  updatedAt: new Date("2026-06-02T00:00:00.000Z"),
});
```

After the worker builds the model prompt, assert:

```ts
expect(promptText).toContain("NEWER PATHOLOGY TEXT");
expect(promptText).toContain("NEWER GENOMICS TEXT");
expect(promptText).not.toContain("OLDER PATHOLOGY TEXT");
expect(promptText).not.toContain("OLDER GENOMICS TEXT");
```

- [ ] **Step 6: Run focused tests**

Run:

```bash
pnpm exec vitest run tests/drizzle-meta.test.ts tests/molecular-tumor-board.worker.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add app/lib/database/schema.ts drizzle/0029_document_pipeline_foundation_indexes.sql drizzle/meta/_journal.json drizzle/meta/0029_snapshot.json workers/molecular-tumor-board/sources.ts tests/drizzle-meta.test.ts tests/molecular-tumor-board.worker.test.ts
git commit -m "fix: bound latest document insight reads"
```

## Task 4: Trial Polling Interval

**Files:**
- Modify: `app/routes/dashboard/trials.tsx`
- Modify: `app/routes/dashboard/managed-patients.$proxyPatientId/trials.tsx`
- Modify: `app/routes/dashboard/support.patients.$patientId/trials.tsx`
- Modify: `tests/trials-page-utils.test.ts` or create `tests/trial-polling-intervals.test.tsx`

- [ ] **Step 1: Add named interval constants**

In each trial route that calls `useTargetedPolling` for `/api/poll/trial-jobs`, define:

```ts
const TRIAL_JOB_POLL_INTERVALS = {
  shortMs: 15_000,
  mediumMs: 20_000,
  longMs: 30_000,
} as const;
```

Replace the current fixed 5 second intervals with:

```ts
intervals: TRIAL_JOB_POLL_INTERVALS,
```

- [ ] **Step 2: Test the exported constants**

Export `TRIAL_JOB_POLL_INTERVALS` from the three trial route files and add this assertion to `tests/trials-page-utils.test.ts`:

```ts
expect(TRIAL_JOB_POLL_INTERVALS).toEqual({
  shortMs: 15_000,
  mediumMs: 20_000,
  longMs: 30_000,
});
```

If the route files do not expose utilities, keep the constants unexported and verify through TypeScript plus the route smoke tests.

- [ ] **Step 3: Run focused tests**

Run:

```bash
pnpm exec vitest run tests/trials-page-utils.test.ts tests/routes.api-polling-routes.test.ts
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add app/routes/dashboard/trials.tsx app/routes/dashboard/managed-patients.\$proxyPatientId/trials.tsx app/routes/dashboard/support.patients.\$patientId/trials.tsx tests/trials-page-utils.test.ts tests/routes.api-polling-routes.test.ts
git commit -m "fix: slow trial job polling"
```

## Final Verification

- [ ] Run:

```bash
pnpm exec vitest run tests/documents.chunking.test.ts tests/document-manual-review-reasons.test.ts tests/documents.binary-ingest.test.ts tests/document-recovery.worker.test.ts tests/trial-matcher.worker.test.ts tests/drizzle-meta.test.ts tests/molecular-tumor-board.worker.test.ts tests/trials-page-utils.test.ts tests/routes.api-polling-routes.test.ts
pnpm run typecheck
pnpm run check
```

Expected: all commands pass.
